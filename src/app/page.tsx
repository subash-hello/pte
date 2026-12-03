'use client';

import React, { useState } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Mic,
  Volume2,
  Plus,
  Minus,
  Building2,
  MessageCircle,
  SlidersHorizontal,
  FileCheck2,
} from 'lucide-react';
import { clsx } from 'clsx';
import Link from 'next/link';

type ExamPart = 'part1' | 'part2' | 'part3';
type WorkbenchTab = 'read_aloud' | 'dictation' | 'scorecard';

const PRICING_PLANS = [
  {
    id: '7d',
    duration: '7 Days',
    label: 'Exam Week Revision',
    price: 'Rs. 299',
    perDay: 'Rs. 43 / day',
    popular: false,
    summary: 'Built for final-week revision right before your booked Pearson test date.',
    features: [
      'Full access for 7 days across all 20 PTE task types',
      'Unlimited Speaking & Writing rubric evaluations',
      '5 full-length 2-hour timed mock exams',
      'Word-level Read Aloud & WFD diagnostics',
      'GSE 10–90 communicative & enabling score reports',
    ],
  },
  {
    id: '15d',
    duration: '15 Days',
    label: 'Two-Week Sprint',
    price: 'Rs. 599',
    perDay: 'Rs. 40 / day',
    popular: false,
    summary: 'Ideal if you already know the format and need focused mock practice.',
    features: [
      'Full access for 15 days across 1,050+ databank items',
      'Unlimited Speaking & Writing rubric evaluations',
      '12 full-length timed mock exams with section timers',
      'Describe Image, Retell Lecture & Essay structures',
      'Cross-module weakness tracking',
    ],
  },
  {
    id: '30d',
    duration: '1 Month',
    label: 'Standard Candidate Pass',
    price: 'Rs. 999',
    perDay: 'Rs. 33 / day',
    popular: true,
    summary: 'Chosen by most first-time test-takers targeting 65+ or 79+ GSE.',
    features: [
      '30 days unrestricted access to all 1,050+ questions',
      'All 30 full-length timed mock exams unlocked',
      'Unlimited microphone fluency & pronunciation grading',
      'Updated high-frequency Write From Dictation bank',
      'Structured daily study schedule & notebook',
      'Direct WhatsApp support desk',
    ],
  },
  {
    id: '45d',
    duration: '45 Days',
    label: 'Extended Preparation',
    price: 'Rs. 1,299',
    perDay: 'Rs. 29 / day',
    popular: false,
    summary: 'Extra runway to rebuild oral fluency, reading collocations, and spelling.',
    features: [
      '45 days unrestricted access to everything in 1 Month',
      'Full phoneme & hesitation breakdown on Speaking tasks',
      'Summarize Written Text & Essay form validators',
      'Downloadable mock score reports',
      '1-on-1 score report review on WhatsApp',
    ],
  },
  {
    id: '60d',
    duration: '2 Months',
    label: '79+ Target Track',
    price: 'Rs. 1,799',
    perDay: 'Rs. 30 / day',
    popular: false,
    summary: 'Designed for nursing, accounting, and skilled migration 79+ requirements.',
    features: [
      '60 days full platform & mock test access',
      'Complete prediction bank with monthly additions',
      'Unlimited baseline diagnostic retakes',
      'Priority review for Speaking & Essay submissions',
      'Consultancy classroom & branch code linking',
    ],
  },
  {
    id: '90d',
    duration: '3 Months',
    label: 'Complete Foundation',
    price: 'Rs. 2,500',
    perDay: 'Rs. 28 / day',
    popular: false,
    summary: 'Lowest daily rate for candidates starting PTE preparation from scratch.',
    features: [
      '90 days full access to every module & mock exam',
      'All 30 mock papers + complete prediction updates',
      'Academic Word List (AWL) & collocation drills',
      'Full WhatsApp mentor check-ins until exam day',
      'Best value for complete foundational prep',
    ],
  },
];

const SYLLABUS_PARTS: Record<
  ExamPart,
  {
    title: string;
    duration: string;
    description: string;
    tasks: Array<{
      code: string;
      name: string;
      credits: string;
      items: string;
      weight: 'High' | 'Medium' | 'Core';
      href: string;
    }>;
  }
