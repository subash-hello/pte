'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  KeyRound,
  Sparkles,
  AlertTriangle,
  X,
  MessageCircle,
  CheckCircle2,
} from 'lucide-react';
import { setSession } from '@/lib/session';

export default function LoginPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [securityAlert, setSecurityAlert] = useState<string | null>(null);

  // Forgot Password Modal States (Inbox-only via Supabase Auth)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');
  const [resetErrorMsg, setResetErrorMsg] = useState('');

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('multiple_devices') === 'true') {
        setSecurityAlert(
          'Security Notice: You were signed out because your account was opened on another device. Only one active session is allowed at a time.'
        );
      }
      if (params.get('expired') === 'true') {
        setError('Your access validity has expired. Contact your consultancy or admin on WhatsApp to renew.');
      }
      const prefillEmail = params.get('email');
      if (prefillEmail) setEmail(prefillEmail);
    }
  }, []);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    setError('');
    setIsLoading(true);

    const emailToSend = email.trim().toLowerCase();
    const passToSend = password;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToSend, password: passToSend }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.status === 'declined') {
          if (data.token && data.user) {
            setSession(data.token, data.user);
          }
          router.push('/approval-wait');
          return;
        }
        throw new Error(data.message || 'Invalid credentials. Please verify your email and password.');
      }

      setSession(data.token, data.user);

      if (data.user.role === 'super_admin' || data.user.role === 'branch_admin') {
        window.location.href = '/admin';
      } else if (data.user.status !== 'approved') {
        window.location.href = '/approval-wait';
      } else {
        window.location.href = '/dashboard';
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
      setIsLoading(false);
    }
  };

  const handleRequestResetLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail || !resetEmail.includes('@')) {
      setResetErrorMsg('Please enter a valid email address.');
      return;
    }
    setResetLoading(true);
    setResetErrorMsg('');
    setResetSuccessMsg('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim().toLowerCase() }),
      });
      const data = await res.json();
      setResetSuccessMsg(
        data.message ||
          'If an account exists for that email address, a password reset link has been sent to your inbox.'
      );
    } catch {
      setResetSuccessMsg(
        'If an account exists for that email address, a password reset link has been sent to your inbox.'
      );
    } finally {
      setResetLoading(false);
    }
  };

  if (!mounted) return null;

  return (
    <div className="min-h-dvh bg-[#eef1f8] relative overflow-x-hidden flex flex-col justify-center py-10 pb-24 sm:py-14 px-4 sm:px-6 font-sans selection:bg-indigo-600 selection:text-white">
      {/* Soft radial atmosphere matching masterieltsai.com/login */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,#e4e8f7_0%,#f5f7fc_55%,#ffffff_100%)]" />
      <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] sm:w-[680px] h-[420px] sm:h-[680px] bg-indigo-500/[0.07] rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mx-auto w-full max-w-[440px] relative z-10"
      >
        {/* Left-Aligned Brand Header matching masterieltsai.com */}
        <div className="mb-7">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-black text-slate-900 tracking-tight">
              PTE <span className="text-indigo-600">AI</span>
            </span>
          </Link>
        </div>

        {/* Portal Label + Staff & Admin Sign In Pill */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5b5bf6]">
            STUDENT PORTAL
          </span>
          <Link
            href="/admin-login"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 hover:border-indigo-300 text-xs font-bold text-slate-700 hover:text-indigo-600 shadow-2xs transition-all"
          >
            <span className="text-[11px]">🔒</span>
            <span>Staff &amp; Admin Sign In</span>
          </Link>
        </div>

        {/* Left-Aligned Welcome Heading matching masterieltsai.com */}
        <div className="mb-6">
          <h1 className="text-[28px] sm:text-[32px] font-black text-slate-900 tracking-tight leading-tight">
            Welcome Back
          </h1>
          <p className="mt-2 text-[13.5px] text-slate-500 font-medium leading-relaxed">
            Sign in to practice Speaking, Writing, Reading, Listening, and take full PTE Mock Tests analyzed by AI.
          </p>
        </div>

        {/* Multiple Devices Security Banner */}
        {securityAlert && (
          <div className="mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold leading-relaxed flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{securityAlert}</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold leading-relaxed flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-3.5">
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="Student email address"
              className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200/90 rounded-xl text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-indigo-500/10 transition-all shadow-2xs"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="Password"
              className="w-full pl-11 pr-11 py-3.5 bg-white border border-slate-200/90 rounded-xl text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-indigo-500/10 transition-all shadow-2xs"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#6366f1] rounded border-slate-300 cursor-pointer"
              />
              <span className="text-[13px] text-slate-600 font-medium">Remember me</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setResetEmail(email);
                setResetErrorMsg('');
                setResetSuccessMsg('');
                setShowResetModal(true);
              }}
              className="text-[13px] font-semibold text-[#6366f1] hover:text-indigo-700 transition-colors cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 px-5 bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] hover:from-[#4f58e8] hover:to-[#6d4ef0] text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.99] mt-1"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <span>Sign In to Study</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Bottom Signup Prompt */}
        <p className="mt-6 text-center text-[13px] font-medium text-slate-500">
          Don&apos;t have a student account?{' '}
          <Link href="/signup" className="text-[#6366f1] font-bold hover:underline">
            Sign up
          </Link>
        </p>
      </motion.div>

      {/* Neo-brutalist Chat with Admin WhatsApp Pill matching masterieltsai.com */}
      <a
        href="https://wa.me/9779763876490"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-[#10b981] hover:bg-[#059669] text-slate-950 font-extrabold text-xs border-2 border-slate-900 shadow-[0_3px_0_#0f172a] flex items-center gap-2 transition-all hover:-translate-y-0.5"
      >
        <MessageCircle className="w-4 h-4 fill-slate-950" />
        <span>Chat with Admin</span>
      </a>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showResetModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-2xl relative"
            >
              <button
                onClick={() => setShowResetModal(false)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Reset Password</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    We will email a secure password reset link to your inbox.
                  </p>
                </div>
              </div>

              {resetErrorMsg && (
                <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {resetErrorMsg}
                </div>
              )}

              {resetSuccessMsg ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold leading-relaxed flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    <span>{resetSuccessMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowResetModal(false);
                      setResetSuccessMsg('');
                    }}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRequestResetLink} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5">
                      Registered Email Address
                    </label>
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                      placeholder="Enter your email address"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-indigo-600 focus:bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-full py-3.5 bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] hover:from-[#4f58e8] hover:to-[#6d4ef0] text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-60"
                  >
                    {resetLoading ? 'Sending Reset Link...' : 'Send Reset Link to Email'}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
