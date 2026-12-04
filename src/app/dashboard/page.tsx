"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import DashboardView from "@/components/DashboardView";
import QuestionEngine from "@/components/QuestionEngines";
import TemplatesHub from "@/components/TemplatesHub";
import VocabularyHub from "@/components/VocabularyHub";
import MockTestSimulator from "@/components/MockTestSimulator";
import AITutorView from "@/components/AITutorView";
import ProgressAnalyticsView from "@/components/ProgressAnalyticsView";
import NotebookView from "@/components/NotebookView";
import { UserSession } from "@/types/auth";
import { PTEPracticeQuestions } from "@/data/practice-questions";
import { getUser, authFetch } from "@/lib/session";

// Horizontal Item Types Map per Section
const SECTION_ITEM_TYPES_MAP: Record<
  string,
  { type: string; label: string; icon: string; countBadge?: string }[]
> = {
  speaking: [
    { type: "all", label: "All Speaking (250 Items)", icon: "🗣️" },
    { type: "read_aloud", label: "Read Aloud", icon: "🎙️", countBadge: "✨ 50" },
    { type: "repeat_sentence", label: "Repeat Sentence", icon: "🔄", countBadge: "✨ 50" },
    { type: "describe_image", label: "Describe Image", icon: "📊", countBadge: "✨ 50" },
    { type: "retell_lecture", label: "Re-tell Lecture", icon: "🗣️", countBadge: "✨ 50" },
    { type: "answer_short_question", label: "Answer Short Question", icon: "❓", countBadge: "✨ 50" },
  ],
  writing: [
    { type: "all", label: "All Writing (100 Items)", icon: "✍️" },
    { type: "summarize_written_text", label: "Summarize Written Text", icon: "📝", countBadge: "✨ 50" },
    { type: "write_essay", label: "Write Essay", icon: "✍️", countBadge: "✨ 50" },
  ],
  reading: [
    { type: "all", label: "All Reading (250 Items)", icon: "📖" },
    { type: "fib_reading_writing", label: "Fill in the Blanks (R&W)", icon: "🔤", countBadge: "✨ 50" },
    { type: "mcma_reading", label: "MCMA (Reading)", icon: "☑️", countBadge: "✨ 50" },
    { type: "reorder_paragraphs", label: "Re-order Paragraphs", icon: "🧩", countBadge: "✨ 50" },
    { type: "fib_reading", label: "Fill in the Blanks (Reading)", icon: "📑", countBadge: "✨ 50" },
    { type: "mcsa_reading", label: "MCSA (Reading)", icon: "🔘", countBadge: "✨ 50" },
  ],
  listening: [
    { type: "all", label: "All Listening (400 Items)", icon: "🎧" },
    { type: "summarize_spoken_text", label: "Summarize Spoken Text", icon: "🎧", countBadge: "✨ 50" },
    { type: "mcma_listening", label: "MCMA (Listening)", icon: "☑️", countBadge: "✨ 50" },
    { type: "fib_listening", label: "FIB (Listening)", icon: "✍️", countBadge: "✨ 50" },
    { type: "highlight_correct_summary", label: "Highlight Correct Summary", icon: "🎯", countBadge: "✨ 50" },
    { type: "mcsa_listening", label: "MCSA (Listening)", icon: "🔘", countBadge: "✨ 50" },
    { type: "select_missing_word", label: "Select Missing Word", icon: "❓", countBadge: "✨ 50" },
    { type: "highlight_incorrect_words", label: "Highlight Incorrect Words", icon: "🔍", countBadge: "✨ 50" },
    { type: "write_from_dictation", label: "Write from Dictation", icon: "✍️", countBadge: "✨ 50" },
  ],
};

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawTab = searchParams.get("tab") || "dashboard";
  const [activeTab, setActiveTab] = useState<string>(rawTab);
  const [selectedSection, setSelectedSection] = useState<"all" | "speaking" | "writing" | "reading" | "listening">("all");
  const [selectedItemType, setSelectedItemType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeQuestion, setActiveQuestion] = useState<any | null>(null);
  const [activeMockId, setActiveMockId] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [completedItems, setCompletedItems] = useState<Record<string, { score: number }>>({});
  const [userSession, setUserSession] = useState<UserSession | null>(null);
  const [studyFiles, setStudyFiles] = useState<any[]>([]);
  const itemsPerPage = 12;

  useEffect(() => {
    setActiveTab(rawTab);
    setActiveQuestion(null);
    setActiveMockId(null);
    setSelectedItemType("all");
    if (["speaking", "writing", "reading", "listening"].includes(rawTab)) {
      setSelectedSection(rawTab as any);
    } else {
      setSelectedSection("all");
    }
  }, [rawTab]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        // Remove any legacy shared completion cache so brand-new students always start at 0 completions
        localStorage.removeItem("pte_completed_items");
        const savedSession = getUser();
        if (savedSession) {
          setUserSession(savedSession as unknown as UserSession);
        }
      } catch (e) {}

      // Refresh profile from server so Dashboard greeting never shows a stale/wrong name
      authFetch("/api/auth/me")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.success && d.user) {
            setUserSession(d.user as unknown as UserSession);
          }
        })
        .catch(() => {});

      // Hydrate completed items strictly from the logged-in student's real Supabase history (/api/practice/history returns { history })
      authFetch("/api/practice/history?limit=250")
        .then((r) => (r.ok ? r.json() : { history: [] }))
        .then((d) => {
          const map: Record<string, { score: number }> = {};
          const list = Array.isArray(d.history) ? d.history : Array.isArray(d.responses) ? d.responses : [];
          for (const resp of list) {
            if (resp.questionId) {
              map[resp.questionId] = { score: Number(resp.overallScore) || 0 };
            }
          }
          setCompletedItems(map);
        })
        .catch(() => {});

      authFetch("/api/files")
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.files)) setStudyFiles(d.files);
        })
        .catch(() => {});
    }
  }, []);

  const markItemCompleted = (id: string, score: number) => {
    setCompletedItems((prev) => ({ ...prev, [id]: { score } }));
  };

  const currentActiveSection =
    ["speaking", "writing", "reading", "listening"].includes(activeTab)
      ? activeTab
      : selectedSection !== "all"
      ? selectedSection
      : "speaking";

  const filteredQuestions = PTEPracticeQuestions.filter((q) => {
    const matchesSection =
      selectedSection === "all" || q.section.toLowerCase() === selectedSection.toLowerCase();
    const matchesTab =
      activeTab === "dashboard" ||
      activeTab === "practice" ||
      q.section.toLowerCase() === activeTab.toLowerCase();

    const matchesItemType =
      selectedItemType === "all" || q.type === selectedItemType;

    const matchesSearch =
      searchQuery.trim() === "" ||
      (q as any).title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q as any).itemCategory?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q as any).instruction?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q as any).passage?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q as any).text?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSection && matchesTab && matchesItemType && matchesSearch;
  });

  const totalPages = Math.ceil(filteredQuestions.length / itemsPerPage);
  const paginatedQuestions = filteredQuestions.slice(
    (pageNumber - 1) * itemsPerPage,
    pageNumber * itemsPerPage
  );

  const activeItemTypes = SECTION_ITEM_TYPES_MAP[currentActiveSection] || SECTION_ITEM_TYPES_MAP.speaking;

  return (
    <div className="w-full">
      {/* Mock Exam Simulator */}
      {activeMockId && (
        <MockTestSimulator testId={activeMockId} onExit={() => setActiveMockId(null)} />
      )}

      {/* Interactive Question Engine */}
      {!activeMockId && activeQuestion && (
        <div className="flex flex-col gap-4 max-w-4xl mx-auto">
          <button
            onClick={() => setActiveQuestion(null)}
            className="self-start px-4 py-2 rounded-xl bg-white dark:bg-surface border border-slate-200 dark:border-border-glass text-xs font-bold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-surface-hover transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            ← Back to Databank
          </button>
          <QuestionEngine
            question={activeQuestion}
            onAnswerSubmit={(answer: any, scoreFeedback: any) => {
              const score = scoreFeedback?.overallScore || scoreFeedback?.score || 78;
              markItemCompleted(activeQuestion.id, score);
            }}
          />
        </div>
      )}

      {/* Main Home Dashboard Tab */}
      {!activeMockId && !activeQuestion && activeTab === "dashboard" && (
        <DashboardView
          onStartPractice={(section) => {
            router.push(`/dashboard?tab=${section}`);
          }}
          onStartMock={() => {
            router.push("/dashboard/mock-test");
          }}
          userSession={userSession}
        />
      )}

      {/* Practice Modules Grid (Speaking / Writing / Reading / Listening) */}
      {!activeMockId &&
        !activeQuestion &&
        ["speaking", "writing", "reading", "listening", "practice"].includes(activeTab) && (
          <div className="flex flex-col gap-6">
            <div className="bg-white dark:bg-surface p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-border-glass shadow-xs flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-indigo-600 dark:text-accent uppercase tracking-wider">
                    {currentActiveSection} Section Practice
                  </span>
                  <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white mt-1 capitalize flex flex-wrap items-center gap-2">
                    {currentActiveSection === "speaking" && "🗣️ Speaking"}
                    {currentActiveSection === "writing" && "✍️ Writing"}
                    {currentActiveSection === "reading" && "📖 Reading"}
                    {currentActiveSection === "listening" && "🎧 Listening"}
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono font-normal">
                      ({filteredQuestions.length} Practice Items Available)
                    </span>
                  </h2>
                </div>
              </div>

              {/* Sub-Item Filter Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin pt-2 border-t border-slate-200 dark:border-border-glass -mx-1 px-1">
                {activeItemTypes.map((item) => {
                  const isActive = selectedItemType === item.type;
                  return (
                    <button
                      key={item.type}
                      onClick={() => {
                        setSelectedItemType(item.type);
                        setPageNumber(1);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                        isActive
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
                          : "bg-slate-50 dark:bg-surface hover:bg-slate-100 dark:hover:bg-surface-hover text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-border-glass"
                      }`}
                    >
                      <span>{item.icon}</span>
                      <span>{item.label}</span>
                      {item.countBadge && (
                        <span
                          className={`text-[10px] font-extrabold font-mono px-2 py-0.5 rounded-full ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-indigo-50 dark:bg-accent/15 text-indigo-600 dark:text-accent border border-indigo-200 dark:border-accent/20"
                          }`}
                        >
                          {item.countBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Questions Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedQuestions.map((q) => {
                const isCompleted = Boolean(completedItems[q.id]);
                const earnedScore = completedItems[q.id]?.score;

                return (
                  <div
                    key={q.id}
                    onClick={() => setActiveQuestion(q)}
                    className={`bg-white dark:bg-surface rounded-2xl p-5 border transition-all cursor-pointer flex flex-col justify-between group shadow-xs hover:shadow-md ${
                      isCompleted
                        ? "border-emerald-300 bg-emerald-50/40 dark:bg-emerald-500/5 hover:border-emerald-500"
                        : "border-slate-200 dark:border-border-glass hover:border-indigo-500"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border flex items-center gap-1 ${
                          isCompleted
                            ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 font-extrabold"
                            : "bg-indigo-50 dark:bg-accent/15 text-indigo-600 dark:text-accent border-indigo-200 dark:border-accent/25"
                        }`}
                      >
                        <span>{isCompleted ? "✓" : "✨"}</span>
                        <span>{q.itemCategory || q.section}</span>
                      </span>

                      <div className="flex items-center gap-2">
                        {isCompleted && (
                          <span className="text-[10px] font-mono font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-500/30">
                            {earnedScore || 78} GSE
                          </span>
                        )}
                        <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                          {q.timeLimitMinutes || 2} min
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-accent transition-colors line-clamp-1">
                        {q.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed font-medium">
                        {(q as any).text || (q as any).passage || (q as any).instruction || (q as any).promptText}
                      </p>
                    </div>

                    <div
                      className={`mt-4 pt-3 border-t border-slate-100 dark:border-border-glass flex items-center justify-between text-xs font-bold ${
                        isCompleted ? "text-emerald-600 dark:text-emerald-400" : "text-indigo-600 dark:text-accent"
                      }`}
                    >
                      <span>Practice Item #{q.id}</span>
                      <span className="flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                        {isCompleted ? "✓ Completed →" : "Start →"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between bg-white dark:bg-surface p-4 rounded-2xl border border-slate-200 dark:border-border-glass text-xs gap-3">
                <button
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  disabled={pageNumber === 1}
                  className="w-full sm:w-auto px-4 py-2 bg-slate-50 dark:bg-surface hover:bg-slate-100 dark:hover:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl disabled:opacity-40 font-bold text-slate-900 dark:text-white cursor-pointer"
                >
                  ← Previous Page
                </button>
                <span className="text-slate-600 dark:text-slate-400 font-mono font-bold text-center">
                  Page {pageNumber} of {totalPages} ({filteredQuestions.length} Questions Total)
                </span>
                <button
                  onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                  disabled={pageNumber === totalPages}
                  className="w-full sm:w-auto px-4 py-2 bg-slate-50 dark:bg-surface hover:bg-slate-100 dark:hover:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl disabled:opacity-40 font-bold text-slate-900 dark:text-white cursor-pointer"
                >
                  Next Page →
                </button>
              </div>
            )}
          </div>
        )}

      {/* Templates Hub */}
      {!activeMockId && !activeQuestion && activeTab === "templates" && <TemplatesHub />}

      {/* Vocabulary Hub */}
      {!activeMockId && !activeQuestion && activeTab === "vocabulary" && <VocabularyHub />}

      {/* Mock Tests Hub */}
      {!activeMockId && !activeQuestion && activeTab === "mock" && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-surface p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-border-glass shadow-xs">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">30 Full-Length Timed Mock Tests</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Official Pearson format with instant 10–90 GSE scoring diagnostics.</p>
            </div>
            <Link
              href="/dashboard/mock-test"
              className="w-full sm:w-auto text-center px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition-all shrink-0"
            >
              Enter Mock Test Suite →
            </Link>
          </div>
        </div>
      )}

      {/* AI Tutor */}
      {!activeMockId && !activeQuestion && activeTab === "ai_tutor" && <AITutorView />}

      {/* Progress Analytics */}
      {!activeMockId && !activeQuestion && activeTab === "progress" && <ProgressAnalyticsView />}

      {/* Notebook */}
      {!activeMockId && !activeQuestion && activeTab === "notebook" && <NotebookView />}

      {/* Diagnostic Test Quick Link */}
      {!activeMockId && !activeQuestion && activeTab === "diagnostic" && (
        <div className="bg-white dark:bg-surface p-5 sm:p-8 rounded-3xl border border-slate-200 dark:border-border-glass text-center max-w-xl mx-auto space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-accent/15 border border-indigo-200 dark:border-accent/30 text-indigo-600 dark:text-accent flex items-center justify-center mx-auto text-xl font-bold">
            ✨
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">15-Minute PTE Diagnostic Test</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Take this baseline diagnostic test to uncover your strengths and weaknesses across Speaking, Writing, Reading, and Listening.
          </p>
          <Link
            href="/dashboard/diagnostic"
            className="inline-block px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all cursor-pointer"
          >
            Start Diagnostic Test Now →
          </Link>
        </div>
      )}

      {/* Study Files Repository (Synced from Admin Files tab) */}
      {!activeMockId && !activeQuestion && activeTab === "files" && (
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="bg-white dark:bg-surface p-6 rounded-2xl border border-slate-200 dark:border-border-glass shadow-2xs">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">Study Guides &amp; PDF Repository</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
              Download official PTE Academic templates, collocation lists, and guides uploaded by your instructors.
            </p>
          </div>
          <div className="space-y-3">
            {studyFiles.length === 0 ? (
              <div className="bg-white dark:bg-surface p-8 rounded-2xl border border-slate-200 dark:border-border-glass text-center text-xs text-slate-500 font-semibold">
                No study PDFs uploaded yet. Check back soon or explore the Templates Hub.
              </div>
            ) : (
              studyFiles.map((file: any) => (
                <div
                  key={file._id || file.id}
                  className="bg-white dark:bg-surface p-4 rounded-2xl border border-slate-200 dark:border-border-glass shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{file.title}</h3>
                    <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
                      {file.category || "Academics"} · {file.size || "1 MB"}
                    </p>
                  </div>
                  <a
                    href={`/api/files/download?id=${encodeURIComponent(file._id || file.id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold text-center shrink-0"
                  >
                    Open / Download PDF →
                  </a>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* User Guide Tab */}
      {!activeMockId && !activeQuestion && activeTab === "user_guide" && (
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="bg-white dark:bg-surface p-6 rounded-2xl border border-slate-200 dark:border-border-glass shadow-2xs space-y-2">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">Master PTE AI — Student User Guide</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Follow this 4-step workflow to raise your Pearson GSE score from baseline to 79+ quickly.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                step: "Step 1",
                title: "Take the 15-Min Diagnostic",
                desc: "Establish your baseline GSE score across Speaking, Writing, Reading, and Listening so the AI knows your weakest enabling skills.",
                href: "/dashboard/diagnostic",
                cta: "Start Diagnostic →",
              },
              {
                step: "Step 2",
                title: "Practice High-Weightage Tasks Daily",
                desc: "Prioritize Read Aloud, Repeat Sentence, Write From Dictation, and Reading & Writing Fill in the Blanks for maximum score impact.",
                href: "/dashboard?tab=speaking",
                cta: "Open Speaking Lab →",
              },
              {
                step: "Step 3",
                title: "Master 90-Band Templates",
                desc: "Use proven Pearson-safe templates for Describe Image, Re-tell Lecture, Summarize Written Text, and Write Essay.",
                href: "/dashboard?tab=templates",
                cta: "Open Templates Vault →",
              },
              {
                step: "Step 4",
                title: "Take Timed Full Mock Exams",
                desc: "Simulate the real 2-hour Pearson test center environment and review your AI examiner scorecards.",
                href: "/dashboard/mock-test",
                cta: "Launch Mock Test →",
              },
            ].map((card) => (
              <div
                key={card.step}
                className="bg-white dark:bg-surface p-5 rounded-2xl border border-slate-200 dark:border-border-glass shadow-2xs flex flex-col justify-between gap-3"
              >
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase">
                    {card.step}
                  </span>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white mt-2">{card.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                <Link href={card.href} className="text-xs font-extrabold text-indigo-600 hover:underline">
                  {card.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-text-muted">Loading PTE Dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