> = {
  part1: {
    title: 'Part 1 · Speaking & Writing',
    duration: '54 – 67 mins',
    description: 'Tested together in one continuous block. Microphone auto-closes after 3 seconds of silence.',
    tasks: [
      { code: 'RA', name: 'Read Aloud', credits: 'Speaking + Reading', items: '50 items', weight: 'High', href: '/dashboard?tab=speaking' },
      { code: 'RS', name: 'Repeat Sentence', credits: 'Speaking + Listening', items: '50 items', weight: 'High', href: '/dashboard?tab=speaking' },
      { code: 'DI', name: 'Describe Image', credits: 'Speaking only', items: '50 items', weight: 'Core', href: '/dashboard?tab=speaking' },
      { code: 'RL', name: 'Re-tell Lecture', credits: 'Speaking + Listening', items: '50 items', weight: 'Core', href: '/dashboard?tab=speaking' },
      { code: 'ASQ', name: 'Answer Short Question', credits: 'Speaking + Listening', items: '50 items', weight: 'Medium', href: '/dashboard?tab=speaking' },
      { code: 'SWT', name: 'Summarize Written Text', credits: 'Writing + Reading', items: '50 items', weight: 'Core', href: '/dashboard?tab=writing' },
      { code: 'WE', name: 'Write Essay (200–300 words)', credits: 'Writing only', items: '50 items', weight: 'Core', href: '/dashboard?tab=writing' },
    ],
  },
  part2: {
    title: 'Part 2 · Reading',
    duration: '29 – 30 mins',
    description: 'Self-paced section timer. Collocation accuracy in Fill in the Blanks drives the majority of marks.',
    tasks: [
      { code: 'FIB-RW', name: 'Reading & Writing: Fill in the Blanks', credits: 'Reading + Writing', items: '50 items', weight: 'High', href: '/dashboard?tab=reading' },
      { code: 'MCMA-R', name: 'Multiple Choice, Multiple Answers', credits: 'Reading (negative marking)', items: '50 items', weight: 'Medium', href: '/dashboard?tab=reading' },
      { code: 'ROP', name: 'Re-order Paragraphs', credits: 'Reading (adjacent pairs)', items: '50 items', weight: 'Core', href: '/dashboard?tab=reading' },
      { code: 'FIB-R', name: 'Reading: Fill in the Blanks (Drag & Drop)', credits: 'Reading only', items: '50 items', weight: 'High', href: '/dashboard?tab=reading' },
      { code: 'MCSA-R', name: 'Multiple Choice, Single Answer', credits: 'Reading only', items: '50 items', weight: 'Medium', href: '/dashboard?tab=reading' },
    ],
  },
  part3: {
    title: 'Part 3 · Listening',
    duration: '30 – 43 mins',
    description: 'Audio plays once automatically. Manage your own clock so you never run out of time before Write From Dictation.',
    tasks: [
      { code: 'SST', name: 'Summarize Spoken Text (50–70 words)', credits: 'Listening + Writing', items: '50 items', weight: 'Core', href: '/dashboard?tab=listening' },
      { code: 'MCMA-L', name: 'Multiple Choice, Multiple Answers', credits: 'Listening (negative marking)', items: '50 items', weight: 'Medium', href: '/dashboard?tab=listening' },
      { code: 'FIB-L', name: 'Fill in the Blanks (Type exact word)', credits: 'Listening + Writing', items: '50 items', weight: 'High', href: '/dashboard?tab=listening' },
      { code: 'HCS', name: 'Highlight Correct Summary', credits: 'Listening + Reading', items: '50 items', weight: 'Medium', href: '/dashboard?tab=listening' },
      { code: 'MCSA-L', name: 'Multiple Choice, Single Answer', credits: 'Listening only', items: '50 items', weight: 'Medium', href: '/dashboard?tab=listening' },
      { code: 'SMW', name: 'Select Missing Word (Beep)', credits: 'Listening only', items: '50 items', weight: 'Medium', href: '/dashboard?tab=listening' },
      { code: 'HIW', name: 'Highlight Incorrect Words', credits: 'Listening + Reading', items: '50 items', weight: 'High', href: '/dashboard?tab=listening' },
      { code: 'WFD', name: 'Write From Dictation', credits: 'Listening + Writing', items: '50 items', weight: 'High', href: '/dashboard?tab=listening' },
    ],
  },
};

