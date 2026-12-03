'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Shield,
  Lock,
  Eye,
  EyeOff,
  Server,
  ArrowRight,
  Loader2,
  AlertTriangle,
  GraduationCap,
  MessageCircle,
} from 'lucide-react';
import { setSession } from '@/lib/session';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const loginEmail = email.trim().toLowerCase();
    const loginPass = password;

    if (!loginEmail || !loginPass) {
      setError('Please enter both administrative email and security password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Administrative authentication failed.');
      }

      if (data.user.role !== 'super_admin' && data.user.role !== 'branch_admin') {
        throw new Error(
          'Access Denied: This account is a Student profile. Please sign in via the Student Portal Gate below.'
        );
      }

      setSession(data.token, data.user);
      window.location.href = '/admin';
    } catch (err: any) {
      setError(err.message || 'Access Denied. Please verify your administrative credentials.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#eef1f8] flex flex-col justify-center items-center p-4 pb-24 sm:p-6 font-sans selection:bg-rose-500 selection:text-white relative overflow-x-hidden">
      {/* Subtle porcelain & warm ambient background matching masterieltsai.com/admin-login */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,#e8ecf7_0%,#f6f8fc_55%,#ffffff_100%)]" />
      <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] sm:w-[560px] h-[380px] sm:h-[560px] bg-orange-500/[0.08] rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-[440px] bg-white border border-slate-200/80 rounded-[28px] p-6 sm:p-9 shadow-[0_20px_50px_rgba(15,23,42,0.08)] relative z-10 overflow-hidden"
      >
        {/* Warm corner glow inside card matching masterieltsai.com */}
        <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-orange-400/10 blur-2xl" />

        {/* Top Console Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-6 border-b border-slate-100 mb-6 relative">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff5a1f] to-[#e11d48] flex items-center justify-center text-white shadow-md shadow-orange-500/25">
              <Shield className="w-5 h-5" />
            </div>
            <span className="text-[15px] font-black tracking-[0.06em] text-slate-900">
              ADMIN <span className="text-[#ef4444]">CONSOLE</span>
            </span>
          </Link>

          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-md bg-rose-50 border border-rose-200/80 text-rose-500 uppercase tracking-wider flex items-center gap-1.5">
            <Server className="w-3 h-3 text-rose-400" /> SECURE MODE
          </span>
        </div>

        {/* Heading */}
        <div className="mb-6">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">System Access</h1>
          <p className="text-[13px] text-slate-500 font-medium mt-1.5 leading-relaxed">
            Super Admin &amp; Consultancy Branch Administrator command gate. Access is fully monitored.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold leading-relaxed flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="relative">
            <Server className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="Administrative email"
              className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all"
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
              placeholder="Security password"
              className="w-full pl-11 pr-11 py-3.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all"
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

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-5 bg-gradient-to-r from-[#ff3b3f] via-[#f95716] to-[#ea7105] hover:brightness-105 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.99] mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>AUTHORIZING SESSION...</span>
              </>
            ) : (
              <>
                <span>AUTHORIZE SESSION</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Centered Access Student Portal Gate Pill matching masterieltsai.com */}
        <div className="mt-7 pt-6 border-t border-slate-100 flex justify-center">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 shadow-2xs transition-all"
          >
            <GraduationCap className="w-4 h-4 text-slate-800" />
            <span>Access Student Portal Gate</span>
          </Link>
        </div>
      </motion.div>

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
