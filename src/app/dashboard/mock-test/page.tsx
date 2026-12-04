'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Play,
  Clock,
  Trophy,
  Layers,
  FileText,
  ArrowRight,
  ArrowLeft,
  Activity,
  Award,
  RefreshCcw,
  Mic,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { PTEPracticeQuestions } from '@/data/practice-questions';
import QuestionEngine from '@/components/QuestionEngines';
import MockTestEquipmentCheck from '@/components/MockTestEquipmentCheck';
import { authFetch } from '@/lib/session';

const AUTOSAVE_KEY = 'pte_mock_test_autosave_v2';

const MOCK_TESTS = [
  { id: 1, title: 'Mock Test 1: Academic Core Set A', difficulty: 'EASY', durationMinutes: 45, modules: '4 Modules' },
  { id: 2, title: 'Mock Test 2: Academic Core Set B', difficulty: 'EASY', durationMinutes: 45, modules: '4 Modules' },
  { id: 3, title: 'Mock Test 3: University Research Set', difficulty: 'MEDIUM', durationMinutes: 45, modules: '4 Modules' },
  { id: 4, title: 'Mock Test 4: Global Economy & Policy', difficulty: 'MEDIUM', durationMinutes: 45, modules: '4 Modules' },
  { id: 5, title: 'Mock Test 5: Science & Innovation', difficulty: 'HARD', durationMinutes: 45, modules: '4 Modules' },
  { id: 6, title: 'Mock Test 6: Full Proficiency Challenge', difficulty: 'HARD', durationMinutes: 45, modules: '4 Modules' },
];

function getBandLabel(score: number): string {
  if (score >= 84) return 'Superior (84+ / Band 9.0)';
  if (score >= 79) return 'Proficient Plus (79–83 / Band 8.0)';
  if (score >= 65) return 'Proficient (65–78 / Band 7.0)';
  if (score >= 50) return 'Competent (50–64 / Band 6.0)';
  return 'Developing (< 50 GSE)';
}

function buildCompleteMockQuestions(seedIndex: number) {
  const pickByType = (typeKey: string, fallbackSection?: string, offset = 0) => {
    const matching = PTEPracticeQuestions.filter(
      (q) => (q.type || '').toLowerCase() === typeKey.toLowerCase()
    );
    if (matching.length > 0) {
      return matching[(seedIndex * 3 + offset) % matching.length];
    }
    if (fallbackSection) {
      const secMatch = PTEPracticeQuestions.filter(
        (q) => q.section.toLowerCase() === fallbackSection.toLowerCase()
      );
      if (secMatch.length > 0) {
        return secMatch[(seedIndex * 3 + offset) % secMatch.length];
      }
    }
    return null;
  };

  // Guaranteed diverse PTE Academic mock test covering all advertised task types
  const orderedSlots = [
    // Speaking (4 distinct task types)
    pickByType('read_aloud', 'speaking', 0),
    pickByType('repeat_sentence', 'speaking', 1),
    pickByType('describe_image', 'speaking', 2),
    pickByType('retell_lecture', 'speaking', 3) || pickByType('answer_short_question', 'speaking', 4),
    // Writing (2 distinct task types)
    pickByType('summarize_written_text', 'writing', 0),
    pickByType('write_essay', 'writing', 1),
    // Reading (4 distinct task types: FIB R&W, MCQ, Re-order, FIB Reading)
    pickByType('fib_reading_writing', 'reading', 0),
    pickByType('mcsa_reading', 'reading', 1) || pickByType('mcma_reading', 'reading', 1),
    pickByType('reorder_paragraphs', 'reading', 2),
    pickByType('fib_reading', 'reading', 3),
    // Listening (3 distinct task types: SST, MCQ, Write from Dictation)
    pickByType('summarize_spoken_text', 'listening', 0),
    pickByType('mcsa_listening', 'listening', 1) || pickByType('mcma_listening', 'listening', 1),
    pickByType('write_from_dictation', 'listening', 2),
  ].filter(Boolean);

  // Deduplicate by id just in case
  const seen = new Set<string>();
  return orderedSlots.filter((q: any) => {
    if (seen.has(q.id)) return false;
    seen.add(q.id);
    return true;
  });
}

