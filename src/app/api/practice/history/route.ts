import { NextRequest, NextResponse } from 'next/server';
import { verifyApprovedAuth } from '@/lib/auth';
import { supabaseStore } from '@/server/db/supabaseStore';

export async function GET(request: NextRequest) {
  const auth = await verifyApprovedAuth(request);
  if (!auth.user) {
    return NextResponse.json(
      { success: false, message: auth.errorMessage || 'Unauthorized', history: [] },
      { status: auth.errorStatus || 401 }
    );
  }
  const authUser = auth.user;

  const { searchParams } = new URL(request.url);
  const section = searchParams.get('section');
  const limit = Math.min(250, Number(searchParams.get('limit') || 100));

  try {
    const allResponses = await supabaseStore.getCollection<any>('practice_responses');
    const uid = authUser.userId || authUser.id;
    const email = (authUser.email || '').toLowerCase();

    let history = allResponses.filter(
      (r) =>
        (Boolean(uid) && r.userId === uid) ||
        (Boolean(email) && Boolean(r.userEmail) && String(r.userEmail).toLowerCase() === email)
    );

    if (section && section !== 'all') {
      history = history.filter(r => (r.section || '').toLowerCase() === section.toLowerCase());
    }

    return NextResponse.json({ success: true, history: history.slice(0, limit) });
  } catch (error: any) {
    return NextResponse.json({ success: true, history: [] });
  }
}
