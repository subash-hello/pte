'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  CreditCard,
  Shield,
  Sliders,
  LogOut,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Lock,
  Sparkles,
  Sun,
  Moon,
  Volume2,
  Loader2,
  MessageCircle,
} from 'lucide-react';
import clsx from 'clsx';
import { authFetch, getUser, getToken, setSession, clearSession } from '@/lib/session';
import { useTheme } from '@/context/ThemeContext';

export default function StudentSettingsPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'preferences' | 'subscription'>('profile');
  const [user, setUser] = useState<any>(null);

  // Profile fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [branchCodeInput, setBranchCodeInput] = useState('');

  // Preferences fields
  const [pteGoal, setPteGoal] = useState<number>(79);
  const [examDate, setExamDate] = useState('');
  const [voiceAccent, setVoiceAccent] = useState('en-GB');
  const [feedbackDetail, setFeedbackDetail] = useState('deep');

  // Security fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Status
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const hydrateUser = (u: any) => {
    setUser(u);
    setName(u.name || '');
    setPhone(u.phone || '');
    setPteGoal(Number(u.pteGoal) || 79);
    setExamDate(u.examDate || '');
    setVoiceAccent(u.preferences?.voiceAccent || 'en-GB');
    setFeedbackDetail(u.preferences?.feedbackDetail || 'deep');
  };

  useEffect(() => {
    const local = getUser();
    if (local) hydrateUser(local);

    authFetch('/api/user/profile')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.user) {
          hydrateUser(d.user);
          const token = getToken();
          if (token) setSession(token, d.user);
        }
      })
      .catch(() => {});
  }, []);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await authFetch('/api/user/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          branchCode: branchCodeInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showStatus('error', data.message || 'Could not update profile.');
        return;
      }
      if (data.user) {
        hydrateUser(data.user);
        const token = getToken();
        if (token) setSession(token, data.user);
      }
      setBranchCodeInput('');
      showStatus('success', 'Profile saved to Supabase!');
    } catch (err: any) {
      showStatus('error', err.message || 'Network error while saving profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await authFetch('/api/user/profile', {
        method: 'PUT',
        body: JSON.stringify({
          pteGoal: Number(pteGoal),
          targetScore: `${pteGoal}+ (GSE ${pteGoal})`,
          examDate,
          preferences: { voiceAccent, feedbackDetail },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showStatus('error', data.message || 'Failed to save preferences.');
        return;
      }
      if (data.user) {
        hydrateUser(data.user);
        const token = getToken();
        if (token) setSession(token, data.user);
      }
      showStatus('success', 'Study & AI voice preferences updated!');
    } catch (err: any) {
      showStatus('error', err.message || 'Network error.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showStatus('error', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showStatus('error', 'New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await authFetch('/api/user/profile', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showStatus('error', data.message || 'Password update failed.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showStatus('success', 'Password updated in Supabase Auth!');
    } catch (err: any) {
      showStatus('error', err.message || 'Network error.');
    } finally {
      setSaving(false);
    }
  };

  const testVoicePlayback = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      'Welcome to Master PTE AI. Your audio voice engine is calibrated and ready for listening practice.'
    );
    utter.lang = voiceAccent;
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Account Settings</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
            Manage your student profile, consultancy link, password, exam target, and subscription plan.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-surface border border-slate-200 dark:border-border-glass text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors shadow-2xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
        </Link>
      </div>

      {/* Status Alert */}
      {statusMsg && (
        <div
          className={clsx(
            'p-4 rounded-2xl border text-xs font-bold flex items-center gap-2.5',
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          )}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Left Settings Nav */}
        <div className="md:col-span-1 flex md:flex-col gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {[
            { id: 'profile', icon: User, label: 'Profile & Branch' },
            { id: 'security', icon: Shield, label: 'Password & Security' },
            { id: 'preferences', icon: Sliders, label: 'Exam & Voice' },
            { id: 'subscription', icon: CreditCard, label: 'Plan & Validity' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as any);
                setStatusMsg(null);
              }}
              className={clsx(
                'flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap md:w-full transition-all cursor-pointer',
                activeTab === item.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-surface text-slate-600 dark:text-slate-300 hover:text-slate-900 border border-slate-200/80 dark:border-border-glass'
              )}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}

          <div className="hidden md:block pt-3 mt-3 border-t border-slate-200 dark:border-border-glass">
            <button
              onClick={() => {
                clearSession();
                router.push('/login');
              }}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>

        {/* Right Panel */}
        <div className="md:col-span-3 space-y-6">
          {/* TAB 1: PROFILE & BRANCH */}
          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white dark:bg-surface border border-slate-200 dark:border-border-glass rounded-[24px] p-6 sm:p-8 shadow-2xs space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-100 dark:border-border-glass">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-2xl font-black text-white shadow-md shrink-0">
                  {(name || user?.email || 'U').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-black text-slate-900 dark:text-white truncate">
                    {name || 'Student Account'}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium truncate">{user?.email}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black uppercase">
                      🏢 {user?.branch || 'Direct Enrollment'}
                    </span>
                    {user?.branchCode && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[10px] font-black">
                        CODE: {user.branchCode}
                      </span>
                    )}
                    <span
                      className={clsx(
                        'px-2 py-0.5 rounded-full text-[10px] font-black uppercase border',
                        user?.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      )}
                    >
                      {user?.status || 'pending'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    WhatsApp / Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+977 9800000000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address (Verified)
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full bg-slate-100 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-500 cursor-not-allowed"
                />
              </div>

              {/* Link Consultancy Branch Code if Student */}
              {user?.role === 'student' && (
                <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-900 dark:text-indigo-200">
                    <Building2 className="w-4 h-4 text-indigo-600" />
                    <span>Link Consultancy Branch Code (Optional)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                    Studying through a consultancy? Enter their branch code (e.g. KIEC13) to link your account to their branch portal.
                  </p>
                  <input
                    type="text"
                    placeholder="Enter branch code (e.g. KIEC13)"
                    value={branchCodeInput}
                    onChange={(e) => setBranchCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    className="w-full sm:max-w-xs bg-white dark:bg-surface border border-indigo-200 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white uppercase focus:outline-none focus:border-indigo-600"
                  />
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 dark:border-border-glass flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Profile Changes</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: SECURITY & PASSWORD */}
          {activeTab === 'security' && (
            <form
              onSubmit={handleChangePassword}
              className="bg-white dark:bg-surface border border-slate-200 dark:border-border-glass rounded-[24px] p-6 sm:p-8 shadow-2xs space-y-5"
            >
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-border-glass">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">Change Account Password</h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Updates your real Supabase Auth login credentials immediately.
                  </p>
                </div>
              </div>

              <div className="space-y-3.5 max-w-md">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    New Password (Min 6 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-border-glass flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: EXAM & VOICE PREFERENCES */}
          {activeTab === 'preferences' && (
            <form
              onSubmit={handleSavePreferences}
              className="bg-white dark:bg-surface border border-slate-200 dark:border-border-glass rounded-[24px] p-6 sm:p-8 shadow-2xs space-y-5"
            >
              <h2 className="text-base font-black text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-border-glass">
                PTE Exam Goals &amp; AI Audio Engine
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Target PTE GSE Score
                  </label>
                  <select
                    value={pteGoal}
                    onChange={(e) => setPteGoal(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value={50}>50+ GSE (IELTS 6.0 Equivalent)</option>
                    <option value={65}>65+ GSE (IELTS 7.0 Equivalent)</option>
                    <option value={79}>79+ GSE (IELTS 8.0 Proficient)</option>
                    <option value={90}>90 GSE (Superior C2)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Planned PTE Exam Date
                  </label>
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Preferred Listening / TTS Accent
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={voiceAccent}
                      onChange={(e) => setVoiceAccent(e.target.value)}
                      className="flex-1 bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="en-GB">British English (UK)</option>
                      <option value="en-US">American English (US)</option>
                      <option value="en-AU">Australian English (AU)</option>
                    </select>
                    <button
                      type="button"
                      onClick={testVoicePlayback}
                      className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" /> Test
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    AI Examiner Feedback Detail
                  </label>
                  <select
                    value={feedbackDetail}
                    onChange={(e) => setFeedbackDetail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="deep">Detailed Phoneme, Fluency &amp; Grammar Breakdown</option>
                    <option value="concise">Concise Score &amp; Key Fixes</option>
                  </select>
                </div>
              </div>

              {/* Theme Toggle Row */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">Interface Appearance</div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="px-4 py-2 rounded-xl bg-white dark:bg-surface border border-slate-200 dark:border-border-glass text-xs font-extrabold text-slate-800 dark:text-white flex items-center gap-2 cursor-pointer"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
                  <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'}</span>
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-border-glass flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Study Preferences</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: SUBSCRIPTION & VALIDITY */}
          {activeTab === 'subscription' && (
            <div className="bg-white dark:bg-surface border border-slate-200 dark:border-border-glass rounded-[24px] p-6 sm:p-8 shadow-2xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-border-glass">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600">Current Membership</span>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white capitalize mt-0.5 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-600" />
                    {user?.subscription || 'Free'} Plan
                  </h2>
                </div>
                <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
                  <div className="text-[10px] font-black uppercase text-emerald-700">Access Validity</div>
                  <div className="text-sm font-mono font-black text-emerald-800">
                    {user?.accessDurationDays || 30} Days Remaining
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass">
                  <div className="text-[10px] font-black uppercase text-slate-400">Account Authorization</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white capitalize mt-1">
                    {user?.status || 'Pending'}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-surface-hover border border-slate-200 dark:border-border-glass">
                  <div className="text-[10px] font-black uppercase text-slate-400">Consultancy / Portal</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">
                    {user?.branch || 'Direct Enrollment'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/pricing"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-xs"
                >
                  View Pro &amp; Premium Plans →
                </Link>
                <a
                  href={`https://wa.me/9779763876490?text=${encodeURIComponent(
                    `Hi Admin, I would like to upgrade or extend my Master PTE AI plan (${user?.email || ''}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" /> Renew / Upgrade on WhatsApp
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
