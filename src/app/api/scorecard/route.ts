import { NextRequest, NextResponse } from 'next/server';
import { verifyApprovedAuth } from '@/lib/auth';
import { supabaseStore } from '@/server/db/supabaseStore';
import { supabaseAuthAdapter } from '@/server/services/supabaseAuthAdapter';

export async function POST(request: NextRequest) {
  const auth = await verifyApprovedAuth(request);
  if (!auth.user) {
    return NextResponse.json(
      { success: false, message: auth.errorMessage || 'Unauthorized' },
      { status: auth.errorStatus || 401 }
    );
  }

  try {
    const body = await request.json();
    const {
      mockTestId,
      testTitle,
      overallScore,
      communicativeSkills,
      enablingSkills,
      questionResults,
      answeredCount,
      totalQuestions,
    } = body;

    if (overallScore === undefined || overallScore === null || isNaN(Number(overallScore))) {
      return NextResponse.json(
        { success: false, message: 'Valid overallScore is required.' },
        { status: 400 }
      );
    }

    const uid = auth.user.id || auth.user._id;
    const scorecard = await supabaseStore.insertItem('scorecards', {
      _id: `sc_${Date.now()}`,
      userId: uid,
      userEmail: (auth.user.email || '').toLowerCase(),
      studentName: auth.user.name || auth.user.email?.split('@')[0] || 'Student',
      branch: auth.user.branch || 'Direct Enrollment',
      mockTestId: mockTestId || `mock_${Date.now()}`,
      testTitle: testTitle || 'Full PTE Academic Mock Test',
      overallScore: Math.round(Number(overallScore)),
      speaking: Math.round(Number(communicativeSkills?.speaking || 0)),
      writing: Math.round(Number(communicativeSkills?.writing || 0)),
      reading: Math.round(Number(communicativeSkills?.reading || 0)),
      listening: Math.round(Number(communicativeSkills?.listening || 0)),
      communicativeSkills: communicativeSkills || {},
      enablingSkills: enablingSkills || {},
      questionResults: Array.isArray(questionResults) ? questionResults : [],
      answeredCount: Number(answeredCount) || 0,
      totalQuestions: Number(totalQuestions) || 0,
    });

    // Update user's real progress, lastActive & XP in Supabase Auth (single source of truth)
    const earnedXp = 50;
    let updatedXp: number | undefined;
    const fresh = await supabaseAuthAdapter.getUserById(uid);
    if (fresh) {
      const nextXp = (Number(fresh.xp) || 0) + earnedXp;
      updatedXp = nextXp;
      await supabaseAuthAdapter.updateUser(uid, {
        xp: nextXp,
        streak: Math.max(1, Number(fresh.streak) || 1),
        lastActive: new Date().toISOString(),
        progress: {
          ...fresh.progress,
          completedCount: (Number(fresh.progress?.completedCount) || 0) + 1,
          xp: nextXp,
          speaking: communicativeSkills?.speaking || fresh.progress?.speaking || 0,
          writing: communicativeSkills?.writing || fresh.progress?.writing || 0,
          reading: communicativeSkills?.reading || fresh.progress?.reading || 0,
          listening: communicativeSkills?.listening || fresh.progress?.listening || 0,
        },
      });
    }

    return NextResponse.json({ success: true, scorecardId: scorecard._id, scorecard, updatedXp });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save scorecard' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyApprovedAuth(request);
  if (!auth.user) {
    return NextResponse.json(
      { success: false, message: auth.errorMessage || 'Unauthorized', scorecards: [] },
      { status: auth.errorStatus || 401 }
    );
  }

  try {
    const allScorecards = await supabaseStore.getCollection<any>('scorecards');
    const uid = auth.user.id || auth.user._id;
    const email = (auth.user.email || '').toLowerCase();

    // Strict per-user scoping: users only ever read their own scorecards
    const userScorecards = (allScorecards || []).filter(
      (s: any) => s.userId === uid || (s.userEmail && String(s.userEmail).toLowerCase() === email)
    );

    return NextResponse.json({ success: true, scorecards: userScorecards });
  } catch {
    return NextResponse.json({ success: true, scorecards: [] });
  }
}
