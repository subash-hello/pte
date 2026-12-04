import { NextRequest, NextResponse } from 'next/server';
import { verifyApprovedAuth } from '@/lib/auth';
import { supabaseStore } from '@/server/db/supabaseStore';
import { supabaseAuthAdapter } from '@/server/services/supabaseAuthAdapter';

/**
 * Single canonical server-side score computation for Mock Tests.
 * Every surface (student scorecard, mock history, Dashboard, Progress, Admin Results, Activity log)
 * reads these exact stored numbers.
 */
function computeCanonicalMockScores(questionResults: any[], fallbackSkills: any, fallbackOverall: any) {
  const clamp = (n: number) => Math.min(90, Math.max(0, Math.round(n)));
  const avg = (arr: number[]) => (arr.length > 0 ? clamp(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);

  if (Array.isArray(questionResults) && questionResults.length > 0) {
    const buckets: Record<string, number[]> = {
      speaking: [],
      writing: [],
      reading: [],
      listening: [],
    };
    let answeredCount = 0;

    for (const qr of questionResults) {
      if (qr?.answered) {
        answeredCount += 1;
        const sec = String(qr.section || '').toLowerCase();
        const sc = Number(qr.score);
        if (buckets[sec] && Number.isFinite(sc) && sc > 0) {
          buckets[sec].push(sc);
        }
      }
    }

    const speaking = avg(buckets.speaking);
    const writing = avg(buckets.writing);
    const reading = avg(buckets.reading);
    const listening = avg(buckets.listening);

    const nonZero = [speaking, writing, reading, listening].filter((n) => n > 0);
    const overallScore = nonZero.length > 0 ? avg(nonZero) : 10;

    return {
      overallScore,
      speaking,
      writing,
      reading,
      listening,
      answeredCount,
      totalQuestions: questionResults.length,
    };
  }

  const speaking = clamp(Number(fallbackSkills?.speaking || 0));
  const writing = clamp(Number(fallbackSkills?.writing || 0));
  const reading = clamp(Number(fallbackSkills?.reading || 0));
  const listening = clamp(Number(fallbackSkills?.listening || 0));
  const nonZero = [speaking, writing, reading, listening].filter((n) => n > 0);
  const overallScore =
    nonZero.length > 0 ? avg(nonZero) : clamp(Number(fallbackOverall || 10));

  return {
    overallScore,
    speaking,
    writing,
    reading,
    listening,
    answeredCount: nonZero.length,
    totalQuestions: 0,
  };
}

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
      overallScore: clientOverall,
      communicativeSkills,
      enablingSkills,
      questionResults,
      answeredCount: clientAnswered,
      totalQuestions: clientTotal,
    } = body;

    const canonical = computeCanonicalMockScores(questionResults, communicativeSkills, clientOverall);

    const uid = auth.user.id || auth.user._id;
    const userEmail = (auth.user.email || '').toLowerCase();

    // Atomic per-record insert (throws if persistence fails — never silently drops)
    const scorecard = await supabaseStore.insertItem('scorecards', {
      _id: `sc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: uid,
      userEmail,
      studentName: auth.user.name || auth.user.email?.split('@')[0] || 'Student',
      branch: auth.user.branch || 'Direct Enrollment',
      mockTestId: mockTestId || `mock_${Date.now()}`,
      testTitle: testTitle || 'Full PTE Academic Mock Test',
      overallScore: canonical.overallScore,
      speaking: canonical.speaking,
      writing: canonical.writing,
      reading: canonical.reading,
      listening: canonical.listening,
      communicativeSkills: {
        speaking: canonical.speaking,
        writing: canonical.writing,
        reading: canonical.reading,
        listening: canonical.listening,
      },
      enablingSkills: enablingSkills || {
        oralFluency: canonical.speaking,
        pronunciation: canonical.speaking,
        grammar: canonical.writing || canonical.reading,
        vocabulary: canonical.reading || canonical.writing,
        spelling: canonical.listening || canonical.writing,
        writtenDiscourse: canonical.writing,
      },
      questionResults: Array.isArray(questionResults) ? questionResults : [],
      answeredCount: canonical.answeredCount || Number(clientAnswered) || 0,
      totalQuestions: canonical.totalQuestions || Number(clientTotal) || 0,
    });

    // Compute monotonic XP from this student's real persisted attempts
    const [allResponses, allScorecards, fresh] = await Promise.all([
      supabaseStore.getCollection<any>('practice_responses'),
      supabaseStore.getCollection<any>('scorecards'),
      supabaseAuthAdapter.getUserById(uid),
    ]);

    const userPracticeCount = allResponses.filter(
      (r: any) => (uid && r.userId === uid) || (userEmail && r.userEmail && String(r.userEmail).toLowerCase() === userEmail)
    ).length;
    const userMockCount = allScorecards.filter(
      (s: any) => (uid && s.userId === uid) || (userEmail && s.userEmail && String(s.userEmail).toLowerCase() === userEmail)
    ).length;

    const derivedXp = userPracticeCount * 15 + userMockCount * 50;
    const prevXp = Number(fresh?.xp) || 0;
    const nextXp = Math.max(derivedXp, prevXp + 50);
    const nextLevel = Math.max(1, Math.floor(nextXp / 100) + 1);

    if (fresh) {
      await supabaseAuthAdapter
        .updateUser(uid, {
          xp: nextXp,
          streak: Math.max(1, Number(fresh.streak) || 1),
          level: nextLevel,
          lastActive: new Date().toISOString(),
          progress: {
            ...fresh.progress,
            completedCount: userPracticeCount + userMockCount,
            xp: nextXp,
            speaking: canonical.speaking || fresh.progress?.speaking || 0,
            writing: canonical.writing || fresh.progress?.writing || 0,
            reading: canonical.reading || fresh.progress?.reading || 0,
            listening: canonical.listening || fresh.progress?.listening || 0,
          },
        })
        .catch(() => {});
    }

    return NextResponse.json({
      success: true,
      scorecardId: scorecard._id,
      scorecard,
      updatedXp: nextXp,
      updatedLevel: nextLevel,
    });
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
      (s: any) =>
        (Boolean(uid) && s.userId === uid) ||
        (Boolean(email) && Boolean(s.userEmail) && String(s.userEmail).toLowerCase() === email)
    );

    return NextResponse.json({ success: true, scorecards: userScorecards });
  } catch {
    return NextResponse.json({ success: true, scorecards: [] });
  }
}
