import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminAuth } from '@/lib/auth';
import { sessionTracker } from '@/lib/activityStore';
import { supabaseAuthAdapter } from '@/server/services/supabaseAuthAdapter';

export async function GET(request: NextRequest) {
  const adminUser = await verifyAdminAuth(request);
  if (!adminUser) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const now = Date.now();
  const FIFTEEN_MIN = 15 * 60 * 1000;
  const ONE_DAY = 24 * 60 * 60 * 1000;

  const memorySessions = sessionTracker.getActiveSessions();
  const mergedMap = new Map<string, any>();

  for (const s of memorySessions) {
    mergedMap.set(s.userId, s);
  }

  let dailyActiveUsers = 0;
  try {
    const allUsers = await supabaseAuthAdapter.listUsers();
    for (const u of allUsers) {
      if (adminUser.role === 'branch_admin' && adminUser.branch && u.branch !== adminUser.branch) {
        continue;
      }
      const lastActiveMs = u.lastActive ? new Date(u.lastActive).getTime() : 0;
      if (lastActiveMs && now - lastActiveMs <= ONE_DAY) {
        dailyActiveUsers += 1;
      }
      if (lastActiveMs && now - lastActiveMs <= FIFTEEN_MIN) {
        if (!mergedMap.has(u.id)) {
          mergedMap.set(u.id, {
            id: `supa_${u.id}`,
            userId: u.id,
            name: u.name || u.email?.split('@')[0] || 'User',
            email: u.email,
            role: u.role || 'student',
            branch: u.branch || 'Kathmandu Central Campus',
            currentTask: (u as any).currentTask || 'Active on Portal',
            ip: 'Verified Session',
            device: 'Web Browser',
            lastActive: u.lastActive,
          });
        }
      }
    }
  } catch (err) {
    console.warn('Activity Supabase user lookup warning:', err);
  }

  let sessions = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.lastActive || 0).getTime() - new Date(a.lastActive || 0).getTime()
  );

  // If branch admin, filter to their branch
  if (adminUser.role === 'branch_admin' && adminUser.branch) {
    sessions = sessions.filter((s: any) => s.branch === adminUser.branch);
  }

  // Ensure DAU is at least the number of currently active sessions
  dailyActiveUsers = Math.max(dailyActiveUsers, sessions.length);

  return NextResponse.json({
    success: true,
    sessions,
    onlineCount: sessions.length,
    dailyActiveUsers,
  });
}

export async function DELETE(request: NextRequest) {
  const adminUser = await verifyAdminAuth(request);
  if (!adminUser) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId') || searchParams.get('userId');

  if (!sessionId) {
    return NextResponse.json({ success: false, message: 'Missing session ID' }, { status: 400 });
  }

  const removed = sessionTracker.removeSession(sessionId);
  return NextResponse.json({ success: true, message: removed ? 'Session disconnected' : 'Session not found' });
}
