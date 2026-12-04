import { NextRequest, NextResponse } from 'next/server';
import { verifyApprovedAuth } from '@/lib/auth';
import { sessionTracker } from '@/lib/activityStore';
import { supabaseAuthAdapter } from '@/server/services/supabaseAuthAdapter';

const lastPersistedMap = new Map<string, number>();

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyApprovedAuth(request);
    const body = await request.json().catch(() => ({}));

    if (!auth.user) {
      return NextResponse.json(
        { success: false, message: auth.errorMessage || 'Unauthenticated' },
        { status: auth.errorStatus || 401 }
      );
    }
    const authUser = auth.user;
    const userId = authUser.userId || authUser.id;
    const currentTask = body.currentTask || 'Practicing Questions';

    const ip = request.headers.get('x-forwarded-for') || '103.10.28.45';
    const userAgent = request.headers.get('user-agent') || 'Browser Client';

    const session = sessionTracker.recordHeartbeat({
      userId,
      name: authUser.name || 'Student',
      email: authUser.email || '',
      role: authUser.role || 'student',
      branch: authUser.branch || 'Kathmandu Central Campus',
      currentTask,
      ip: `${ip} (Nepal)`,
      device: userAgent.includes('Mobile') ? 'Mobile Device' : 'Desktop Browser',
    });

    // Persist lastActive to Supabase (throttled to once every 45s per Lambda) so serverless Admin Online Now & DAU are accurate
    const now = Date.now();
    const lastPersisted = lastPersistedMap.get(userId) || 0;
    if (now - lastPersisted > 45_000) {
      lastPersistedMap.set(userId, now);
      await supabaseAuthAdapter
        .updateUser(userId, {
          lastActive: new Date(now).toISOString(),
        })
        .catch(() => {});
    }

    return NextResponse.json({ success: true, session });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
