import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminAuth } from '@/lib/auth';
import { supabaseStore } from '@/server/db/supabaseStore';
import { supabaseAuthAdapter } from '@/server/services/supabaseAuthAdapter';

function formatHumanReadableAnswer(raw: any): string {
  if (!raw) return '';
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        const parsed = JSON.parse(trimmed);
        return formatHumanReadableAnswer(parsed);
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  if (Array.isArray(raw)) {
    return raw.map((item, idx) => `${idx + 1}. ${typeof item === 'object' ? JSON.stringify(item) : String(item)}`).join('\n');
  }
  if (typeof raw === 'object') {
    return Object.entries(raw)
      .map(([k, v]) => `${k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}: ${String(v)}`)
      .join(' · ');
  }
  return String(raw);
}

export async function GET(request: NextRequest) {
  const adminUser = await verifyAdminAuth(request);
  if (!adminUser) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [responses, scorecards, users] = await Promise.all([
      supabaseStore.getCollection<any>('practice_responses'),
      supabaseStore.getCollection<any>('scorecards'),
      supabaseAuthAdapter.listUsers(),
    ]);

    const userMap = new Map<string, any>();
    users.forEach((u) => {
      userMap.set(u.id, u);
      if (u.email) userMap.set(u.email.toLowerCase(), u);
    });

    const resolveName = (matched: any, record: any) => {
      if (matched?.name && matched.name !== 'Student') return matched.name;
      if (record.studentName && record.studentName !== 'Student') return record.studentName;
      if (matched?.email) return matched.email.split('@')[0];
      if (record.userEmail) return String(record.userEmail).split('@')[0];
      return 'Registered Student';
    };

    const normalizedResponses = (responses || []).map((r: any) => {
      const matched = userMap.get(r.userId) || userMap.get((r.userEmail || '').toLowerCase());
      return {
        id: r._id || r.id || `pr_${Math.random().toString(36).slice(2)}`,
        userId: r.userId || matched?.id || '',
        studentName: resolveName(matched, r),
        studentEmail: matched?.email || r.userEmail || '',
        branch: matched?.branch || r.branch || 'Direct Enrollment',
        practiced: r.questionType || r.questionId || 'PTE Practice Item',
        module: (r.section || 'practice').toLowerCase(),
        score: Number(r.overallScore) || 0,
        rawScore: r.enablingSkills?.content !== undefined ? `${r.enablingSkills.content}/90` : '-',
        date: r.createdAt || new Date().toISOString(),
        userAnswerText: formatHumanReadableAnswer(r.userAnswerText || r.audioTranscript || ''),
        explanation: r.explanation || '',
        feedbackDetails: Array.isArray(r.feedbackDetails) ? r.feedbackDetails : [],
        enablingSkills: r.enablingSkills || {},
      };
    });

    const normalizedScorecards = (scorecards || []).map((s: any) => {
      const matched = userMap.get(s.userId) || userMap.get((s.userEmail || '').toLowerCase());
      return {
        id: s._id || s.id || `sc_${Math.random().toString(36).slice(2)}`,
        userId: s.userId || matched?.id || '',
        studentName: resolveName(matched, s),
        studentEmail: matched?.email || s.userEmail || '',
        branch: matched?.branch || s.branch || 'Direct Enrollment',
        practiced: s.testTitle || s.testName || s.title || 'Full PTE Academic Mock Test',
        module: 'mocktest',
        score: Number(s.overallScore || s.overall) || 0,
        rawScore: `S:${s.speaking || 0} W:${s.writing || 0} R:${s.reading || 0} L:${s.listening || 0}`,
        date: s.createdAt || new Date().toISOString(),
        userAnswerText: '',
        explanation:
          s.summary ||
          `Completed ${s.answeredCount || 0} of ${s.totalQuestions || 0} items across Speaking, Writing, Reading, and Listening.`,
        feedbackDetails: Array.isArray(s.feedback) ? s.feedback : [],
        questionResults: Array.isArray(s.questionResults) ? s.questionResults : [],
        enablingSkills: {
          speaking: s.speaking,
          writing: s.writing,
          reading: s.reading,
          listening: s.listening,
        },
      };
    });

    let combined = [...normalizedScorecards, ...normalizedResponses].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    if (adminUser.role === 'branch_admin' && adminUser.branch) {
      const key = adminUser.branch.toLowerCase().split(' ')[0];
      combined = combined.filter((item) => (item.branch || '').toLowerCase().includes(key));
    }

    return NextResponse.json({ success: true, results: combined });
  } catch (error: any) {
    return NextResponse.json({ success: true, results: [] });
  }
}
