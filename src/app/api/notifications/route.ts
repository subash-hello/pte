import { NextRequest, NextResponse } from 'next/server';
import { verifyApprovedAuth } from '@/lib/auth';
import { supabaseStore } from '@/server/db/supabaseStore';

export async function GET(request: NextRequest) {
  const auth = await verifyApprovedAuth(request);
  if (!auth.user) {
    return NextResponse.json(
      { success: false, message: auth.errorMessage || 'Unauthorized', notifications: [] },
      { status: auth.errorStatus || 401 }
    );
  }
  const user = auth.user;

  try {
    const announcements = await supabaseStore.getCollection<any>('announcements');
    const userBranch = (user.branch || '').toLowerCase();
    const userCode = (user.branchCode || '').toLowerCase();
    const userEmail = (user.email || '').toLowerCase();
    const userId = user.id || user._id || '';

    const filtered = (announcements || []).filter((a: any) => {
      const target = String(a.target || 'all').toLowerCase();
      if (target === 'all' || target === 'global') return true;
      if (user.role === 'super_admin') return true;
      if (target === userEmail || target === userId.toLowerCase()) return true;
      if (userBranch && target.includes(userBranch.split(' ')[0])) return true;
      if (userCode && target === userCode) return true;
      return false;
    });

    return NextResponse.json({ success: true, notifications: filtered });
  } catch {
    return NextResponse.json({ success: true, notifications: [] });
  }
}