const STUDENT_REPORTS = [
  {
    initials: 'PT',
    name: 'Pratima Thapa',
    location: 'Putalisadak, Kathmandu',
    pathway: 'Australia Subclass 500 (Master of IT)',
    before: 64,
    after: 86,
    scores: { s: 89, w: 83, r: 85, l: 87 },
    note: 'I kept losing marks in Reading without realizing Read Aloud and Highlight Incorrect Words were pulling it down. Practicing with the timer and word-stress highlights fixed my pacing in 18 days.',
  },
  {
    initials: 'SM',
    name: 'Sanjiv Maharjan',
    location: 'Kumaripati, Lalitpur',
    pathway: 'Skilled Migration (79+ in each band)',
    before: 72,
    after: 89,
    scores: { s: 90, w: 86, r: 88, l: 90 },
    note: 'Four of my exam Write From Dictation sentences came almost verbatim from the high-frequency set here. Having strict spelling and single-sentence SWT checks saved me from silly form penalties.',
  },
  {
    initials: 'BS',
    name: 'Bikash Shrestha',
    location: 'Chipledhunga, Pokhara',
    pathway: 'UK Nursing & Healthcare Visa',
    before: 58,
    after: 79,
    scores: { s: 82, w: 76, r: 78, l: 80 },
    note: 'Paying Rs. 999 via eSewa for a month of mock tests instead of retaking a Rs. 28,500 exam was the best decision I made. The equipment check felt identical to the real test center.',
  },
];

const FAQS = [
  {
    q: 'How close is the scoring to the actual Pearson PTE Academic exam?',
    a: 'Every task follows Pearson’s GSE (10–90) trait rubrics and cross-module weighting. For example, Read Aloud contributes to both Speaking and Reading, Write From Dictation credits Listening and Writing per matched word, and Summarize Written Text strictly enforces the 5–75 word single-sentence rule.',
  },
  {
    q: 'How do I pay in Nepal or use a consultancy branch code?',
    a: 'You can create a free account first to try the interface. To unlock a full pass (Rs. 299 to Rs. 2,500), pay via eSewa, Khalti, or Fonepay through our WhatsApp desk (+977 976-3876490) for activation within minutes. If you study at a partner consultancy, toggle "From a consultancy?" during signup and enter your Branch Code (such as KTM01 or KIEC13).',
  },
  {
    q: 'Can I practice on my phone as well as my laptop?',
    a: 'Yes. The entire dashboard, question bank, audio recorder, and notebook run in your mobile or desktop browser without installing an app. For full 2-hour mock exams, we recommend sitting at a desk with a wired headset to mirror Pearson test-center conditions.',
  },
  {
    q: 'How does the Consultancy / Coaching Institute Portal work?',
    a: 'Partner consultancies receive a dedicated Branch Admin login, a custom signup code for their students, configurable seat quotas, 1-click student approval, and live access to each student’s mock scorecards and weak modules.',
  },
];

