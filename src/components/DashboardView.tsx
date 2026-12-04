"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { authFetch } from "@/lib/session";

interface DashboardViewProps {
  onStartPractice: (section: string) => void;
  onStartMock: () => void;
  userSession?: any;
}

export default function DashboardView({ onStartPractice, userSession }: DashboardViewProps) {
  const [mounted, setMounted] = useState(false);
  const [liveUser, setLiveUser] = useState<any>(userSession || null);
  const [history, setHistory] = useState<any[]>([]);
  const [scorecards, setScorecards] = useState<any[]>([]);
  const [tasks, setTasks] = useState([
    { id: 1, label: "Take 15-Minute Diagnostic Baseline Test", completed: false },
    { id: 2, label: "Complete 1 Speaking Read Aloud set", completed: false },
    { id: 3, label: "Complete 1 Writing Essay template practice", completed: false },
    { id: 4, label: "Practice 1 Reading Fill in the Blanks", completed: false },
    { id: 5, label: "Complete 1 Write from Dictation exercise", completed: false },
  ]);

  useEffect(() => {
    if (userSession) setLiveUser(userSession);
  }, [userSession]);

  useEffect(() => {
    setMounted(true);
    Promise.all([
      authFetch("/api/auth/me").then((r) => (r.ok ? r.json() : { user: null })),
      authFetch("/api/practice/history?limit=100").then((r) => (r.ok ? r.json() : { history: [] })),
      authFetch("/api/scorecard").then((r) => (r.ok ? r.json() : { scorecards: [] })),
    ])
      .then(([meData, histData, scData]) => {
        if (meData?.user) setLiveUser(meData.user);
        const h = Array.isArray(histData.history) ? histData.history : [];
        const sc = Array.isArray(scData.scorecards) ? scData.scorecards : [];
        setHistory(h);
        setScorecards(sc);
      })
      .catch(() => {});
  }, []);

  if (!mounted) {
    return <div suppressHydrationWarning className="min-h-screen bg-slate-50" />;
  }

  const toggleTask = (id: number) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const activeProfile = liveUser || userSession;
  const completedCount = tasks.filter((t) => t.completed).length;
  const displayName = activeProfile?.name ? activeProfile.name.split(" ")[0] : "Student";
  const userStreak = Number(activeProfile?.streak) || 0;
  const userTargetGSE = Number(activeProfile?.pteGoal) || 79;
  const derivedXp = Math.max(Number(activeProfile?.xp) || 0, history.length * 15 + scorecards.length * 50);
  const userLevel = Math.max(1, Math.floor(derivedXp / 100) + 1);

  // Real section averages from THIS user's actual scored attempts
  const avgForSection = (sec: string): number | null => {
    const vals = history
      .filter((h) => (h.section || "").toLowerCase() === sec)
      .map((h) => Number(h.overallScore))
      .filter((n) => !isNaN(n) && n > 0);
    for (const sc of scorecards) {
      const v = Number(sc?.[sec] ?? sc?.communicativeSkills?.[sec]);
      if (!isNaN(v) && v > 0) vals.push(v);
    }
    if (vals.length === 0) return null;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  };

  const sScore = avgForSection("speaking");
  const wScore = avgForSection("writing");
  const rScore = avgForSection("reading");
  const lScore = avgForSection("listening");
  const validScores = [sScore, wScore, rScore, lScore].filter((v): v is number => v !== null);
  const overallPredicted =
    validScores.length > 0
      ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length)
      : null;

  // Real today's activity counters (same local calendar day OR within last 24h to avoid UTC boundary drift)
  const todayStr = new Date().toDateString();
  const nowMs = Date.now();
  const isToday = (iso?: string) => {
    if (!iso) return false;
    const d = new Date(iso);
    return d.toDateString() === todayStr || nowMs - d.getTime() <= 24 * 60 * 60 * 1000;
  };
  const dailyCounts = {
    mocks: scorecards.filter((s) => isToday(s.createdAt)).length,
    reading: history.filter((h) => (h.section || "").toLowerCase() === "reading" && isToday(h.createdAt)).length,
    listening: history.filter((h) => (h.section || "").toLowerCase() === "listening" && isToday(h.createdAt)).length,
    writing: history.filter((h) => (h.section || "").toLowerCase() === "writing" && isToday(h.createdAt)).length,
    speaking: history.filter((h) => (h.section || "").toLowerCase() === "speaking" && isToday(h.createdAt)).length,
  };

  return (
    <div className="flex flex-col gap-6 pb-12 font-sans">
      {/* 1. Top Diagnostic Test Banner */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 rounded-2xl p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-xl shadow-2xs shrink-0">
            ⚡
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold">Establish your baseline PTE GSE Score</h3>
            <p className="text-xs text-indigo-100 mt-0.5 font-medium">
              Take the 15-minute diagnostic across Speaking, Writing, Reading &amp; Listening with AI feedback.
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/diagnostic"
          className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 font-extrabold text-xs shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <span>Start Diagnostic Test</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* 2. Header Greeting & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Welcome back, {displayName}! 👋
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-extrabold text-[10px] border border-indigo-100 uppercase">
              Level {userLevel}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-semibold">
            Target: <strong className="text-indigo-600 font-bold">{userTargetGSE}+ GSE</strong> • Branch:{" "}
            <strong className="text-slate-700">{userSession?.branch || "Direct Enrollment"}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <Link
            href="/dashboard?tab=templates"
            className="flex-1 sm:flex-none justify-center px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <span>📚 Templates Vault</span>
          </Link>
          <a
            href="https://wa.me/9779763876490"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 sm:flex-none justify-center px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs border border-emerald-200 flex items-center gap-1.5 shadow-2xs"
          >
            <span>💬 WhatsApp Support</span>
          </a>
        </div>
      </div>

      {/* 3. Real Score Prediction, Study Streak & Today's Tasks Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
          <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-2">
            PTE GSE Score Prediction
          </span>

          <div className="flex flex-col items-center justify-center py-3">
            <div className="relative w-28 h-28 flex items-center justify-center rounded-full border-8 border-indigo-100 border-t-indigo-600 border-r-indigo-500 shadow-inner">
              <div className="flex flex-col items-center">
                <span className="text-3xl font-black text-slate-900 font-mono">
                  {overallPredicted !== null ? overallPredicted : "—"}
                </span>
                <span className="text-[9px] text-slate-400 font-extrabold uppercase">
                  Target {userTargetGSE}+ GSE
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-slate-100 text-center">
            <div>
              <span className="text-[10px] text-slate-400 block font-bold">Speaking</span>
              <span className="text-xs font-black text-slate-800 font-mono">{sScore !== null ? sScore : "—"}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-bold">Writing</span>
              <span className="text-xs font-black text-slate-800 font-mono">{wScore !== null ? wScore : "—"}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-bold">Reading</span>
              <span className="text-xs font-black text-slate-800 font-mono">{rScore !== null ? rScore : "—"}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-bold">Listening</span>
              <span className="text-xs font-black text-slate-800 font-mono">{lScore !== null ? lScore : "—"}</span>
            </div>
          </div>
        </div>

        {/* Study Streak Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-2">
              Study Streak &amp; Consistency
            </span>

            <div className="flex items-center gap-3 my-2">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-2xl shadow-2xs">
                🔥
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900 font-mono">{userStreak} Days</div>
                <span className="text-xs text-slate-500 font-semibold">
                  {history.length + scorecards.length} total scored attempts
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 mt-4">
              {Array.from({ length: 14 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-7 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                    i < userStreak ? "bg-emerald-500 text-white shadow-2xs" : "bg-slate-100 text-slate-400"
                  }`}
                >
                  D{i + 1}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Today's Tasks Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Today&apos;s Checklist</span>
              <span className="text-xs font-black text-indigo-600 font-mono">
                {completedCount}/{tasks.length} Done
              </span>
            </div>

            <div className="w-full bg-slate-100 h-2 rounded-full mb-4 overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-300 rounded-full"
                style={{ width: `${(completedCount / tasks.length) * 100}%` }}
              />
            </div>

            <div className="space-y-2.5">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  className="flex items-center gap-3 cursor-pointer group select-none"
                >
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all shrink-0 ${
                      task.completed
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-slate-300 group-hover:border-indigo-500"
                    }`}
                  >
                    {task.completed && <span className="text-[9px] font-black">✓</span>}
                  </div>
                  <span
                    className={`text-xs font-semibold leading-relaxed ${
                      task.completed ? "text-slate-400 line-through" : "text-slate-700"
                    }`}
                  >
                    {task.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Daily Activity Limits & AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
          <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-3">
            Today&apos;s Activity Counters
          </span>
          <div className="space-y-2 text-xs font-semibold">
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Mock Exams completed today</span>
              <span className="font-mono font-black text-slate-900">{dailyCounts.mocks}</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Speaking items scored today</span>
              <span className="font-mono font-black text-slate-900">{dailyCounts.speaking}</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Writing items scored today</span>
              <span className="font-mono font-black text-slate-900">{dailyCounts.writing}</span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Reading items scored today</span>
              <span className="font-mono font-black text-slate-900">{dailyCounts.reading}</span>
            </div>
            <div className="flex justify-between items-center py-1.5">
              <span className="text-slate-600">Listening items scored today</span>
              <span className="font-mono font-black text-slate-900">{dailyCounts.listening}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
              High-Impact Practice Focus
            </span>
          </div>
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-indigo-950">🎧 Write From Dictation</span>
                <span className="text-[10px] font-black text-indigo-600 uppercase">High Impact</span>
              </div>
              <p className="text-[11px] text-slate-600 font-medium mt-1">
                Contributes directly to both Listening and Writing GSE scores.
              </p>
              <button
                onClick={() => onStartPractice("listening")}
                className="mt-2 text-[11px] font-extrabold text-indigo-600 hover:underline cursor-pointer"
              >
                Practice Listening →
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-purple-950">🎙️ Read Aloud &amp; Repeat Sentence</span>
                <span className="text-[10px] font-black text-purple-600 uppercase">Core Speaking</span>
              </div>
              <p className="text-[11px] text-slate-600 font-medium mt-1">
                Record with your microphone for Oral Fluency and Pronunciation feedback.
              </p>
              <button
                onClick={() => onStartPractice("speaking")}
                className="mt-2 text-[11px] font-extrabold text-purple-600 hover:underline cursor-pointer"
              >
                Practice Speaking →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Quick Practice Modules */}
      <div>
        <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-3">
          Quick Practice Modules
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { key: "speaking", label: "Speaking", icon: "🎙️", score: sScore, color: "text-purple-600" },
            { key: "writing", label: "Writing", icon: "✍️", score: wScore, color: "text-blue-600" },
            { key: "reading", label: "Reading", icon: "📖", score: rScore, color: "text-indigo-600" },
            { key: "listening", label: "Listening", icon: "🎧", score: lScore, color: "text-emerald-600" },
          ].map((m) => (
            <div
              key={m.key}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col justify-between hover:border-indigo-300 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl mb-3">
                {m.icon}
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{m.label}</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {m.score !== null ? `Average: ${m.score} / 90 GSE` : "Not attempted yet"}
                </p>
              </div>
              <button
                onClick={() => onStartPractice(m.key)}
                className={`mt-4 text-xs font-extrabold ${m.color} hover:underline flex items-center gap-1 cursor-pointer`}
              >
                Practice Now →
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 6. Real Recent Activity Table (Zero Fake Rows) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
            Recent Scored Activity
          </span>
          <span className="text-xs font-bold text-slate-400">Pearson 10–90 Scale</span>
        </div>

        {history.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-500 font-medium">
            No scored practice items yet. Complete any Speaking, Writing, Reading, or Listening item to see your live scores here.
          </div>
        ) : (
          <div className="space-y-2.5 text-xs">
            {history.slice(0, 6).map((act) => (
              <div
                key={act._id || act.id}
                className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100"
              >
                <div>
                  <h4 className="font-extrabold text-slate-900">
                    {act.questionType || act.questionId}
                  </h4>
                  <span className="text-[10px] text-slate-400 font-medium uppercase">
                    {act.section} · {act.createdAt ? new Date(act.createdAt).toLocaleString() : ""}
                  </span>
                </div>
                <span className="font-mono font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  {act.overallScore} / 90 GSE
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