export default function MockTestPage() {
  const [activeTest, setActiveTest] = useState<any>(null);
  const [pendingCheckTest, setPendingCheckTest] = useState<any>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [totalSecondsLeft, setTotalSecondsLeft] = useState(45 * 60);
  const [answeredScores, setAnsweredScores] = useState<
    Record<string, { score: number; section: string; type: string; title: string; answer: any; explanation: string }>
  >({});
  const [testResult, setTestResult] = useState<any>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pastScorecards, setPastScorecards] = useState<any[]>([]);
  const [resumableSession, setResumableSession] = useState<any>(null);
  const [showExitModal, setShowExitModal] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);

  const openSavedScorecard = (sc: any) => {
    const matchedTest =
      MOCK_TESTS.find((t) => `mock_${t.id}` === sc.mockTestId || t.title === sc.testTitle) || MOCK_TESTS[0];
    setActiveTest({ ...matchedTest, questions: buildCompleteMockQuestions(matchedTest.id) });
    setTestResult({
      mockTestId: sc.mockTestId || `mock_${matchedTest.id}`,
      testTitle: sc.testTitle || matchedTest.title,
      overallScore: Number(sc.overallScore) || 0,
      communicativeSkills: {
        speaking: Number(sc.communicativeSkills?.speaking ?? sc.speaking) || 0,
        writing: Number(sc.communicativeSkills?.writing ?? sc.writing) || 0,
        reading: Number(sc.communicativeSkills?.reading ?? sc.reading) || 0,
        listening: Number(sc.communicativeSkills?.listening ?? sc.listening) || 0,
      },
      enablingSkills: sc.enablingSkills || {},
      questionResults: Array.isArray(sc.questionResults) ? sc.questionResults : [],
      answeredCount: Number(sc.answeredCount) || (Array.isArray(sc.questionResults) ? sc.questionResults.filter((q: any) => q.answered).length : 0),
      totalQuestions: Number(sc.totalQuestions) || (Array.isArray(sc.questionResults) ? sc.questionResults.length : 13),
      createdAt: sc.createdAt,
    });
  };

  // Load saved history from Supabase & check autosaved in-progress mock
  useEffect(() => {
    authFetch('/api/scorecard')
      .then((r) => (r.ok ? r.json() : { scorecards: [] }))
      .then((d) => {
        if (Array.isArray(d.scorecards)) setPastScorecards(d.scorecards);
      })
      .catch(() => {});

    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.testId && parsed?.totalSecondsLeft > 0) {
          setResumableSession(parsed);
        }
      }
    } catch {}
  }, []);

  // Autosave progress whenever state changes during an active exam
  useEffect(() => {
    if (!activeTest || testResult || isEvaluating) return;
    try {
      localStorage.setItem(
        AUTOSAVE_KEY,
        JSON.stringify({
          testId: activeTest.id,
          currentQuestionIndex,
          totalSecondsLeft,
          answeredScores,
          savedAt: new Date().toISOString(),
        })
      );
    } catch {}
  }, [activeTest, currentQuestionIndex, totalSecondsLeft, answeredScores, testResult, isEvaluating]);

  const finishAndSaveMock = useCallback(async () => {
    if (!activeTest || isEvaluating || testResult) return;
    setIsEvaluating(true);

    try {
      const questions: any[] = activeTest.questions || [];
      const sectionBuckets: Record<string, number[]> = {
        speaking: [],
        writing: [],
        reading: [],
        listening: [],
      };

      const questionResults = questions.map((q) => {
        const rec = answeredScores[q.id];
        const sec = (q.section || 'reading').toLowerCase();
        const sc = rec ? Number(rec.score) : 0;
        if (rec && sectionBuckets[sec]) {
          sectionBuckets[sec].push(sc);
        }
        return {
          questionId: q.id,
          title: q.title,
          section: sec,
          type: q.type,
          answered: Boolean(rec),
          score: sc,
          explanation: rec?.explanation || 'Unanswered',
        };
      });

      const avg = (arr: number[]) =>
        arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

      const speaking = avg(sectionBuckets.speaking);
      const writing = avg(sectionBuckets.writing);
      const reading = avg(sectionBuckets.reading);
      const listening = avg(sectionBuckets.listening);

      const nonZero = [speaking, writing, reading, listening].filter((n) => n > 0);
      const overall =
        nonZero.length > 0 ? Math.round(nonZero.reduce((a, b) => a + b, 0) / nonZero.length) : 10;

      const answeredCount = Object.keys(answeredScores).length;

      const resultPayload = {
        mockTestId: `mock_${activeTest.id}`,
        testTitle: activeTest.title,
        overallScore: overall,
        communicativeSkills: { speaking, writing, reading, listening },
        enablingSkills: {
          oralFluency: speaking,
          pronunciation: speaking,
          grammar: writing || reading,
          vocabulary: reading || writing,
          spelling: listening || writing,
          writtenDiscourse: writing,
        },
        questionResults,
        answeredCount,
        totalQuestions: questions.length,
      };

      setSaveError(null);
      const res = await authFetch('/api/scorecard', {
        method: 'POST',
        body: JSON.stringify(resultPayload),
      });
      const saved = await res.json().catch(() => ({}));
      if (!res.ok || !saved.success || !saved.scorecard) {
        setSaveError(saved.error || saved.message || 'Could not save your mock score report. Please click Retry Save.');
        return;
      }

      // Always render the canonical server-computed scorecard so all surfaces match 100%
      const canonical = saved.scorecard;
      setPastScorecards((prev) => [canonical, ...prev.filter((s: any) => (s._id || s.id) !== (canonical._id || canonical.id))]);
      if (typeof window !== 'undefined' && saved.updatedXp !== undefined) {
        window.dispatchEvent(
          new CustomEvent('pte-user-updated', {
            detail: { xp: saved.updatedXp, level: saved.updatedLevel },
          })
        );
      }

      try {
        localStorage.removeItem(AUTOSAVE_KEY);
      } catch {}
      setResumableSession(null);
      setTestResult({
        ...resultPayload,
        overallScore: canonical.overallScore,
        communicativeSkills: {
          speaking: canonical.speaking ?? canonical.communicativeSkills?.speaking ?? 0,
          writing: canonical.writing ?? canonical.communicativeSkills?.writing ?? 0,
          reading: canonical.reading ?? canonical.communicativeSkills?.reading ?? 0,
          listening: canonical.listening ?? canonical.communicativeSkills?.listening ?? 0,
        },
        enablingSkills: canonical.enablingSkills || resultPayload.enablingSkills,
        questionResults: Array.isArray(canonical.questionResults) ? canonical.questionResults : resultPayload.questionResults,
        answeredCount: canonical.answeredCount ?? resultPayload.answeredCount,
        totalQuestions: canonical.totalQuestions ?? resultPayload.totalQuestions,
      });
    } finally {
      setIsEvaluating(false);
    }
  }, [activeTest, answeredScores, isEvaluating, testResult]);

  // Overall countdown timer with auto-submit at 0
  useEffect(() => {
    if (!activeTest || testResult || isEvaluating) return;
    if (totalSecondsLeft <= 0) {
      finishAndSaveMock();
      return;
    }
    const timer = setTimeout(() => setTotalSecondsLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [activeTest, totalSecondsLeft, testResult, isEvaluating, finishAndSaveMock]);

  const startNewTest = (test: any) => {
    const questions = buildCompleteMockQuestions(test.id);
    setActiveTest({ ...test, questions });
    setCurrentQuestionIndex(0);
    setTotalSecondsLeft((test.durationMinutes || 45) * 60);
    setAnsweredScores({});
    setTestResult(null);
  };

  const resumeSavedTest = () => {
    if (!resumableSession) return;
    const base = MOCK_TESTS.find((t) => t.id === resumableSession.testId) || MOCK_TESTS[0];
    const questions = buildCompleteMockQuestions(base.id);
    setActiveTest({ ...base, questions });
    setCurrentQuestionIndex(Math.min(resumableSession.currentQuestionIndex || 0, questions.length - 1));
    setTotalSecondsLeft(resumableSession.totalSecondsLeft || 45 * 60);
    setAnsweredScores(resumableSession.answeredScores || {});
    setTestResult(null);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentQ = activeTest?.questions?.[currentQuestionIndex];

  return (
    <div className="space-y-6 text-slate-900 font-sans pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-2xl text-indigo-600 shadow-2xs shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Full Mock Exams</h1>
            <p className="text-slate-500 text-xs font-semibold mt-0.5">
              Timed PTE Academic simulations with autosave, server-side scoring, and saved scorecards.
            </p>
          </div>
        </div>

        {activeTest && !testResult && !isEvaluating && (
          <div className="flex items-center gap-3">
            <div
              className={`px-3.5 py-2 rounded-xl border font-mono text-xs font-black flex items-center gap-1.5 ${
                totalSecondsLeft < 300
                  ? 'bg-rose-50 border-rose-200 text-rose-700 animate-pulse'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Exam Timer: {formatTime(totalSecondsLeft)}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowExitModal(true)}
              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs rounded-xl border border-rose-200 cursor-pointer"
            >
              Exit &amp; Save
            </button>
          </div>
        )}
      </div>

      {/* Error banner with Retry if saving mock scorecard failed */}
      {saveError && activeTest && !testResult && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-700">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{saveError}</span>
          </div>
          <button
            type="button"
            onClick={finishAndSaveMock}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer shrink-0"
          >
            Retry Save Report
          </button>
        </div>
      )}

      {/* Resume Banner if an autosaved exam exists */}
      {!activeTest && resumableSession && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-indigo-950">Unfinished Mock Exam Autosaved</h3>
              <p className="text-xs text-indigo-800/80 font-medium mt-0.5">
                Question {(resumableSession.currentQuestionIndex || 0) + 1} ·{' '}
                {Object.keys(resumableSession.answeredScores || {}).length} items scored · Time left:{' '}
                {formatTime(resumableSession.totalSecondsLeft)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                localStorage.removeItem(AUTOSAVE_KEY);
                setResumableSession(null);
              }}
              className="px-3.5 py-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 font-bold text-xs cursor-pointer"
            >
              Discard
            </button>
            <button
              onClick={resumeSavedTest}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs cursor-pointer"
            >
              Resume Exam →
            </button>
          </div>
        </div>
      )}

      {!activeTest ? (
        <div className="space-y-8">
          {/* Mock Tests Selection Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {MOCK_TESTS.map((test) => (
              <div
                key={test.id}
                className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="p-2 bg-amber-50 rounded-xl text-amber-500 border border-amber-100 shrink-0">
                      <Trophy className="w-5 h-5 fill-amber-500 text-amber-500" />
                    </div>
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                        test.difficulty === 'EASY'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : test.difficulty === 'MEDIUM'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {test.difficulty}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-slate-900 leading-snug mb-2">{test.title}</h3>
                  <p className="text-slate-500 text-xs font-medium leading-relaxed mb-4">
                    Includes Speaking (with microphone recording), Writing, Reading (FIB, MCQ, Re-order), and Listening prompts.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-500 mb-5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> {test.durationMinutes} min
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-slate-400" /> {test.modules}
                    </span>
                    <span className="flex items-center gap-1.5 text-indigo-600">
                      <Mic className="w-3.5 h-3.5" /> Mic Checked
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setPendingCheckTest(test)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm text-xs cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> Start Mock Test
                </button>
              </div>
            ))}
          </div>

          {/* Saved Mock Test History (Clickable to re-view Scorecard) */}
          {pastScorecards.length > 0 && (
            <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-slate-900">Your Saved Mock Exam History ({pastScorecards.length})</h2>
                <span className="text-[11px] font-bold text-slate-400">Click any report to view full breakdown</span>
              </div>
              <div className="space-y-2.5">
                {pastScorecards.map((sc: any) => (
                  <button
                    type="button"
                    key={sc._id || sc.id}
                    onClick={() => openSavedScorecard(sc)}
                    className="w-full text-left p-4 rounded-2xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-200/80 hover:border-indigo-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-all cursor-pointer group"
                  >
                    <div>
                      <div className="font-extrabold text-slate-900 group-hover:text-indigo-700 transition-colors">
                        {sc.testTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {sc.createdAt ? new Date(sc.createdAt).toLocaleString() : ''} · S:{sc.speaking || 0} W:
                        {sc.writing || 0} R:{sc.reading || 0} L:{sc.listening || 0}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono font-black">
                        {sc.overallScore} / 90 GSE
                      </span>
                      <span className="text-[11px] font-bold text-slate-500">
                        {getBandLabel(Number(sc.overallScore) || 0)}
                      </span>
                      <span className="text-[11px] font-extrabold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                        View Report →
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : isEvaluating ? (
        <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-12 text-center shadow-xs flex flex-col items-center justify-center min-h-[360px]">
          <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4 border border-indigo-100">
            <Activity className="w-8 h-8 text-indigo-600 animate-spin" />
          </div>
          <h2 className="text-xl font-black text-slate-900 mb-2">Saving Your Official Score Report...</h2>
          <p className="text-xs font-semibold text-slate-500 max-w-md">
            Compiling your real evaluated responses across all 4 modules and persisting to your Supabase score history.
          </p>
        </div>
      ) : testResult ? (
        /* Official Score Report with Accurate Band Label & Retake Button */
        <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-6 gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Award className="w-7 h-7 text-indigo-600" />
                <h2 className="text-2xl font-black text-slate-900">PTE Official Score Report</h2>
              </div>
              <p className="text-slate-500 text-xs font-semibold mt-1">
                {testResult.testTitle} · {testResult.answeredCount} of {testResult.totalQuestions} items scored
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => startNewTest(activeTest)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Retake Exam
              </button>
              <button
                onClick={() => setActiveTest(null)}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <RefreshCcw className="w-4 h-4" /> Back to Mock Tests
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-center">
            <div className="md:col-span-1 bg-gradient-to-br from-indigo-600 to-indigo-800 text-white rounded-2xl p-6 flex flex-col justify-center items-center shadow-md">
              <span className="text-xs font-extrabold uppercase tracking-wider opacity-90 mb-1">Overall GSE</span>
              <span className="text-5xl font-mono font-black">{testResult.overallScore}</span>
              <span className="text-[10px] font-bold mt-2 bg-white/20 px-3 py-1 rounded-full">
                {getBandLabel(testResult.overallScore)}
              </span>
            </div>

            <div className="md:col-span-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Speaking', val: testResult.communicativeSkills.speaking, color: 'text-indigo-600' },
                { label: 'Writing', val: testResult.communicativeSkills.writing, color: 'text-sky-600' },
                { label: 'Reading', val: testResult.communicativeSkills.reading, color: 'text-emerald-600' },
                { label: 'Listening', val: testResult.communicativeSkills.listening, color: 'text-purple-600' },
              ].map((s) => (
                <div key={s.label} className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 flex flex-col justify-center">
                  <span className="text-xs font-bold text-slate-500 mb-1 uppercase">{s.label}</span>
                  <span className={`text-3xl font-mono font-black ${s.color}`}>
                    {s.val > 0 ? s.val : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Per-Question Breakdown */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-extrabold text-slate-900">Per-Question Breakdown</h3>
            {testResult.questionResults.map((qr: any, idx: number) => (
              <div
                key={qr.questionId || idx}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-extrabold text-slate-900">
                    Q{idx + 1}: {qr.title}
                  </span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase">
                    {qr.section}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">{qr.explanation}</p>
                </div>
                <span
                  className={`font-mono font-black px-3 py-1 rounded-full shrink-0 self-start sm:self-auto ${
                    qr.answered
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {qr.answered ? `${qr.score} / 90 GSE` : 'Unanswered'}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* LIVE EXAM RUNNER using real complete QuestionEngine items */
        <div className="space-y-5">
          {/* Progress Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-slate-900">
                Item {currentQuestionIndex + 1} of {activeTest.questions.length}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                {Object.keys(answeredScores).length} Scored · Autosaved
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeTest.questions.map((q: any, idx: number) => {
                const done = Boolean(answeredScores[q.id]);
                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentQuestionIndex(idx)}
                    className={`w-7 h-7 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                      idx === currentQuestionIndex
                        ? 'bg-indigo-600 text-white'
                        : done
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {currentQ && (
            <QuestionEngine
              key={currentQ.id}
              question={currentQ}
              onAnswerSubmit={(answer, scoreFeedback) => {
                setAnsweredScores((prev) => ({
                  ...prev,
                  [currentQ.id]: {
                    score: scoreFeedback.overall,
                    section: currentQ.section,
                    type: currentQ.type,
                    title: currentQ.title,
                    answer,
                    explanation: scoreFeedback.explanation || 'Evaluated',
                  },
                }));
              }}
            />
          )}

          {/* Navigation Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
            <button
              onClick={() => setCurrentQuestionIndex((p) => Math.max(0, p - 1))}
              disabled={currentQuestionIndex === 0}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Previous Item
            </button>

            {currentQuestionIndex < activeTest.questions.length - 1 ? (
              <button
                onClick={() => setCurrentQuestionIndex((p) => p + 1)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Next Item <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowFinishModal(true)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Finish &amp; Save Score Report
              </button>
            )}
          </div>
        </div>
      )}

      {/* Inline Exit & Save Confirmation Modal (replaces browser confirm()) */}
      {showExitModal && activeTest && (
        <div className="fixed inset-0 z-[120] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-lg font-black text-slate-900">Exit &amp; Save Mock Exam?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your current progress ({Object.keys(answeredScores).length} of {activeTest.questions.length} items scored,{' '}
              {formatTime(totalSecondsLeft)} remaining) is autosaved. You can resume from this exact question later.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExitModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Keep Practicing
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitModal(false);
                  setResumableSession({
                    testId: activeTest.id,
                    currentQuestionIndex,
                    totalSecondsLeft,
                    answeredScores,
                    savedAt: new Date().toISOString(),
                  });
                  setActiveTest(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Save &amp; Exit Exam
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline Finish Exam Confirmation Modal */}
      {showFinishModal && activeTest && (
        <div className="fixed inset-0 z-[120] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-lg font-black text-slate-900">Submit &amp; Save Official Score Report?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              You have scored <strong>{Object.keys(answeredScores).length}</strong> of{' '}
              <strong>{activeTest.questions.length}</strong> items in {activeTest.title}.
              {Object.keys(answeredScores).length < activeTest.questions.length && (
                <> Unanswered items will be recorded as 0 GSE in your report.</>
              )}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowFinishModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Review Answers
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFinishModal(false);
                  finishAndSaveMock();
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Confirm &amp; Save Report
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingCheckTest && (
        <div className="fixed inset-0 z-[110] bg-slate-900/50 backdrop-blur-xs overflow-y-auto flex items-center justify-center p-4">
          <div className="w-full max-w-3xl">
            <MockTestEquipmentCheck
              testTitle={pendingCheckTest.title}
              onProceed={() => {
                const t = pendingCheckTest;
                setPendingCheckTest(null);
                startNewTest(t);
              }}
              onCancel={() => setPendingCheckTest(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
