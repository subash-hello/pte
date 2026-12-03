'use client';

import React, { useState, useEffect } from 'react';
import {
  User,
  Shield,
  LogOut,
  Key,
  Database,
  CheckCircle,
  ArrowLeft,
  AlertTriangle,
  Lock,
  Loader2,
  Sliders,
} from 'lucide-react';
import clsx from 'clsx';
import Link from 'next/link';
import { authFetch, getUser, getToken, setSession, clearSession } from '@/lib/session';
import { useRouter } from 'next/navigation';

export default function AdminSettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'ai' | 'system'>('profile');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // Security password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // AI Scoring Config
  const [aiConfig, setAiConfig] = useState({
    model: 'gemini-2.5-flash',
    temperature: 0.4,
    scoringRubric: '',
  });

  // System stats
  const [systemStats, setSystemStats] = useState<any>(null);

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  useEffect(() => {
    const u = getUser();
    if (u) {
      setCurrentUser(u);
      setName(u.name || 'Super Admin');
      setEmail(u.email || 'admin@pte.ai');
      setPhone(u.phone || '');
    }

    authFetch('/api/admin/ai-config')
      .then((r) => r.json())
      .then((d) => {
        if (d.config) setAiConfig(d.config);
      })
      .catch(() => {});

    authFetch('/api/admin/stats')
      .then((r) => r.json())
      .then((d) => {
        if (d.stats) setSystemStats(d.stats);
      })
      .catch(() => {});
  }, []);

  const isBranchAdmin = currentUser?.role === 'branch_admin';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await authFetch('/api/user/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showStatus('error', data.message || 'Failed to update profile.');
        return;
      }
      if (data.user) {
        setCurrentUser(data.user);
        const token = getToken();
        if (token) setSession(token, data.user);
      }
      showStatus('success', 'Administrator profile saved to Supabase!');
    } catch (err: any) {
      showStatus('error', err.message || 'Network error.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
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
      showStatus('success', 'Administrator password updated in Supabase Auth!');
    } catch (err: any) {
      showStatus('error', err.message || 'Network error.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await authFetch('/api/admin/ai-config', {
        method: 'POST',
        body: JSON.stringify(aiConfig),
      });
      if (res.ok) {
        showStatus('success', 'AI Scoring Configuration saved to Supabase!');
      } else {
        showStatus('error', 'Failed to save AI configuration.');
      }
    } finally {
      setSaving(false);
    }
  };

  const navItems = isBranchAdmin
    ? [
        { id: 'profile', icon: User, label: 'Branch Admin Profile' },
        { id: 'security', icon: Shield, label: 'Password & Security' },
      ]
    : [
        { id: 'profile', icon: User, label: 'Admin Profile' },
        { id: 'security', icon: Shield, label: 'Password & Security' },
        { id: 'ai', icon: Key, label: 'AI Scoring Engine' },
        { id: 'system', icon: Database, label: 'Supabase Status' },
      ];

  return (
    <div className="space-y-6 max-w-5xl text-slate-900 pb-20">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight font-satoshi">
            {isBranchAdmin ? 'Branch Admin Settings' : 'Admin System Settings'}
          </h1>
          <p className="text-slate-500 text-xs font-semibold mt-1">
            {isBranchAdmin
              ? 'Update your branch administrator profile and login password.'
              : 'Manage administrator credentials, security, AI examiner configuration, and Supabase diagnostics.'}
          </p>
        </div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700 hover:bg-slate-50 transition-all shadow-2xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to {isBranchAdmin ? 'Branch Portal' : 'Command Center'}
        </Link>
      </div>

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
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5 sm:gap-6">
        {/* Left Settings Sidebar */}
        <div className="md:col-span-1 flex md:flex-col gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-thin">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id as any);
                setStatusMsg(null);
              }}
              className={clsx(
                'flex items-center gap-2.5 md:gap-3 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap md:w-full transition-all cursor-pointer',
                activeTab === item.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 border border-transparent hover:border-slate-200 bg-white md:bg-transparent'
              )}
            >
              <item.icon className="w-4 h-4 shrink-0" /> {item.label}
            </button>
          ))}
          <div className="hidden md:block pt-3 mt-3 border-t border-slate-200">
            <button
              onClick={() => {
                clearSession();
                router.push('/admin-login');
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>

        {/* Right Settings Content */}
        <div className="md:col-span-3 space-y-6">
          {/* PROFILE */}
          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-[#e8ecf4] rounded-[24px] p-5 sm:p-6 lg:p-8 shadow-xs space-y-6"
            >
              <h2 className="text-lg font-extrabold text-slate-900">Administrator Details</h2>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 pb-5 border-b border-slate-100">
                <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center text-xl font-black text-white shadow-md shrink-0">
                  {name ? name.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-slate-900">{name}</h3>
                  <p className="text-xs text-slate-500 font-semibold mt-0.5 break-all">
                    {email} • {isBranchAdmin ? `Branch Admin (${currentUser?.branch})` : 'Super Admin Role'}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 font-extrabold text-[10px] rounded-full border border-emerald-200">
                      {isBranchAdmin ? 'Consultancy Branch Access' : 'Full System Privileges'}
                    </span>
                    {currentUser?.branchCode && (
                      <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 font-mono font-extrabold text-[10px] rounded-full border border-indigo-200">
                        CODE: {currentUser.branchCode}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Admin Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Admin Email</label>
                  <input
                    type="email"
                    disabled
                    value={email}
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-500 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Admin WhatsApp / Phone</label>
                  <input
                    type="text"
                    placeholder="+977 9800000000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-extrabold text-xs hover:bg-indigo-700 shadow-xs disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Admin Settings</span>
                </button>
              </div>
            </form>
          )}

          {/* SECURITY & PASSWORD */}
          {activeTab === 'security' && (
            <form
              onSubmit={handleUpdatePassword}
              className="bg-white border border-[#e8ecf4] rounded-[24px] p-5 sm:p-6 lg:p-8 shadow-xs space-y-5"
            >
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Change Administrative Password</h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Your new password takes effect immediately on Supabase Auth.
                  </p>
                </div>
              </div>

              <div className="space-y-3.5 max-w-md">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">New Password (Min 6 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-extrabold text-xs hover:bg-indigo-700 shadow-xs disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          )}

          {/* AI SCORING ENGINE (Super Admin only) */}
          {activeTab === 'ai' && !isBranchAdmin && (
            <form
              onSubmit={handleSaveAiConfig}
              className="bg-white border border-[#e8ecf4] rounded-[24px] p-5 sm:p-6 lg:p-8 shadow-xs space-y-5"
            >
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">AI Examiner Scoring Configuration</h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Synced live to Supabase for all Speaking &amp; Writing evaluations.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Evaluation Model</label>
                <select
                  value={aiConfig.model}
                  onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended Fast Examiner)</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro (Deep Analytical Scoring)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between mb-1.5 text-xs font-bold">
                  <span className="text-slate-700">Scoring Temperature</span>
                  <span className="font-mono text-indigo-600">{aiConfig.temperature}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={aiConfig.temperature}
                  onChange={(e) => setAiConfig({ ...aiConfig, temperature: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Pearson GSE Scoring Rubric Prompt</label>
                <textarea
                  rows={5}
                  value={aiConfig.scoringRubric}
                  onChange={(e) => setAiConfig({ ...aiConfig, scoringRubric: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs font-medium text-slate-800"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-extrabold text-xs hover:bg-indigo-700 shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save AI Configuration'}
                </button>
              </div>
            </form>
          )}

          {/* SYSTEM STATUS (Super Admin only) */}
          {activeTab === 'system' && !isBranchAdmin && (
            <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-5 sm:p-6 lg:p-8 shadow-xs space-y-5">
              <h2 className="text-lg font-extrabold text-slate-900">Supabase Cloud Database Status</h2>
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-black text-emerald-950">Connected to Supabase Cloud</div>
                    <div className="text-[11px] font-semibold text-emerald-700 break-all">
                      Supabase Auth + Storage Bucket (`pte-database`)
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white text-emerald-700 text-[10px] font-black border border-emerald-200 shrink-0">
                  ACTIVE
                </span>
              </div>

              {systemStats && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-black uppercase text-slate-400">Total Users</div>
                    <div className="text-xl font-black text-slate-900 mt-1">{systemStats.totalUsers ?? 0}</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-black uppercase text-slate-400">Pending Queue</div>
                    <div className="text-xl font-black text-amber-600 mt-1">{systemStats.pendingUsers ?? 0}</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-black uppercase text-slate-400">Approved Users</div>
                    <div className="text-xl font-black text-emerald-600 mt-1">{systemStats.approvedUsers ?? 0}</div>
                  </div>
                </div>
              )}

              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                All users, consultancy branches, branch quotas, AI scoring rubrics, practice content, uploaded PDFs, exam results, and broadcast alerts are persisted in your live Supabase instance.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
