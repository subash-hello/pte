"use client";

import React, { useEffect, useState } from "react";
import { authFetch, getUser } from "@/lib/session";

interface ProgressAnalyticsViewProps {
  onNavigateToSection?: (section: string) => void;
}

export function getGseBandLabel(score: number): string {
  if (score >= 84) return "Superior (84+ / Band 9.0)";
  if (score >= 79) return "Proficient Plus (79–83 / Band 8.0)";
  if (score >= 65) return "Proficient (65–78 / Band 7.0)";
  if (score >= 50) return "Competent (50–64 / Band 6.0)";
  if (score > 0) return "Developing (< 50 GSE)";
  return "Not Tested Yet";
}

export default function ProgressAnalyticsView({ onNavigateToSection }: ProgressAnalyticsViewProps) {
  const [user, setUser] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [scorecards, setScorecards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = getUser();
    if (u) setUser(u);

    Promise.all([
      authFetch("/api/practice/history?limit=50").then((r) => (r.ok ? r.json() : { history: [] })),
      authFetch("/api/scorecard").then((r) => (r.ok ? r.json() : { scorecards: [] })),
    ])
      .then(([histData, scData]) => {
        if (Array.isArray(histData.history)) setHistory(histData.history);
        if (Array.isArray(scData.scorecards)) setScorecards(scData.scorecards);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Compute real section averages strictly from THIS logged-in user's records
  const getSectionRecords = (sec: string) =>
    history.filter((h) => (h.section || "").toLowerCase() === sec);

  const calcAvg = (items: any[], fallbackFromMock?: number): number | null => {
    const scores = items.map((i) => Number(i.overallScore)).filter((n) => !isNaN(n) && n > 0);
    if (fallbackFromMock && fallbackFromMock > 0) scores.push(fallbackFromMock);
    if (scores.length === 0) return null;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  };

  const latestMock = scorecards[0];
  const speakingAvg = calcAvg(getSectionRecords("speaking"), latestMock?.speaking);
  const writingAvg = calcAvg(getSectionRecords("writing"), latestMock?.writing);
  const readingAvg = calcAvg(getSectionRecords("reading"), latestMock?.reading);
  const listeningAvg = calcAvg(getSectionRecords("listening"), latestMock?.listening);

  const validSectionScores = [speakingAvg, writingAvg, readingAvg, listeningAvg].filter(
    (s): s is number => s !== null
  );
  const overallAvg =
    validSectionScores.length > 0
      ? Math.round(validSectionScores.reduce((a, b) => a + b, 0) / validSectionScores.length)
      : null;

  const totalAttempts = history.length + scorecards.length;
  const displayName = user?.name || user?.email?.split("@")[0] || "Student";
  const initials = displayName
    .split(" ")
    .map((p: string) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const targetGse = Number(user?.pteGoal) || 79;

  const sectionStats = [
    {
      title: "Speaking",
      icon: "🗣️",
      score: speakingAvg,
      completed: getSectionRecords("speaking").length,
      color: "from-blue-600 to-indigo-600",
      badgeColor: "bg-blue-100 text-blue-800",
    },
    {
      title: "Writing",
      icon: "✍️",
      score: writingAvg,
      completed: getSectionRecords("writing").length,
      color: "from-purple-600 to-pink-600",
      badgeColor: "bg-purple-100 text-purple-800",
    },
    {
      title: "Reading",
      icon: "📖",
      score: readingAvg,
      completed: getSectionRecords("reading").length,
      color: "from-emerald-600 to-teal-600",
      badgeColor: "bg-emerald-100 text-emerald-800",
    },
    {
      title: "Listening",
      icon: "🎧",
      score: listeningAvg,
      completed: getSectionRecords("listening").length,
      color: "from-amber-500 to-orange-600",
      badgeColor: "bg-amber-100 text-amber-800",
    },
  ];

  // Aggregate enabling skills from real evaluated submissions
  const enablingSkillAvg = (key: string): number | null => {
    const vals: number[] = [];
    history.forEach((h) => {
      const v = Number(h.enablingSkills?.[key]);
      if (!isNaN(v) && v > 0) vals.push(v);
    });
    scorecards.forEach((s) => {
      const v = Number(s.enablingSkills?.[key]);
      if (!isNaN(v) && v > 0) vals.push(v);
    });
    if (vals.length === 0) return null;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  };

  const enablingSkills = [
    { name: "Oral Fluency", score: enablingSkillAvg("fluency") ?? enablingSkillAvg("oralFluency"), color: "bg-indigo-600" },
    { name: "Pronunciation", score: enablingSkillAvg("pronunciation"), color: "bg-blue-600" },
    { name: "Grammar & Syntax", score: enablingSkillAvg("grammar"), color: "bg-purple-600" },
    { name: "Vocabulary Range", score: enablingSkillAvg("vocabulary"), color: "bg-emerald-600" },
    { name: "Written Discourse / Form", score: enablingSkillAvg("form") ?? enablingSkillAvg("writtenDiscourse"), color: "bg-pink-600" },
    { name: "Spelling Accuracy", score: enablingSkillAvg("spelling"), color: "bg-amber-500" },
  ];

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto pb-12">
      {/* 1. Real Logged-In Student Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-5 sm:p-6 md:p-8 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-5 sm:gap-6 border border-slate-800">
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-extrabold text-xl sm:text-2xl shadow-lg border border-indigo-400/30 shrink-0">
            {initials || "ST"}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">{displayName}</h1>
              <span className="text-[10px] sm:text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                {overallAvg !== null ? getGseBandLabel(overallAvg) : "No Scored Attempts Yet"}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-medium">
              Overall GSE:{" "}
              <strong className="text-indigo-300 font-bold">
                {overallAvg !== null ? `${overallAvg} / 90 GSE` : "—"}
              </strong>{" "}
              • {(Number(user?.xp) || 0).toLocaleString()} XP • {Number(user?.streak) || 0}-Day Streak
            </p>
          </div>
        </div>

        <div className="w-full md:w-auto flex items-center justify-around md:justify-start gap-3 sm:gap-4 bg-slate-800/80 backdrop-blur-md p-3.5 sm:p-4 rounded-2xl border border-slate-700">
          <div className="text-center px-3 border-r border-slate-700">
            <span className="text-xs text-slate-400 block font-semibold">Attempts</span>
            <span className="text-xl font-extrabold text-white font-mono">{totalAttempts}</span>
          </div>
          <div className="text-center px-3 border-r border-slate-700">
            <span className="text-xs text-slate-400 block font-semibold">Avg GSE</span>
            <span className="text-xl font-extrabold text-emerald-400 font-mono">
              {overallAvg !== null ? overallAvg : "—"}
            </span>
          </div>
          <div className="text-center px-3">
            <span className="text-xs text-slate-400 block font-semibold">Target</span>
            <span className="text-xl font-extrabold text-indigo-400 font-mono">{targetGse}+</span>
          </div>
        </div>
      </div>

      {/* 2. 4 Section Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {sectionStats.map((sec) => (
          <div
            key={sec.title}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4 hover:shadow-md transition-all group"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-2xl">{sec.icon}</span>
                <span className={`text-xs font-mono font-extrabold px-2.5 py-1 rounded-full ${sec.badgeColor}`}>
                  {sec.score !== null ? `${sec.score} / 90 GSE` : "Not tested"}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 mt-3 group-hover:text-indigo-600 transition-colors">
                {sec.title} Section
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{sec.completed} scored items completed</p>

              <div className="w-full bg-slate-100 h-2 rounded-full mt-3 overflow-hidden">
                <div
                  className={`bg-gradient-to-r ${sec.color} h-full rounded-full transition-all duration-500`}
                  style={{ width: `${sec.score !== null ? Math.round((sec.score / 90) * 100) : 0}%` }}
                />
              </div>
            </div>

            {onNavigateToSection && (
              <button
                onClick={() => onNavigateToSection(sec.title.toLowerCase())}
                className="w-full py-2 bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Practice {sec.title} →
              </button>
            )}
          </div>
        ))}
      </div>

      {/* 3. Enabling Skills Breakdown */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">PTE Enabling Skills Breakdown</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Calculated directly from your own evaluated practice and mock test submissions
            </p>
          </div>
          <span className="text-xs font-bold font-mono text-indigo-600 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
            Official 10–90 GSE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {enablingSkills.map((sk) => (
            <div key={sk.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span>{sk.name}</span>
                <span className="font-mono text-indigo-600">
                  {sk.score !== null ? `${sk.score} / 90 GSE` : "—"}
                </span>
              </div>
              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
                <div
                  className={`${sk.color} h-full rounded-full transition-all duration-700`}
                  style={{ width: `${sk.score !== null ? Math.round((sk.score / 90) * 100) : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Mock Test Scorecards History */}
      {scorecards.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
            Mock Exam Scorecards ({scorecards.length})
          </h3>
          <div className="space-y-2.5">
            {scorecards.map((sc: any) => (
              <div
                key={sc._id || sc.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-extrabold text-slate-900">{sc.testTitle || "Full PTE Mock Test"}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {sc.createdAt ? new Date(sc.createdAt).toLocaleString() : ""} · S:{sc.speaking || 0} W:
                    {sc.writing || 0} R:{sc.reading || 0} L:{sc.listening || 0}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono font-black shrink-0 self-start sm:self-auto">
                  {sc.overallScore} / 90 GSE
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Completed Practice Attempts Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 mb-4">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
            Your Scored Practice Attempts ({history.length})
          </h3>
          <span className="text-xs font-semibold text-slate-500">Synced with Supabase</span>
        </div>

        {loading ? (
          <div className="text-center py-8 text-slate-400 text-xs font-semibold">Loading your score history...</div>
        ) : history.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs font-medium">
            No scored practice items yet. Complete a Speaking, Writing, Reading, or Listening item to see your real GSE analytics here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-3">Task Type</th>
                  <th className="p-3">Section</th>
                  <th className="p-3">GSE Score</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item: any) => (
                  <tr key={item._id || item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-bold text-slate-900">{item.questionType || item.questionId}</td>
                    <td className="p-3 uppercase font-semibold text-slate-500">{item.section}</td>
                    <td className="p-3 font-mono font-extrabold text-emerald-600">
                      {item.overallScore} / 90 GSE
                    </td>
                    <td className="p-3 text-slate-500">
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
