'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  Loader2,
  Check,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Target,
  Calendar,
  Hash,
  CheckCircle2,
  MessageCircle,
  Building2,
} from 'lucide-react';
import clsx from 'clsx';
import { setSession } from '@/lib/session';

function SignupContent() {
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showPassword, setShowPassword] = useState(false);

  // Step 1 fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fromConsultancy, setFromConsultancy] = useState<boolean | null>(null);
  const [branchCode, setBranchCode] = useState('');
  const [verifiedBranchName, setVerifiedBranchName] = useState<string | null>(null);
  const [verifyingCode, setVerifyingCode] = useState(false);

  // Step 2 fields
  const [pteGoal, setPteGoal] = useState<number>(79);
  const [examDate, setExamDate] = useState('');
  const [studyFocus, setStudyFocus] = useState('All 4 Modules (Speaking, Writing, Reading, Listening)');

  // Step 3 fields
  const [agreed, setAgreed] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    setMounted(true);
    const codeParam = searchParams.get('code') || searchParams.get('branch');
    if (codeParam) {
      const clean = codeParam.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (clean) {
        setFromConsultancy(true);
        setBranchCode(clean);
      }
    }
  }, [searchParams]);

  // Live branch code lookup when user enters a code
  useEffect(() => {
    if (!fromConsultancy || branchCode.trim().length < 3) {
      setVerifiedBranchName(null);
      return;
    }

    const timer = setTimeout(async () => {
      setVerifyingCode(true);
      try {
        const res = await fetch(`/api/branches/verify?code=${encodeURIComponent(branchCode.trim())}`);
        if (res.ok) {
          const data = await res.json();
          if (data.found && data.branch?.name) {
            setVerifiedBranchName(data.branch.name);
          } else {
            setVerifiedBranchName(null);
          }
        }
      } catch {
        setVerifiedBranchName(null);
      } finally {
        setVerifyingCode(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [branchCode, fromConsultancy]);

  const handleNextStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill in your full name, email address, and password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters in length.');
      return;
    }
    if (fromConsultancy && !branchCode.trim()) {
      setError('Please enter your consultancy Branch Code (e.g. KIEC13), or select "No".');
      return;
    }
    setStep(2);
  };

  const handleNextStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStep(3);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      setError('You must agree to the Terms of Service and Privacy Policy.');
      return;
    }

    setError('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const cleanCode = fromConsultancy ? branchCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || '',
          password,
          branchCode: cleanCode,
          branch: cleanCode ? verifiedBranchName || undefined : 'Direct Enrollment',
          examDate,
          pteGoal: Number(pteGoal),
          targetScore: `${pteGoal}+ (GSE ${pteGoal})`,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Registration failed. Please check your information.');
      }

      setSession(data.token, data.user);
      setSuccessMessage('Account created! Launching your PTE AI study portal...');
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 500);
    } catch (err: any) {
      setError(err.message || 'An error occurred during account creation.');
      setIsLoading(false);
    }
  };

  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', color: 'bg-slate-200' };
    let score = 0;
    if (pass.length >= 6) score += 1;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass) && /[0-9]/.test(pass)) score += 1;
    if (score === 1) return { score, label: 'Fair', color: 'bg-rose-500' };
    if (score === 2) return { score, label: 'Good', color: 'bg-amber-500' };
    if (score === 3) return { score, label: 'Strong', color: 'bg-emerald-500' };
    return { score: 0, label: '', color: 'bg-slate-200' };
  };

  const strength = getPasswordStrength(password);

  if (!mounted) return null;

  return (
    <div
      suppressHydrationWarning
      className="min-h-dvh bg-[#eef1f8] text-[#0f172a] flex flex-col justify-center items-center py-10 pb-24 sm:py-14 px-4 sm:px-6 font-sans selection:bg-indigo-600 selection:text-white relative overflow-x-hidden"
    >
      {/* Matching MasterIELTS soft radial background */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,#e4e8f7_0%,#f5f7fc_55%,#ffffff_100%)]" />
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] sm:w-[640px] h-[380px] sm:h-[640px] bg-indigo-500/[0.07] rounded-full blur-3xl" />

      <div className="w-full max-w-[440px] relative z-10">
        {/* Left-Aligned Brand Header matching masterieltsai.com */}
        <div className="mb-6">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-black text-slate-900 tracking-tight">
              PTE <span className="text-indigo-600">AI</span>
            </span>
          </Link>
        </div>

        {/* Clean 3-Step Circle Indicator matching masterieltsai.com/signup */}
        <div className="flex items-center gap-2 sm:gap-3 mb-7">
          {[
            { num: 1, label: 'Account' },
            { num: 2, label: 'PTE Info' },
            { num: 3, label: 'Ready!' },
          ].map((s, idx) => {
            const isActive = step === s.num;
            const isDone = step > s.num;
            return (
              <div key={s.num} className="flex items-center gap-2 sm:gap-3 flex-1 last:flex-none">
                <button
                  type="button"
                  onClick={() => {
                    if (isDone) setStep(s.num as 1 | 2 | 3);
                  }}
                  className={clsx(
                    'flex items-center gap-2 text-xs font-bold whitespace-nowrap transition-all',
                    isDone ? 'cursor-pointer' : 'cursor-default'
                  )}
                >
                  <span
                    className={clsx(
                      'w-7 h-7 rounded-full text-xs flex items-center justify-center font-extrabold shrink-0 transition-all',
                      isActive
                        ? 'bg-[#6366f1] text-white shadow-md shadow-indigo-500/30'
                        : isDone
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white text-slate-500 border border-slate-200/90 shadow-2xs'
                    )}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </span>
                  <span
                    className={clsx(
                      isActive ? 'text-slate-900 font-bold' : isDone ? 'text-emerald-700' : 'text-slate-500 font-medium'
                    )}
                  >
                    {s.label}
                  </span>
                </button>
                {idx < 2 && <div className="h-[1px] flex-1 bg-slate-200/90 min-w-[16px]" />}
              </div>
            );
          })}
        </div>

        {/* Left-Aligned Heading */}
        <div className="mb-6">
          <h1 className="text-[26px] sm:text-[28px] font-black text-slate-900 tracking-tight leading-tight">
            {step === 1 && 'Create your account'}
            {step === 2 && 'Your PTE target'}
            {step === 3 && 'Almost ready!'}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-slate-500 font-medium">
            {step === 1 && 'Start your PTE preparation journey'}
            {step === 2 && 'Personalize your AI study roadmap & score prediction'}
            {step === 3 && 'Review your details and launch your portal'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* STEP 1: ACCOUNT */}
        {step === 1 && (
          <form onSubmit={handleNextStep1} className="space-y-3.5">
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full bg-white border border-slate-200/90 rounded-xl pl-11 pr-4 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-indigo-500/10 shadow-2xs transition-all"
              />
            </div>

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full bg-white border border-slate-200/90 rounded-xl pl-11 pr-4 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-indigo-500/10 shadow-2xs transition-all"
              />
            </div>

            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number (e.g. +977 9800000000)"
                className="w-full bg-white border border-slate-200/90 rounded-xl pl-11 pr-4 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-indigo-500/10 shadow-2xs transition-all"
              />
            </div>

            <div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)"
                  className="w-full bg-white border border-slate-200/90 rounded-xl pl-11 pr-11 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-indigo-500/10 shadow-2xs transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-1.5 flex items-center gap-2 px-1">
                  <div className="flex-1 h-1 bg-slate-200 rounded-full overflow-hidden flex gap-1">
                    <div className={clsx('h-full flex-1 rounded-full', strength.score >= 1 ? strength.color : 'bg-slate-200')} />
                    <div className={clsx('h-full flex-1 rounded-full', strength.score >= 2 ? strength.color : 'bg-slate-200')} />
                    <div className={clsx('h-full flex-1 rounded-full', strength.score >= 3 ? strength.color : 'bg-slate-200')} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500">{strength.label}</span>
                </div>
              )}
            </div>

            {/* Side-by-side Yes / No Consultancy Selector matching masterieltsai.com */}
            <div className="pt-1 space-y-2.5">
              <label className="block text-[13px] font-semibold text-slate-600">
                Are you from a consultancy?
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFromConsultancy(true)}
                  className={clsx(
                    'py-3 rounded-xl text-sm font-bold transition-all cursor-pointer border',
                    fromConsultancy === true
                      ? 'bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] text-white border-transparent shadow-md shadow-indigo-500/20'
                      : 'bg-white text-slate-700 border-slate-200/90 hover:border-indigo-300 shadow-2xs'
                  )}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFromConsultancy(false);
                    setBranchCode('');
                    setVerifiedBranchName(null);
                  }}
                  className={clsx(
                    'py-3 rounded-xl text-sm font-bold transition-all cursor-pointer border',
                    fromConsultancy === false
                      ? 'bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] text-white border-transparent shadow-md shadow-indigo-500/20'
                      : 'bg-white text-slate-700 border-slate-200/90 hover:border-indigo-300 shadow-2xs'
                  )}
                >
                  No
                </button>
              </div>

              {fromConsultancy === true && (
                <div className="space-y-2 pt-1">
                  <div className="relative">
                    <Hash className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={branchCode}
                      onChange={(e) => setBranchCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                      placeholder="BRANCH CODE (LETTERS & NUMBERS ONLY)"
                      className="w-full bg-white border border-slate-200/90 rounded-xl pl-11 pr-4 py-3.5 text-sm font-mono font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-sans placeholder:font-medium placeholder:text-xs focus:outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-indigo-500/10 uppercase tracking-wider shadow-2xs"
                    />
                  </div>
                  {verifyingCode ? (
                    <p className="text-[11px] text-slate-400 font-medium">Checking consultancy code...</p>
                  ) : verifiedBranchName ? (
                    <p className="text-xs text-emerald-700 font-bold flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Matched Consultancy: {verifiedBranchName}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 font-medium">
                      Enter your consultancy branch code to get linked to their portal.
                    </p>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] hover:from-[#4f58e8] hover:to-[#6d4ef0] text-white font-bold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer mt-2"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* STEP 2: PTE INFO */}
        {step === 2 && (
          <form onSubmit={handleNextStep2} className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-indigo-600" /> Target PTE GSE Score
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { score: 50, label: '50+ GSE', desc: 'Band 6.0 Equivalent' },
                  { score: 65, label: '65+ GSE', desc: 'Band 7.0 Equivalent' },
                  { score: 79, label: '79+ GSE', desc: 'Band 8.0 Proficient' },
                  { score: 90, label: '90 GSE', desc: 'Band 9.0 Superior' },
                ].map((opt) => (
                  <button
                    key={opt.score}
                    type="button"
                    onClick={() => setPteGoal(opt.score)}
                    className={clsx(
                      'p-3.5 rounded-xl border text-left transition-all cursor-pointer',
                      pteGoal === opt.score
                        ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-500/15'
                        : 'bg-slate-50 border-slate-200 hover:bg-white'
                    )}
                  >
                    <div className="text-sm font-black text-slate-900">{opt.label}</div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-600" /> Planned Exam Date (Optional)
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                Primary Study Focus
              </label>
              <select
                value={studyFocus}
                onChange={(e) => setStudyFocus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:border-indigo-600"
              >
                <option>All 4 Modules (Speaking, Writing, Reading, Listening)</option>
                <option>Speaking &amp; Oral Fluency Focus</option>
                <option>Writing &amp; Essay Templates Focus</option>
                <option>Reading &amp; Fill in the Blanks Focus</option>
                <option>Listening &amp; Write From Dictation Focus</option>
              </select>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: READY! */}
        {step === 3 && (
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-slate-900">Your AI Study Profile is Ready!</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Confirm your details to enter your PTE AI dashboard
              </p>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2.5 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 font-semibold shrink-0">Candidate Name:</span>
                <span className="font-extrabold text-slate-900 truncate text-right">{name}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 font-semibold shrink-0">Email:</span>
                <span className="font-bold text-slate-800 truncate text-right">{email}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 font-semibold shrink-0">Target Score:</span>
                <span className="font-extrabold text-indigo-600 text-right">{pteGoal}+ GSE Score</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500 font-semibold shrink-0">Consultancy / Branch:</span>
                <span className="font-mono font-extrabold text-emerald-700 text-right">
                  {fromConsultancy && branchCode
                    ? verifiedBranchName
                      ? `${verifiedBranchName} (${branchCode})`
                      : `Code: ${branchCode}`
                    : 'Direct Student Portal'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                id="terms"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#6366f1] rounded cursor-pointer"
              />
              <label htmlFor="terms" className="text-xs text-slate-500 leading-relaxed cursor-pointer font-medium">
                I agree to the{' '}
                <Link href="/terms" className="text-[#6366f1] font-bold hover:underline">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/privacy" className="text-[#6366f1] font-bold hover:underline">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] text-white font-bold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Creating Account...
                  </>
                ) : (
                  <>
                    <span>Launch Practice Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Divider & Google Sign Up on Step 1 */}
        {step === 1 && (
          <>
            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200/90" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-[#f3f5fb] text-slate-400 font-medium">Or sign up with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                setError('');
                try {
                  const { supabaseClient } = await import('@/server/db/supabase');
                  const { error: oauthErr } = await supabaseClient.auth.signInWithOAuth({
                    provider: 'google',
                    options: { redirectTo: `${window.location.origin}/login` },
                  });
                  if (oauthErr) throw oauthErr;
                } catch (err: any) {
                  setError(
                    err.message ||
                      'Google Sign-Up requires OAuth configuration. Please complete the quick Email & Password registration above.'
                  );
                }
              }}
              className="w-full py-3.5 px-4 bg-[#384152] hover:bg-[#2c3444] text-white font-bold text-sm rounded-xl shadow-lg shadow-slate-900/15 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 21.4 7.4 24 12 24z"
                />
              </svg>
              <span>Sign up with Google</span>
            </button>
          </>
        )}

        <p className="mt-6 text-center text-[13px] font-medium text-slate-500">
          Already have an account?{' '}
          <Link href="/login" className="text-[#6366f1] font-bold hover:underline">
            Sign in
          </Link>
        </p>
      </div>

      {/* Neo-brutalist Chat with Admin WhatsApp Pill */}
      <a
        href="https://wa.me/9779763876490"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-[#10b981] hover:bg-[#059669] text-slate-950 font-extrabold text-xs border-2 border-slate-900 shadow-[0_3px_0_#0f172a] flex items-center gap-2 transition-all hover:-translate-y-0.5"
      >
        <MessageCircle className="w-4 h-4 fill-slate-950" />
        <span>Chat with Admin</span>
      </a>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#eef1f8]" />}>
      <SignupContent />
    </Suspense>
  );
}