export default function Home() {
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>('read_aloud');
  const [activePart, setActivePart] = useState<ExamPart>('part1');
  const [selectedPlanIdx, setSelectedPlanIdx] = useState<number>(2);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const activePlan = PRICING_PLANS[selectedPlanIdx];
  const currentPart = SYLLABUS_PARTS[activePart];

  return (
    <div className="min-h-dvh bg-[#fafbfc] text-slate-900 font-sans selection:bg-blue-700 selection:text-white">
      <Navbar />

      <main>
        {/* =====================================================================
            HERO: ASYMMETRIC PRODUCT-LED SPLIT + LIVE PTE WORKBENCH
        ===================================================================== */}
        <section className="relative border-b border-slate-200/80 bg-white overflow-hidden">
          {/* Subtle architectural dot-grid texture instead of glowing AI blobs */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.35]"
            style={{
              backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-white to-transparent pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column: Editorial Copy */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-100 border border-slate-200/90 text-[11px] font-mono font-semibold text-slate-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>PEARSON PTE ACADEMIC · GSE 10–90 SIMULATOR</span>
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-black tracking-[-0.03em] text-slate-950 leading-[1.08] font-satoshi">
                  Know your real PTE score before paying{' '}
                  <span className="underline decoration-blue-600/35 decoration-4 underline-offset-4">
                    NPR 28,500
                  </span>{' '}
                  for test day.
                </h1>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  Practice all 20 Pearson PTE Academic tasks under authentic exam timers — with strict 3-second microphone cutoff rules, word-level pronunciation checks, high-frequency dictation banks, and 30 full-length mock papers.
                </p>

                {/* Primary Actions */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <Link
                    href="/signup"
                    className="px-6 py-3.5 rounded-xl bg-[#0b1120] hover:bg-blue-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shadow-xs"
                  >
                    <span>Start Free Practice</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/dashboard/diagnostic"
                    className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <Clock className="w-4 h-4 text-slate-500" />
                    <span>Take 15-Min Baseline Test</span>
                  </Link>
                </div>

                {/* Local Nepal Payment & Trust Note */}
                <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Plans from Rs. 299</span>
                  <span className="text-slate-300">•</span>
                  <span>eSewa / Khalti / Fonepay</span>
                  <span className="text-slate-300">•</span>
                  <span>Supports Consultancy Branch Codes</span>
                </div>
              </div>

              {/* Right Column: Interactive PTE Exam Workbench Preview */}
              <div className="lg:col-span-6">
                <div className="rounded-2xl bg-white border border-slate-200/90 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.14)] overflow-hidden">
                  {/* Window Top Bar */}
                  <div className="bg-[#0b1120] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
                      <span className="ml-1.5 text-[11px] font-mono text-slate-300">
                        PTE Academic Simulator · Candidate Workbench
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-amber-300 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> 00:24 / 00:40
                    </span>
                  </div>

                  {/* Interactive Mode Switcher */}
                  <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {[
                      { id: 'read_aloud', label: '1. Read Aloud (#RA-108)' },
                      { id: 'dictation', label: '2. Write From Dictation' },
                      { id: 'scorecard', label: '3. GSE Score Report' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setWorkbenchTab(t.id as WorkbenchTab)}
                        className={clsx(
                          'px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer',
                          workbenchTab === t.id
                            ? 'bg-white text-slate-950 shadow-2xs border border-slate-200/90'
                            : 'text-slate-600 hover:text-slate-900'
                        )}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* Tab 1: Read Aloud Word-Level Phoneme View */}
                  {workbenchTab === 'read_aloud' && (
                    <div className="p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 rounded">
                          Credits: Speaking + Reading
                        </span>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500 font-medium">
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Clear</span>
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Stress shift</span>
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> Rushed</span>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-[13px] sm:text-sm leading-relaxed text-slate-800">
                        <span className="text-emerald-800 bg-emerald-50/90 px-1 rounded">Empirical research demonstrates that</span>{' '}
                        <span className="text-amber-900 bg-amber-100/80 underline decoration-amber-500 px-1 rounded font-semibold" title="Primary stress placed on 2nd syllable instead of 4th">
                          neuroplasticity
                        </span>{' '}
                        <span className="text-emerald-800 bg-emerald-50/90 px-1 rounded">enables cortical networks to reorganize synaptic</span>{' '}
                        <span className="text-rose-900 bg-rose-100/80 underline decoration-rose-500 px-1 rounded font-semibold" title="Final consonant cluster elided">
                          mechanisms
                        </span>{' '}
                        <span className="text-emerald-800 bg-emerald-50/90 px-1 rounded">following intensive bilingual training.</span>
                      </div>

                      {/* Acoustic Bar + Trait Scores */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 rounded-xl border border-slate-200 bg-white">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                            <Mic className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900">138 words/min · 0 unnatural pauses</div>
                            <div className="text-[11px] text-slate-500">Recorded without 3s mic silence cutoff</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-mono">
                          <div className="px-2.5 py-1 rounded bg-slate-100 text-slate-800">
                            Fluency <strong>86</strong>
                          </div>
                          <div className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                            85 / 90 GSE
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Write From Dictation View */}
                  {workbenchTab === 'dictation' && (
                    <div className="p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 rounded">
                          Credits: Listening + Writing (1 pt / word)
                        </span>
                        <span className="font-mono text-slate-500">Audio Played: 1 / 1</span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                          <Volume2 className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div className="w-full h-full bg-blue-600 rounded-full" />
                          </div>
                          <div className="flex justify-between text-[11px] text-slate-500 font-mono mt-1">
                            <span>British Academic Speaker · 00:05</span>
                            <span>Completed</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Candidate Typed Response
                        </div>
                        <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 font-mono text-xs text-slate-900 leading-relaxed">
                          Undergraduate students must submit their dissertation proposals before Friday.
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                          <span className="text-emerald-700 font-semibold">
                            ✓ 9 / 9 exact word &amp; spelling match · Capitalized &amp; period verified
                          </span>
                          <span className="font-mono font-bold text-slate-900">90 / 90 GSE</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 3: GSE Score Report View */}
                  {workbenchTab === 'scorecard' && (
                    <div className="p-5 sm:p-6 space-y-5">
                      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
                        <div>
                          <div className="text-[11px] font-mono uppercase text-slate-400">Mock Paper #14 Diagnostic</div>
                          <div className="text-sm font-bold text-slate-900 mt-0.5">Communicative Skills Profile</div>
                        </div>
                        <div className="text-right">
                          <span className="text-2xl font-black font-mono text-slate-950">84</span>
                          <span className="text-[11px] text-emerald-700 font-semibold block">79+ Target Cleared</span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {[
                          { skill: 'Speaking', val: 86, color: 'bg-blue-600' },
                          { skill: 'Writing', val: 81, color: 'bg-slate-800' },
                          { skill: 'Reading', val: 83, color: 'bg-emerald-600' },
                          { skill: 'Listening', val: 85, color: 'bg-indigo-600' },
                        ].map((row) => (
                          <div key={row.skill} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-semibold text-slate-700">{row.skill}</span>
                              <span className="font-mono font-bold text-slate-900">{row.val} / 90</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden relative">
                              <div
                                className={clsx('h-full rounded-full', row.color)}
                                style={{ width: `${(row.val / 90) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Workbench Footer */}
                  <div className="px-5 py-3 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Try all 20 question types directly in your browser</span>
                    <Link href="/dashboard" className="font-bold text-blue-700 hover:text-blue-800 flex items-center gap-1 shrink-0">
                      <span>Open Simulator</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            ARCHITECTURAL LEDGER STRIP (NO FLOATING CARDS)
        ===================================================================== */}
        <section className="bg-slate-50 border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-slate-200/80">
              {[
                { metric: '1,050+', label: 'Practice items across all 20 tasks' },
                { metric: '30 Papers', label: 'Full 2-hour timed mock exams' },
                { metric: '10 – 90', label: 'Cross-module GSE trait grading' },
                { metric: 'Rs. 299', label: 'Starting 7-day exam revision pass' },
              ].map((item, idx) => (
                <div key={idx} className="py-6 sm:py-7 px-4 sm:px-6 first:pl-0 last:pr-0">
                  <div className="text-xl sm:text-2xl font-black text-slate-950 font-satoshi tracking-tight">
                    {item.metric}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            ASYMMETRIC BENTO: HOW PEARSON ACTUALLY GRADES YOU
        ===================================================================== */}
        <section id="scoring" className="py-16 sm:py-24 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <div className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-700 mb-2">
                Why Candidates Miss 79+
              </div>
              <h2 className="text-2xl sm:text-4xl font-black text-slate-950 tracking-[-0.02em] font-satoshi">
                Built around how Pearson’s integrated scoring actually works.
              </h2>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                Most students study Reading and Writing in isolation — without realizing over 35% of their Reading and Writing marks come from Speaking and Listening tasks.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Bento Card 1 (7 cols): Cross-Module Scoring Map */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 bg-[#fafbfc] p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="text-xs font-mono font-semibold text-slate-500">01 / INTEGRATED WEIGHTING</span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded">
                      High-Yield Focus
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-950">
                    Every practice submission shows its exact cross-skill impact
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    Instead of a single vague percentage, our grader breaks down how a task affects two modules simultaneously — so if your Writing is stuck at 72, we pinpoint whether Essay form or Write From Dictation spelling is the bottleneck.
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-6 border-t border-slate-200/80 text-xs">
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/90">
                    <div className="font-mono font-bold text-slate-900">Read Aloud (RA)</div>
                    <div className="text-slate-500 mt-1">Feeds <strong className="text-slate-800">Speaking</strong> + ~25% of <strong className="text-slate-800">Reading</strong></div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/90">
                    <div className="font-mono font-bold text-slate-900">Repeat Sentence (RS)</div>
                    <div className="text-slate-500 mt-1">Feeds <strong className="text-slate-800">Speaking</strong> + ~30% of <strong className="text-slate-800">Listening</strong></div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/90">
                    <div className="font-mono font-bold text-slate-900">FIB: Reading &amp; Writing</div>
                    <div className="text-slate-500 mt-1">Feeds <strong className="text-slate-800">Reading</strong> + ~22% of <strong className="text-slate-800">Writing</strong></div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200/90">
                    <div className="font-mono font-bold text-slate-900">Write From Dictation (WFD)</div>
                    <div className="text-slate-500 mt-1">Feeds <strong className="text-slate-800">Listening</strong> + ~28% of <strong className="text-slate-800">Writing</strong></div>
                  </div>
                </div>
              </div>

              {/* Bento Card 2 (5 cols): Microphone Rules */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-[#0b1120] text-white p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-slate-400">02 / ACOUSTIC ENGINE</span>
                  <h3 className="text-lg sm:text-xl font-bold mt-3">
                    Train for the 3-second microphone cutoff before exam day
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                    In a Pearson test center, hesitating for more than 3 seconds locks your microphone permanently for that item. Our recorder enforces prep timers, live input gain meters, and continuous cadence tracking.
                  </p>
                </div>

                <div className="mt-6 p-4 rounded-xl bg-white/[0.06] border border-white/10 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 font-mono">Headset &amp; Mic Calibration</span>
                    <span className="text-emerald-400 font-mono font-semibold">Included</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 font-mono">False-Start &amp; Filler Detection</span>
                    <span className="text-emerald-400 font-mono font-semibold">Real-time</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 font-mono">Editable Speech Transcript</span>
                    <span className="text-emerald-400 font-mono font-semibold">Instant</span>
                  </div>
                </div>
              </div>

              {/* Bento Card 3 (5 cols): Strict Writing Form Checks */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800 mb-4">
                    <FileCheck2 className="w-4 h-4" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-950">
                    Zero-tolerance Form &amp; Word-Count validators
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    Writing 76 words or two sentences in Summarize Written Text scores zero for Form. Our editor checks single-sentence connectors, 50–70w SST limits, and 200–300w Essay bounds automatically.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono text-slate-500">
                  <span>SWT: 5–75w (1 sentence)</span>
                  <span>Essay: 200–300w</span>
                </div>
              </div>

              {/* Bento Card 4 (7 cols): Full 30 Mock Papers */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-2 max-w-md">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200/80 flex items-center justify-center text-blue-700 mb-3">
                    <SlidersHorizontal className="w-4 h-4" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-950">
                    30 full-length 2-hour mock exams with hardware readiness checks
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Complete Part 1, Part 2, and Part 3 back-to-back with mandatory headphone/mic verification and an item-by-item diagnostic scorecard at the end.
                  </p>
                </div>
                <Link
                  href="/dashboard/mock-test"
                  className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-blue-700 text-white font-bold text-xs whitespace-nowrap flex items-center justify-center gap-2 transition-colors shrink-0"
                >
                  <span>Browse Mock Papers</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            TABULAR 20-TASK PTE SYLLABUS EXPLORER
        ===================================================================== */}
        <section id="syllabus" className="py-16 sm:py-24 bg-[#fafbfc] border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Column: Exam Part Selector */}
              <div className="lg:col-span-4 space-y-5">
                <div>
                  <div className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-700 mb-2">
                    Complete 20-Task Bank
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-[-0.02em] font-satoshi">
                    Every task in the 2-hour Pearson test.
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    Select an exam section to inspect its official tasks, cross-module score contributions, and practice bank size.
                  </p>
                </div>

                <div className="space-y-2">
                  {(Object.keys(SYLLABUS_PARTS) as ExamPart[]).map((key) => {
                    const part = SYLLABUS_PARTS[key];
                    const active = activePart === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActivePart(key)}
                        className={clsx(
                          'w-full text-left p-4 rounded-xl border transition-all cursor-pointer',
                          active
                            ? 'bg-white border-slate-900 shadow-xs'
                            : 'bg-white/60 border-slate-200/90 hover:bg-white'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold text-slate-950">{part.title}</span>
                          <span className="text-[11px] font-mono font-semibold text-slate-500">{part.duration}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{part.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Structured Syllabus Table */}
              <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs">
                <div className="px-5 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
                  <div>
                    <span className="text-xs font-bold text-slate-900">{currentPart.title}</span>
                    <span className="text-xs text-slate-400 ml-2 font-mono">({currentPart.tasks.length} task types)</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">Section Duration: {currentPart.duration}</span>
                </div>

                <div className="divide-y divide-slate-100">
                  {currentPart.tasks.map((task) => (
                    <Link
                      key={task.code}
                      href={task.href}
                      className="px-4 sm:px-5 py-3.5 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-16 text-center py-1 rounded bg-slate-100 border border-slate-200/80 font-mono text-[11px] font-bold text-slate-700 shrink-0">
                          {task.code}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                            {task.name}
                          </div>
                          <div className="text-[11px] text-slate-500">Credits: {task.credits}</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pl-[76px] sm:pl-0 shrink-0">
                        {task.weight === 'High' && (
                          <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/80">
                            High Priority
                          </span>
                        )}
                        <span className="text-xs font-mono text-slate-500">{task.items}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-700 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            DOCUMENT-STYLE CANDIDATE SCORE SLIPS
        ===================================================================== */}
        <section id="results" className="py-16 sm:py-24 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div className="max-w-xl">
                <div className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-700 mb-2">
                  Candidate Outcomes
                </div>
                <h2 className="text-2xl sm:text-4xl font-black text-slate-950 tracking-[-0.02em] font-satoshi">
                  Used by students targeting Australia, UK &amp; Canada.
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm">
                Before-and-after GSE score progression from Nepali candidates who practiced on MasterPTE before sitting Pearson PTE Academic.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {STUDENT_REPORTS.map((r) => (
                <div
                  key={r.name}
                  className="rounded-2xl border border-slate-200/90 bg-[#fafbfc] p-6 flex flex-col justify-between"
                >
                  <div>
                    {/* Candidate Header */}
                    <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200/80">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                          {r.initials}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-950 truncate">{r.name}</h3>
                          <p className="text-[11px] text-slate-500 truncate">{r.location}</p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[10px] font-mono uppercase text-slate-400">Overall GSE</div>
                        <div className="text-sm font-mono font-bold text-slate-950">
                          <span className="text-slate-400 line-through mr-1.5">{r.before}</span>
                          <span className="text-emerald-700 text-base font-black">{r.after}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] font-medium text-slate-500 mt-3 mb-3">
                      Pathway: <span className="text-slate-800 font-semibold">{r.pathway}</span>
                    </div>

                    {/* 4 Skill Subscores */}
                    <div className="grid grid-cols-4 gap-2 text-center mb-4">
                      {[
                        { k: 'Spk', v: r.scores.s },
                        { k: 'Wri', v: r.scores.w },
                        { k: 'Rea', v: r.scores.r },
                        { k: 'Lis', v: r.scores.l },
                      ].map((s) => (
                        <div key={s.k} className="bg-white py-2 px-1 rounded-lg border border-slate-200/80">
                          <span className="text-[10px] text-slate-400 block font-mono uppercase">{s.k}</span>
                          <span className="text-xs font-mono font-bold text-slate-900">{s.v}</span>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">&ldquo;{r.note}&rdquo;</p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-200/70 flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span>+{r.after - r.before} GSE improvement</span>
                    <span className="text-emerald-700 font-semibold">Verified Report</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            TRANSPARENT NEPAL PRICING (NPR)
        ===================================================================== */}
        <section id="pricing" className="py-16 sm:py-24 bg-[#fafbfc] border-b border-slate-200/80">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <div className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-700 mb-2">
                Straightforward NPR Pricing
              </div>
              <h2 className="text-2xl sm:text-4xl font-black text-slate-950 tracking-[-0.02em] font-satoshi">
                Pay only for the exact weeks before your exam.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                No recurring international card subscriptions. Activate any pass below via eSewa, Khalti, Fonepay QR, or your consultancy’s branch code.
              </p>
            </div>

            {/* 6 Duration Selector Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-6">
              {PRICING_PLANS.map((plan, idx) => {
                const isSelected = selectedPlanIdx === idx;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlanIdx(idx)}
                    className={clsx(
                      'relative p-3.5 rounded-xl text-left transition-all cursor-pointer border',
                      isSelected
                        ? 'bg-[#0b1120] text-white border-[#0b1120] shadow-sm'
                        : 'bg-white text-slate-900 border-slate-200/90 hover:border-slate-400'
                    )}
                  >
                    {plan.popular && (
                      <span
                        className={clsx(
                          'inline-block text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded mb-1.5',
                          isSelected ? 'bg-blue-500/25 text-blue-200' : 'bg-blue-50 text-blue-700'
                        )}
                      >
                        Most Chosen
                      </span>
                    )}
                    <div className={clsx('text-xs font-semibold', isSelected ? 'text-slate-300' : 'text-slate-500')}>
                      {plan.duration}
                    </div>
                    <div className="text-base sm:text-lg font-black mt-0.5 font-satoshi">{plan.price}</div>
                    <div className={clsx('text-[10px] font-mono mt-0.5', isSelected ? 'text-slate-400' : 'text-slate-400')}>
                      {plan.perDay}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Plan Detail Card */}
            <div className="bg-white rounded-2xl p-6 sm:p-9 border border-slate-200/90 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-6 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px] font-bold uppercase">
                      {activePlan.duration} Pass
                    </span>
                    {activePlan.popular && (
                      <span className="px-2.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/80 text-[11px] font-semibold">
                        Recommended for 79+ Prep
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-950 mt-2.5 font-satoshi">
                    {activePlan.label}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">{activePlan.summary}</p>
                </div>

                <div className="md:text-right shrink-0">
                  <div className="text-3xl sm:text-4xl font-black text-slate-950 font-satoshi">{activePlan.price}</div>
                  <div className="text-xs font-mono text-slate-500 mt-0.5">{activePlan.perDay} · One-time payment</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-6">
                {activePlan.features.map((feat, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-700">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-5 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500">
                  <span>Accepted in Nepal:</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">eSewa</span>
                  <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200 font-semibold">Khalti</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold">Fonepay QR</span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <Link
                    href={`/signup?plan=${activePlan.id}`}
                    className="px-6 py-3 rounded-xl bg-[#0b1120] hover:bg-blue-700 text-white font-bold text-xs text-center flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Create Account ({activePlan.duration})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <a
                    href={`https://wa.me/9779763876490?text=${encodeURIComponent(
                      `Hello MasterPTE Support, I would like to activate the ${activePlan.duration} (${activePlan.price}) pass.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs text-center flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Activate via WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            CONSULTANCY & COACHING INSTITUTE PORTAL SECTION
        ===================================================================== */}
        <section id="consultancies" className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-[#0b1120] text-white p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-mono text-blue-300">
                  <Building2 className="w-4 h-4" />
                  <span>FOR PTE CONSULTANCIES &amp; TEST CENTERS IN NEPAL</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-[-0.02em] font-satoshi">
                  Run your institute’s PTE lab from one Branch Admin portal.
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                  Issue a custom branch code (such as <code className="font-mono text-white bg-white/10 px-1.5 py-0.5 rounded">KTM01</code> or <code className="font-mono text-white bg-white/10 px-1.5 py-0.5 rounded">KIEC13</code>) to your enrolled students, manage seat quotas, approve accounts in one click, and inspect every student’s mock test breakdown before you book their Pearson seat.
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
                <a
                  href="https://wa.me/9779763876490?text=Hello%20MasterPTE%20Team,%20we%20run%20a%20PTE%20consultancy%20and%20would%20like%20to%20set%20up%20a%20Branch%20Admin%20portal."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto lg:w-64 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>Request Branch Portal</span>
                </a>
                <Link
                  href="/admin-login"
                  className="w-full sm:w-auto lg:w-64 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Existing Staff &amp; Branch Login</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            TWO-COLUMN EDITORIAL FAQ
        ===================================================================== */}
        <section id="faq" className="py-16 sm:py-24 bg-[#fafbfc]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-4 space-y-3">
                <div className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500">
                  Common Questions
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-[-0.02em] font-satoshi">
                  Answers before you start practicing.
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Need help choosing a plan or linking your consultancy code? Message our Nepal support desk directly on WhatsApp between 7:00 AM and 9:00 PM NPT.
                </p>
                <div className="pt-2">
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-800"
                  >
                    <span>Contact support or partnership desk</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-200/80">
                {FAQS.map((faq, i) => (
                  <div key={i} className="p-5 sm:p-6">
                    <button
                      type="button"
                      className="w-full flex items-start justify-between gap-4 text-left cursor-pointer"
                      onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                    >
                      <span className="font-bold text-slate-900 text-xs sm:text-sm leading-snug">{faq.q}</span>
                      <span className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                        {activeFaq === i ? (
                          <Minus className="w-3.5 h-3.5 text-slate-700" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-slate-600" />
                        )}
                      </span>
                    </button>
                    {activeFaq === i && (
                      <p className="pt-3 mt-3 border-t border-slate-100 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        {faq.a}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
