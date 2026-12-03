'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  HelpCircle,
  MessageSquare,
  Zap,
  ChevronDown,
  ChevronUp,
  MessageCircle,
} from 'lucide-react';

export default function StudentHelpPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const studentFaqs = [
    {
      q: 'How does the AI evaluate my Speaking responses?',
      a: 'Our AI engine analyzes your recorded audio for Oral Fluency (hesitations, pauses, rhythm) and Pronunciation (phoneme accuracy, stress, clarity) matching Pearson PTE Academic scoring guidelines.',
    },
    {
      q: 'How are my Writing Essays scored?',
      a: 'Essays and Summarize Written Text are evaluated instantly across Content, Form (word count limits), Grammar, Vocabulary, Spelling, and Structure.',
    },
    {
      q: 'Where can I practice full-length 2-hour PTE Mock Exams?',
      a: 'Go to the Mock Tests section on your sidebar menu. You can launch complete 2-hour official exam simulators with realistic countdown timers and detailed 10–90 scorecards.',
    },
    {
      q: 'How do I link my account to my consultancy branch?',
      a: 'Go to Settings → Profile & Branch and enter the Branch Code provided by your consultancy (e.g. KIEC13). Your account will automatically connect to your branch portal.',
    },
    {
      q: 'What is the recommended target GSE score?',
      a: 'Target scores depend on your visa or university requirements: 50+ (IELTS 6.0 equivalent), 65+ (IELTS 7.0 for skilled migration), or 79+ (IELTS 8.0 for maximum migration points).',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Student Help &amp; Practice Guide
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold mt-1">
            Everything you need to know about PTE Academic exam preparation, AI scoring, and portal features.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-surface border border-slate-200 dark:border-border-glass text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
      </div>

      {/* Quick Support Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border-glass rounded-2xl p-6 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">90-Band Templates</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-4 leading-relaxed">
            Access proven PTE Academic templates for Describe Image, Retell Lecture, Essay Writing, and Summarize Spoken Text.
          </p>
          <Link href="/dashboard?tab=templates" className="text-xs font-extrabold text-indigo-600 hover:underline">
            View Templates Hub →
          </Link>
        </div>

        <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border-glass rounded-2xl p-6 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-4">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">AI Exam Simulator</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-4 leading-relaxed">
            Simulate full 2-hour PTE Academic exams with official scoring rubrics and instant GSE score reports.
          </p>
          <Link href="/dashboard/mock-test" className="text-xs font-extrabold text-emerald-600 hover:underline">
            Take Mock Exam →
          </Link>
        </div>

        <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border-glass rounded-2xl p-6 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 mb-4">
            <MessageSquare className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">24/7 AI Tutor Assistance</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-4 leading-relaxed">
            Ask your AI Tutor questions about grammar rules, collocations, speaking pronunciation, or exam strategies.
          </p>
          <Link href="/dashboard/ai-tutor" className="text-xs font-extrabold text-purple-600 hover:underline">
            Chat with AI Tutor →
          </Link>
        </div>
      </div>

      {/* FAQs */}
      <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border-glass rounded-[24px] p-6 lg:p-8 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-600" /> Frequently Asked Questions
          </h2>
          <a
            href="https://wa.me/9779763876490"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold"
          >
            <MessageCircle className="w-4 h-4" /> WhatsApp Support
          </a>
        </div>

        <div className="space-y-3">
          {studentFaqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="border border-slate-200/80 dark:border-border-glass rounded-2xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-4 text-left flex items-center justify-between font-bold text-xs text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-surface-hover transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed bg-slate-50/50 dark:bg-surface-hover pt-2 border-t border-slate-100 dark:border-border-glass">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
