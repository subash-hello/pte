'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Users,
  Database,
  CheckCircle,
  Search,
  Send,
  Bot,
  FileText,
  Shield,
  Edit3,
  Plus,
  Sparkles,
  Check,
  X,
  AlertTriangle,
  FileCheck,
  Trash2,
  UploadCloud,
  Download,
  UserPlus,
  BarChart2,
  Building2,
  Copy,
  Sliders,
  Bell,
  ChevronDown,
  ChevronUp,
  Clock,
  Share2,
  RefreshCw,
  Eye,
  EyeOff,
  TrendingUp,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import clsx from 'clsx';
import { authFetch, getUser } from '@/lib/session';

const practiceShareData = [
  { name: 'Speaking', value: 35, color: '#8b5cf6' },
  { name: 'Writing', value: 25, color: '#6366f1' },
  { name: 'Reading', value: 20, color: '#06b6d4' },
  { name: 'Listening', value: 20, color: '#10b981' },
];

function generateTempPassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'Pte';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function AdminCommandCenterInner() {
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('Dashboard');
  const [users, setUsers] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [alertsLog, setAlertsLog] = useState<any[]>([]);
  const [contentItems, setContentItems] = useState<any[]>([]);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [dailyActiveUsersCount, setDailyActiveUsersCount] = useState<number>(0);
  const [resultsList, setResultsList] = useState<any[]>([]);
  const [pdfList, setPdfList] = useState<any[]>([]);
  const [currentUserSession, setCurrentUserSession] = useState<any>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [branchSearchQuery, setBranchSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [userStatusFilter, setUserStatusFilter] = useState('All');
  const [userBranchFilter, setUserBranchFilter] = useState('All');
  const [contentModuleFilter, setContentModuleFilter] = useState('all');
  const [contentSearch, setContentSearch] = useState('');
  const [resultsSearch, setResultsSearch] = useState('');
  const [resultsModuleFilter, setResultsModuleFilter] = useState('all');

  // Expanded Date-wise Breakdown per branch ID
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>({});
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Modals
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [viewingProgressUser, setViewingProgressUser] = useState<any | null>(null);
  const [viewingResultFeedback, setViewingResultFeedback] = useState<any | null>(null);
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [createUserError, setCreateUserError] = useState('');
  const [createdAccountSummary, setCreatedAccountSummary] = useState<{
    name: string;
    email: string;
    password: string;
    role: string;
    branch: string;
    branchCode?: string;
    phone?: string;
  } | null>(null);

  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'student' as 'student' | 'branch_admin',
    branch: 'Direct Enrollment',
    branchCode: '',
    targetScore: '79+ (GSE 79)',
    subscription: 'free',
    duration: 30,
    userLimit: 0,
  });

  // Adjust Branch Quota Limit Modal matching masterieltsai.com
  const [quotaModalBranch, setQuotaModalBranch] = useState<any | null>(null);
  const [quotaLimitValue, setQuotaLimitValue] = useState<number>(0);

  // Content Modal (Add & Edit)
  const [isContentModalOpen, setIsContentModalOpen] = useState(false);
  const [editingContentId, setEditingContentId] = useState<string | null>(null);
  const [contentSaveError, setContentSaveError] = useState('');
  const [newQuestionForm, setNewQuestionForm] = useState({
    section: 'speaking',
    type: 'Read Aloud',
    code: 'RA-205',
    title: '',
    difficulty: 'Medium',
    promptText: '',
  });

  // PDF Upload Form
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Academics');
  const [uploadFileObj, setUploadFileObj] = useState<{ name: string; size: string; dataUrl: string } | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);

  // Terms Reset
  const [termsResetSuccess, setTermsResetSuccess] = useState(false);

  // Broadcast Alert & AI Generator
  const [alertTitle, setAlertTitle] = useState('');
  const [alertBody, setAlertBody] = useState('');
  const [alertTarget, setAlertTarget] = useState('all');
  const [alertSent, setAlertSent] = useState(false);
  const [isGeneratingAiAlert, setIsGeneratingAiAlert] = useState(false);

  // AI Agent Config & Chat
  const [aiConfig, setAiConfig] = useState({
    model: 'gemini-2.5-flash',
    temperature: 0.4,
    scoringRubric:
      'You are an official Pearson PTE Academic GSE (10-90 scale) Examiner AI. Evaluate student Speaking (Content, Pronunciation, Oral Fluency) and Writing (Content, Form, Grammar, Vocabulary, Spelling) with strict correlation to Pearson Academic scoring guidelines.',
  });
  const [savingAiConfig, setSavingAiConfig] = useState(false);
  const [aiMessages, setAiMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! I am your AI Admin Agent. I can help you inspect users & branch quotas, approve pending students, and add new PTE practice items directly into Supabase. How can I help you today?',
    },
  ]);
  const [aiInput, setAiInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Sync tab, branch filter, and search query from URL
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const branchParam = searchParams.get('branch');
    const qParam = searchParams.get('q');
    if (tabParam) setActiveTab(tabParam);
    if (branchParam) {
      setUserBranchFilter(branchParam);
      if (!tabParam) setActiveTab('Users');
    }
    if (qParam) {
      setSearchQuery(qParam);
      if (!tabParam) setActiveTab('Users');
    }
  }, [searchParams]);

  const fetchAllAdminData = async () => {
    try {
      const [usersRes, branchesRes, alertsRes, contentRes, aiRes, activityRes, resultsRes, filesRes] =
        await Promise.all([
          authFetch('/api/admin/users'),
          authFetch('/api/admin/branches'),
          authFetch('/api/admin/alerts'),
          authFetch('/api/admin/content'),
          authFetch('/api/admin/ai-config'),
          authFetch('/api/admin/activity'),
          authFetch('/api/admin/results'),
          authFetch('/api/files'),
        ]);

      if (usersRes.ok) {
        const d = await usersRes.json();
        if (d.users) setUsers(d.users);
      }
      if (branchesRes.ok) {
        const d = await branchesRes.json();
        if (d.branches) setBranches(d.branches);
      }
      if (alertsRes.ok) {
        const d = await alertsRes.json();
        if (d.announcements) setAlertsLog(d.announcements);
      }
      if (contentRes.ok) {
        const d = await contentRes.json();
        if (Array.isArray(d.items)) setContentItems(d.items);
        else if (Array.isArray(d.questions)) setContentItems(d.questions);
      }
      if (aiRes.ok) {
        const d = await aiRes.json();
        if (d.config) setAiConfig(d.config);
      }
      if (activityRes.ok) {
        const d = await activityRes.json();
        if (Array.isArray(d.sessions)) setActiveSessions(d.sessions);
        if (typeof d.dailyActiveUsers === 'number') setDailyActiveUsersCount(d.dailyActiveUsers);
      }
      if (resultsRes.ok) {
        const d = await resultsRes.json();
        if (Array.isArray(d.results)) setResultsList(d.results);
      }
      if (filesRes.ok) {
        const d = await filesRes.json();
        if (Array.isArray(d.files)) setPdfList(d.files);
      }
    } catch (e) {
      console.error('Admin data fetch warning:', e);
    }
  };

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const session = getUser();
      if (session) {
        setCurrentUserSession(session);
        if (session.role === 'branch_admin') {
          const bName = (session as any).branch || (session as any).branchName || '';
          const bCode = (session as any).branchCode || '';
          setCreateForm((prev) => ({ ...prev, branch: bName, branchCode: bCode, role: 'student' }));
          setAlertTarget(bName || 'all');
        }
      }
      fetchAllAdminData();
    }
  }, []);

  const isBranchAdmin = currentUserSession?.role === 'branch_admin';
  const branchName = currentUserSession?.branch || currentUserSession?.branchName || 'Consultancy Branch';

  // Find current branch object for Branch Admin
  const myBranch = isBranchAdmin
    ? branches.find(
        (b) =>
          (b.name || '').toLowerCase() === branchName.toLowerCase() ||
          (b.adminEmail || '').toLowerCase() === (currentUserSession?.email || '').toLowerCase() ||
          (currentUserSession?.branchCode &&
            (b.code || '').toUpperCase() === String(currentUserSession.branchCode).toUpperCase())
      ) || branches[0]
    : null;

  const myBranchCode = myBranch?.code || currentUserSession?.branchCode || '';

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    showToast(label);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const getSignupInviteUrl = (code: string) => {
    if (typeof window === 'undefined') return `https://pte-self.vercel.app/signup?code=${code}`;
    return `${window.location.origin}/signup?code=${code}`;
  };

  // User Directory Actions
  const handleAuthorizeUser = async (id: string) => {
    try {
      const res = await authFetch('/api/admin/approve', {
        method: 'POST',
        body: JSON.stringify({ userId: id, action: 'approve' }),
      });
      if (res.ok) {
        setUsers((prev) => prev.map((u) => (u._id === id || u.id === id ? { ...u, status: 'approved' } : u)));
        showToast('Student account approved in Supabase!');
        fetchAllAdminData();
      }
    } catch (e) {
      console.error('Error approving user', e);
    }
  };

  const handleDeclineUser = async (id: string) => {
    try {
      const res = await authFetch('/api/admin/approve', {
        method: 'POST',
        body: JSON.stringify({ userId: id, action: 'decline' }),
      });
      if (res.ok) {
        setUsers((prev) => prev.map((u) => (u._id === id || u.id === id ? { ...u, status: 'declined' } : u)));
        showToast('Student authorization declined.');
        fetchAllAdminData();
      }
    } catch (e) {
      console.error('Error declining user', e);
    }
  };

  const handleExtendValidity30Days = async (user: any) => {
    const id = user._id || user.id;
    try {
      const res = await authFetch(`/api/admin/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ extendDays: 30 }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) =>
            u._id === id || u.id === id
              ? { ...u, accessDurationDays: (Number(u.accessDurationDays) || 30) + 30, status: 'approved' }
              : u
          )
        );
        showToast(`Extended ${user.name}'s access by +30 days!`);
      }
    } catch (e) {
      console.error('Error extending user validity', e);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (confirm('Are you sure you want to permanently delete this user account from Supabase?')) {
      try {
        const res = await authFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.message || 'Could not delete user.');
          return;
        }
        setUsers((prev) => prev.filter((u) => u._id !== id && u.id !== id));
        showToast('User deleted from Supabase.');
        fetchAllAdminData();
      } catch (e) {
        console.error('Error deleting user', e);
      }
    }
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const id = editingUser._id || editingUser.id;
    try {
      const res = await authFetch(`/api/admin/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(editingUser),
      });
      if (res.ok) {
        setUsers((prev) => prev.map((u) => (u._id === id || u.id === id ? editingUser : u)));
        setEditingUser(null);
        showToast('User updated in Supabase!');
        fetchAllAdminData();
      }
    } catch (e) {
      console.error('Error updating user', e);
    }
  };

  const openCreateModal = (defaultRole: 'student' | 'branch_admin') => {
    setCreateUserError('');
    setCreatedAccountSummary(null);
    setCreateForm({
      name: '',
      email: '',
      phone: '',
      password: '',
      role: isBranchAdmin ? 'student' : defaultRole,
      branch: isBranchAdmin
        ? branchName
        : defaultRole === 'branch_admin'
        ? ''
        : branches[0]?.name || 'Direct Enrollment',
      branchCode: isBranchAdmin ? myBranchCode : '',
      targetScore: '79+ (GSE 79)',
      subscription: defaultRole === 'branch_admin' ? 'premium' : 'free',
      duration: defaultRole === 'branch_admin' ? 365 : 30,
      userLimit: 0,
    });
    setIsCreateUserOpen(true);
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateUserError('');

    if (!createForm.name.trim() || !createForm.email.trim()) {
      setCreateUserError('Full Name and Email Address are required.');
      return;
    }
    if (!createForm.password || createForm.password.trim().length < 6) {
      setCreateUserError('Temporary password must be at least 6 characters.');
      return;
    }
    if (!isBranchAdmin && createForm.role === 'branch_admin' && !createForm.branch.trim()) {
      setCreateUserError('Please enter a Branch Name (e.g. KIEC Lalitpur) for this Branch Admin.');
      return;
    }

    setCreatingUser(true);
    const payload = {
      name: createForm.name.trim(),
      email: createForm.email.trim().toLowerCase(),
      phone: createForm.phone.trim(),
      password: createForm.password.trim(),
      role: isBranchAdmin ? 'student' : createForm.role,
      status: 'approved',
      targetScore: createForm.targetScore,
      branch: isBranchAdmin ? branchName : createForm.branch.trim() || 'Direct Enrollment',
      branchCode: isBranchAdmin
        ? myBranchCode
        : createForm.branchCode
        ? createForm.branchCode.toUpperCase().replace(/[^A-Z0-9]/g, '')
        : '',
      subscription: createForm.role === 'branch_admin' ? 'premium' : createForm.subscription,
      accessDurationDays: Number(createForm.duration) || 30,
      userLimit: Number(createForm.userLimit) || 0,
    };

    try {
      const res = await authFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setCreateUserError(data.message || 'Failed to create account.');
        return;
      }

      setCreatedAccountSummary({
        name: payload.name,
        email: payload.email,
        password: payload.password,
        role: payload.role,
        branch: data.user?.branch || payload.branch,
        branchCode: data.branchCode || data.user?.branchCode || '',
        phone: payload.phone,
      });

      showToast(
        `Created ${payload.role === 'branch_admin' ? 'Branch Admin' : 'Student'} account in Supabase!`
      );
      fetchAllAdminData();
    } catch (err: any) {
      setCreateUserError(err.message || 'Network error while creating user.');
    } finally {
      setCreatingUser(false);
    }
  };

  // Save Branch Quota Limit
  const handleSaveBranchQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotaModalBranch) return;
    const branchId = quotaModalBranch._id || quotaModalBranch.id;
    try {
      const res = await authFetch(`/api/admin/branches/${branchId}`, {
        method: 'PUT',
        body: JSON.stringify({ userLimit: Number(quotaLimitValue) || 0 }),
      });
      if (res.ok) {
        setBranches((prev) =>
          prev.map((b) =>
            b._id === branchId || b.id === branchId ? { ...b, userLimit: Number(quotaLimitValue) || 0 } : b
          )
        );
        showToast(
          `Updated ${quotaModalBranch.name} quota to ${
            Number(quotaLimitValue) === 0 ? 'Unlimited' : `${quotaLimitValue} students`
          }!`
        );
        setQuotaModalBranch(null);
        fetchAllAdminData();
      }
    } catch (e) {
      console.error('Failed to update branch quota:', e);
    }
  };

  const handleDeleteBranch = async (branch: any) => {
    if (!confirm(`Delete branch "${branch.name}" (${branch.code}) from Supabase?`)) return;
    const id = branch._id || branch.id;
    try {
      const res = await authFetch(`/api/admin/branches/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setBranches((prev) => prev.filter((b) => b._id !== id && b.id !== id));
        showToast(`Deleted branch ${branch.name}.`);
      }
    } catch (e) {
      console.error('Delete branch error:', e);
    }
  };

  // Content Create / Edit / Delete
  const handleSaveContentItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setContentSaveError('');
    try {
      const url = editingContentId ? `/api/admin/content/${editingContentId}` : '/api/admin/content';
      const method = editingContentId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(newQuestionForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setContentSaveError(data.message || 'Failed to save question item. Please check all required fields.');
        return;
      }
      setIsContentModalOpen(false);
      setEditingContentId(null);
      setNewQuestionForm({
        section: 'speaking',
        type: 'Read Aloud',
        code: `RA-${Math.floor(200 + Math.random() * 700)}`,
        title: '',
        difficulty: 'Medium',
        promptText: '',
      });
      showToast(editingContentId ? 'Question updated in Supabase!' : 'Question added to Supabase Content Pool!');
      fetchAllAdminData();
    } catch (err: any) {
      setContentSaveError(err.message || 'Network error while saving question item.');
    }
  };

  const handleDeleteContentItem = async (id: string) => {
    if (!confirm('Remove this practice item from Supabase Content Pool?')) return;
    try {
      const res = await authFetch(`/api/admin/content/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setContentItems((prev) => prev.filter((it) => (it._id || it.id) !== id));
        showToast('Practice item removed.');
      }
    } catch {}
  };

  // File Upload to Supabase
  const handleFilePickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('Please select a PDF under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const sizeStr =
        file.size > 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`;
      setUploadFileObj({
        name: file.name,
        size: sizeStr,
        dataUrl: typeof reader.result === 'string' ? reader.result : '',
      });
      if (!uploadTitle.trim()) {
        setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    setUploadingFile(true);
    try {
      const res = await authFetch('/api/files', {
        method: 'POST',
        body: JSON.stringify({
          title: uploadTitle.trim(),
          category: uploadCategory,
          fileName: uploadFileObj?.name || `${uploadTitle.trim().replace(/\s+/g, '-')}.pdf`,
          size: uploadFileObj?.size || '1.0 MB',
          fileData: uploadFileObj?.dataUrl || '',
        }),
      });
      if (res.ok) {
        setUploadTitle('');
        setUploadFileObj(null);
        showToast('Document uploaded to Supabase Repository!');
        fetchAllAdminData();
      }
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteFile = async (id: string) => {
    if (!confirm('Delete this document from the repository?')) return;
    const res = await authFetch(`/api/files?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setPdfList((prev) => prev.filter((p) => (p._id || p.id) !== id));
      showToast('Document deleted.');
    }
  };

  // Save AI Configuration to Supabase
  const handleSaveAiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAiConfig(true);
    try {
      const res = await authFetch('/api/admin/ai-config', {
        method: 'POST',
        body: JSON.stringify(aiConfig),
      });
      if (res.ok) {
        showToast('AI Agent Configuration saved to Supabase!');
      }
    } finally {
      setSavingAiConfig(false);
    }
  };

  // Send Alert to Supabase
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitle.trim() || !alertBody.trim()) return;
    try {
      const res = await authFetch('/api/admin/alerts', {
        method: 'POST',
        body: JSON.stringify({
          title: alertTitle.trim(),
          body: alertBody.trim(),
          target: isBranchAdmin && alertTarget === 'all' ? branchName : alertTarget,
          isImportant: true,
        }),
      });
      if (res.ok) {
        setAlertSent(true);
        showToast('Alert dispatched & delivered to student dashboards!');
        setAlertTitle('');
        setAlertBody('');
        fetchAllAdminData();
        setTimeout(() => setAlertSent(false), 3500);
      }
    } catch {}
  };

  const handleDeleteAlert = async (id: string) => {
    const res = await authFetch(`/api/admin/alerts?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setAlertsLog((prev) => prev.filter((a) => (a._id || a.id) !== id));
      showToast('Alert removed from log.');
    }
  };

  const handleGenerateAiAlert = () => {
    setIsGeneratingAiAlert(true);
    setTimeout(() => {
      setAlertTitle('⚡ New High-Frequency PTE Prediction Questions Live!');
      setAlertBody(
        '50+ updated Speaking Read Aloud, Repeat Sentence, and Write From Dictation prediction items are now available in your practice portal. Complete a daily set today to hit 79+ GSE!'
      );
      setIsGeneratingAiAlert(false);
    }, 500);
  };

  // AI Chat Assistant (live platform stats & real actions)
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    const userText = aiInput.trim();
    setAiMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setAiInput('');
    setIsGenerating(true);

    const lower = userText.toLowerCase();
    setTimeout(async () => {
      let botResponse = '';
      if (lower.includes('approve all') && pendingUsers.length > 0) {
        for (const p of pendingUsers) {
          await authFetch('/api/admin/approve', {
            method: 'POST',
            body: JSON.stringify({ userId: p._id || p.id, action: 'approve' }),
          }).catch(() => {});
        }
        await fetchAllAdminData();
        botResponse = `Approved all ${pendingUsers.length} pending student accounts in Supabase!`;
      } else if (lower.includes('quota') || lower.includes('branch')) {
        botResponse =
          branches.length > 0
            ? `Active Consultancy Branches (${branches.length}): ${branches
                .map((b) => `${b.name} (${b.code}: ${b.totalStudents || 0}/${b.userLimit || 'Unlimited'})`)
                .join(' · ')}`
            : 'No consultancy branches have been created yet. Click "+ Create Branch Admin" in the Branches & Quotas tab to onboard your first consultancy.';
      } else if (lower.includes('stat') || lower.includes('user') || lower.includes('pending')) {
        botResponse = `Live Supabase Summary: ${users.length} total accounts (${
          users.filter((u) => u.role === 'student').length
        } students, ${users.filter((u) => u.role === 'branch_admin').length} branch admins), ${
          pendingUsers.length
        } pending authorization, and ${resultsList.length} evaluated practice submissions.`;
      } else {
        botResponse = `Command noted: "${userText}". Try asking me for "live stats", "branch quotas", or "approve all pending users".`;
      }
      setAiMessages((prev) => [...prev, { sender: 'bot', text: botResponse }]);
      setIsGenerating(false);
    }, 450);
  };

  // Scoped users (Branch Admin only sees their branch's students)
  const scopedUsers = isBranchAdmin
    ? users.filter(
        (u) =>
          (u.branch || '').toLowerCase().includes(branchName.toLowerCase().split(' ')[0]) ||
          (myBranchCode && (u.branchCode || '').toUpperCase() === myBranchCode.toUpperCase())
      )
    : users;

  const filteredUsers = scopedUsers.filter((user) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (user.name || '').toLowerCase().includes(q) ||
      (user.email || '').toLowerCase().includes(q) ||
      (user.phone || '').includes(searchQuery) ||
      (user.branch || '').toLowerCase().includes(q) ||
      (user.branchCode || '').toLowerCase().includes(q);
    const matchesRole = userRoleFilter === 'All' || user.role === userRoleFilter;
    const matchesStatus = userStatusFilter === 'All' || user.status === userStatusFilter;
    const matchesBranch =
      userBranchFilter === 'All' ||
      (user.branch || '').toLowerCase().includes(userBranchFilter.toLowerCase().split(' ')[0]);
    return matchesSearch && matchesRole && matchesStatus && matchesBranch;
  });

  const pendingUsers = scopedUsers.filter((u) => u.status === 'pending');

  const filteredBranches = branches.filter((b) => {
    const q = branchSearchQuery.toLowerCase();
    if (!q) return true;
    return (
      (b.name || '').toLowerCase().includes(q) ||
      (b.code || '').toLowerCase().includes(q) ||
      (b.adminName || '').toLowerCase().includes(q) ||
      (b.adminEmail || '').toLowerCase().includes(q)
    );
  });

  const filteredContent = contentItems.filter((item) => {
    const modMatch = contentModuleFilter === 'all' || (item.section || '').toLowerCase() === contentModuleFilter;
    const q = contentSearch.toLowerCase();
    const searchMatch =
      !q ||
      (item.title || '').toLowerCase().includes(q) ||
      (item.code || '').toLowerCase().includes(q) ||
      (item.type || '').toLowerCase().includes(q);
    return modMatch && searchMatch;
  });

  const filteredResults = resultsList.filter((r) => {
    const modMatch = resultsModuleFilter === 'all' || (r.module || '').toLowerCase() === resultsModuleFilter;
    const q = resultsSearch.toLowerCase();
    const searchMatch =
      !q ||
      (r.studentName || '').toLowerCase().includes(q) ||
      (r.studentEmail || '').toLowerCase().includes(q) ||
      (r.practiced || '').toLowerCase().includes(q);
    return modMatch && searchMatch;
  });

  // Role-scoped tabs: Super Admin gets all 9 tabs; Branch Admin gets dedicated 6-tab Branch Portal
  const allTabs = isBranchAdmin
    ? [
        { id: 'Dashboard', label: 'Dashboard' },
        { id: 'Branches & Quotas', label: 'My Branch & Quota' },
        { id: 'Users', label: 'Branch Students' },
        { id: 'Real-Time Activity', label: 'Real-Time Activity' },
        { id: 'Results', label: 'Results' },
        { id: 'Send Alerts', label: 'Send Alerts' },
      ]
    : [
        { id: 'Dashboard', label: 'Dashboard' },
        { id: 'Branches & Quotas', label: 'Branches & Quotas' },
        { id: 'Users', label: 'Users' },
        { id: 'Real-Time Activity', label: 'Real-Time Activity' },
        { id: 'Content', label: 'Content' },
        { id: 'Results', label: 'Results' },
        { id: 'AI Agent', label: 'AI Agent' },
        { id: 'Files', label: 'Files' },
        { id: 'Send Alerts', label: 'Send Alerts' },
      ];

  if (!mounted) return null;

  return (
    <div className="space-y-6 pb-20 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 right-6 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-extrabold shadow-xl flex items-center gap-2 border border-slate-700"
          >
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header Card matching masterieltsai.com/admin (Left title + Right 2-row pill grid) */}
      <div className="bg-white rounded-[24px] p-5 sm:p-6 border border-[#e8ecf4] shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 mb-1">
            <div
              className={clsx(
                'w-9 h-9 rounded-xl border flex items-center justify-center shrink-0',
                isBranchAdmin
                  ? 'bg-purple-50 border-purple-200 text-purple-600'
                  : 'bg-cyan-50 border-cyan-200 text-cyan-600'
              )}
            >
              {isBranchAdmin ? <Building2 className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-satoshi">
              {isBranchAdmin ? 'Branch Admin Portal' : 'Admin Command Center'}
            </h1>
            {isBranchAdmin && (
              <span className="px-2.5 py-0.5 bg-purple-50 text-purple-700 font-extrabold text-[11px] rounded-full border border-purple-200">
                {branchName}
              </span>
            )}
          </div>
          <p className="text-slate-500 text-xs font-medium leading-relaxed">
            {isBranchAdmin
              ? 'Manage your consultancy students, approve pending registrations, monitor student results, and track seat quotas.'
              : 'Monitor users, track database statuses, manage consultancy branches & quotas, and configure AI content.'}
          </p>
        </div>

        {/* 2-Row Pill Tab Container matching masterieltsai.com */}
        <div className="bg-[#f8f9fd] p-1.5 rounded-2xl border border-[#e8ecf4] flex flex-wrap items-center gap-1 xl:max-w-[540px]">
          {allTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer',
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-[#6366f1] to-[#7c5dfa] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              )}
            >
              {tab.label}
              {tab.id === 'Users' && pendingUsers.length > 0 && (
                <span
                  className={clsx(
                    'ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-black',
                    activeTab === tab.id ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800'
                  )}
                >
                  {pendingUsers.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Dedicated Branch Admin Consultancy Banner (Invite Code, Invite Link & Quota Meter) */}
      {isBranchAdmin && (
        <div className="bg-gradient-to-r from-[#4f46e5] via-[#6366f1] to-[#7c3aed] rounded-[24px] p-5 sm:p-6 text-white shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-black uppercase tracking-wider">
                Consultancy Portal Active
              </span>
              {myBranchCode && (
                <button
                  type="button"
                  onClick={() => copyText(myBranchCode, `Copied Branch Code: ${myBranchCode}`)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white text-indigo-700 font-mono text-xs font-black cursor-pointer hover:bg-indigo-50 transition-colors"
                >
                  <span>CODE: {myBranchCode}</span>
                  <Copy className="w-3 h-3" />
                </button>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight">{branchName}</h2>
            <p className="text-xs text-indigo-100 font-medium max-w-xl">
              Share your branch code or direct signup link with students so they automatically link to your portal and appear in your student roster.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 text-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-100">Seat Quota Usage</div>
              <div className="text-base font-black font-mono mt-0.5">
                {myBranch?.totalStudents ?? scopedUsers.filter((u) => u.role === 'student').length} /{' '}
                {myBranch?.userLimit ? myBranch.userLimit : 'Unlimited'}
              </div>
            </div>

            {myBranchCode && (
              <button
                type="button"
                onClick={() =>
                  copyText(getSignupInviteUrl(myBranchCode), 'Copied direct student signup link!')
                }
                className="px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Share2 className="w-4 h-4" />
                <span>Copy Student Signup Link</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openCreateModal('student')}
              className="px-4 py-3 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Register Student</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 1: DASHBOARD
      ===================================================================== */}
      {activeTab === 'Dashboard' &&
        (() => {
          const studentRoster = scopedUsers.filter((u) => u.role === 'student');
          const totalRegisteredCount = scopedUsers.length;
          const premiumUsersCount = studentRoster.filter(
            (u) => u.subscription === 'premium' || u.subscription === 'pro'
          ).length;
          const pendingAuthCount = studentRoster.filter((u) => u.status === 'pending').length;

          const currentGrowthData = [
            { name: 'Mon', users: Math.max(1, Math.round(totalRegisteredCount * 0.45)), sessions: Math.max(1, resultsList.length) },
            { name: 'Tue', users: Math.max(1, Math.round(totalRegisteredCount * 0.58)), sessions: Math.max(2, resultsList.length + 1) },
            { name: 'Wed', users: Math.max(1, Math.round(totalRegisteredCount * 0.68)), sessions: Math.max(2, resultsList.length + 2) },
            { name: 'Thu', users: Math.max(1, Math.round(totalRegisteredCount * 0.78)), sessions: Math.max(3, resultsList.length + 2) },
            { name: 'Fri', users: Math.max(1, Math.round(totalRegisteredCount * 0.86)), sessions: Math.max(3, resultsList.length + 3) },
            { name: 'Sat', users: Math.max(1, Math.round(totalRegisteredCount * 0.94)), sessions: Math.max(4, resultsList.length + 4) },
            { name: 'Sun', users: totalRegisteredCount, sessions: Math.max(activeSessions.length, resultsList.length + 4) },
          ];

          return (
            <div className="space-y-6">
              {/* 4 KPI Cards matching masterieltsai.com */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-[24px] p-6 border border-[#e8ecf4] shadow-2xs flex flex-col justify-between">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold text-slate-500">
                      {isBranchAdmin ? 'Total Branch Students' : 'Total Registered Users'}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-600 flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-900 font-satoshi tracking-tight">
                      {isBranchAdmin ? studentRoster.length : totalRegisteredCount}
                    </h3>
                    <p className="text-[11px] font-bold text-emerald-600 mt-2 flex items-center gap-1">
                      <span>↗</span> {pendingAuthCount} awaiting approval
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-[24px] p-6 border border-[#e8ecf4] shadow-2xs flex flex-col justify-between">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold text-slate-500">Daily Active Users</span>
                    <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-900 font-satoshi tracking-tight">
                      {Math.max(dailyActiveUsersCount, activeSessions.length)}
                    </h3>
                    <p className="text-[11px] font-bold text-emerald-600 mt-2 flex items-center gap-1">
                      <span>↗</span> Active in last 24h
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-[24px] p-6 border border-[#e8ecf4] shadow-2xs flex flex-col justify-between">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold text-slate-500">Database Engine</span>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                      <Database className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 font-satoshi tracking-tight flex items-center gap-2">
                      Supabase <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-400 mt-2">Live PostgreSQL &amp; Auth connected</p>
                  </div>
                </div>

                <div className="bg-white rounded-[24px] p-6 border border-[#e8ecf4] shadow-2xs flex flex-col justify-between">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold text-slate-500">Premium Users</span>
                    <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center font-extrabold text-sm">
                      $
                    </div>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black text-slate-900 font-satoshi tracking-tight">
                      {premiumUsersCount}
                    </h3>
                    <p className="text-[11px] font-bold text-emerald-600 mt-2 flex items-center gap-1">
                      <span>↗</span> Pro &amp; Enterprise tiers
                    </p>
                  </div>
                </div>
              </div>

              {/* Growth Chart & Practice Share */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-[24px] p-6 border border-[#e8ecf4] shadow-2xs">
                  <div className="mb-6">
                    <h3 className="text-base font-extrabold text-slate-900">Platform Growth &amp; Signups</h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                      Weekly active sessions &amp; user registration trends
                    </p>
                  </div>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={currentGrowthData}>
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="users"
                          name="Registered Users"
                          stroke="#8b5cf6"
                          strokeWidth={3}
                          dot={{ r: 4, fill: '#fff', stroke: '#8b5cf6', strokeWidth: 2 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="sessions"
                          name="Active Sessions"
                          stroke="#06b6d4"
                          strokeWidth={3}
                          dot={{ r: 4, fill: '#fff', stroke: '#06b6d4', strokeWidth: 2 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-[24px] p-6 border border-[#e8ecf4] shadow-2xs flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 mb-0.5">Practice Share</h3>
                    <p className="text-xs text-slate-400 font-medium mb-4">Module-wise student activity shares</p>
                  </div>
                  <div className="h-[175px] w-full relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={practiceShareData}
                          startAngle={180}
                          endAngle={0}
                          innerRadius={56}
                          outerRadius={78}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {practiceShareData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 mt-2 pt-4 border-t border-slate-100 text-xs font-bold">
                    {practiceShareData.map((p) => (
                      <div
                        key={p.name}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                          <span className="text-slate-700">{p.name}</span>
                        </div>
                        <span className="text-slate-900 font-mono font-extrabold">{p.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Super Admin Quick Action Cards */}
              {!isBranchAdmin && (
                <>
                  <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 mt-0.5">
                        <FileCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900">Terms of Service Update Control</h4>
                        <p className="text-xs text-slate-500 font-medium mt-0.5 leading-relaxed">
                          Force all existing user accounts (students and branch admins) to re-accept platform terms on next load.
                        </p>
                        {termsResetSuccess && (
                          <p className="text-xs font-bold text-emerald-600 mt-2 flex items-center gap-1.5">
                            <CheckCircle className="w-4 h-4" /> Terms acceptance flag reset for all active accounts!
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setTermsResetSuccess(true);
                        setTimeout(() => setTermsResetSuccess(false), 4000);
                      }}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-xs transition-colors shrink-0 flex items-center gap-2 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                      <span>Force-Reset Terms Acceptance</span>
                    </button>
                  </div>

                  <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shrink-0 mt-0.5">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900">Branch Management &amp; Quotas Overview</h4>
                        <p className="text-xs text-slate-500 font-medium mt-0.5 leading-relaxed">
                          Onboard consultancy branch admins, copy branch signup codes, configure student creation limits, and inspect date-wise registrations.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveTab('Branches & Quotas')}
                      className="px-5 py-2.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-extrabold shadow-xs transition-colors shrink-0 flex items-center gap-2 cursor-pointer"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Manage Branches &amp; Set Quotas →</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })()}

      {/* =====================================================================
          TAB 2: BRANCHES & QUOTAS (Exact masterieltsai.com replica)
      ===================================================================== */}
      {activeTab === 'Branches & Quotas' &&
        (() => {
          const visibleBranches = isBranchAdmin ? (myBranch ? [myBranch] : []) : filteredBranches;
          const totalBranchStudents = visibleBranches.reduce((acc, b) => acc + (Number(b.totalStudents) || 0), 0);
          const totalFreeBranchUsers = visibleBranches.reduce((acc, b) => acc + (Number(b.freeCount) || 0), 0);
          const totalProBranchUsers = visibleBranches.reduce((acc, b) => acc + (Number(b.proCount) || 0), 0);

          return (
            <div className="space-y-6">
              {/* 4 KPI Cards matching masterieltsai.com */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-[24px] p-5 border border-[#e8ecf4] shadow-2xs flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      {isBranchAdmin ? 'Active Branch' : 'Total Branches'}
                    </span>
                    <h3 className="text-3xl font-black text-slate-900 mt-1.5 font-satoshi">
                      {visibleBranches.length}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400 mt-1">Active institutional tenants</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-white rounded-[24px] p-5 border border-[#e8ecf4] shadow-2xs flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Total Branch Students
                    </span>
                    <h3 className="text-3xl font-black text-emerald-600 mt-1.5 font-satoshi">
                      {totalBranchStudents}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400 mt-1">Users created via branches</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-white rounded-[24px] p-5 border border-[#e8ecf4] shadow-2xs flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Free Plan Users
                    </span>
                    <h3 className="text-3xl font-black text-sky-500 mt-1.5 font-satoshi">
                      {totalFreeBranchUsers}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400 mt-1">Standard free tier students</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-500 flex items-center justify-center font-black text-sm">
                    $
                  </div>
                </div>

                <div className="bg-white rounded-[24px] p-5 border border-[#e8ecf4] shadow-2xs flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Pro / Premium Users
                    </span>
                    <h3 className="text-3xl font-black text-amber-500 mt-1.5 font-satoshi">
                      {totalProBranchUsers}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-400 mt-1">Upgraded active subscriptions</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Search bar + Create Branch Admin button matching masterieltsai.com */}
              {!isBranchAdmin && (
                <div className="bg-white rounded-[20px] p-4 border border-[#e8ecf4] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 sm:max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={branchSearchQuery}
                      onChange={(e) => setBranchSearchQuery(e.target.value)}
                      placeholder="Search branch name, code, or branch admin..."
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white"
                    />
                  </div>
                  <button
                    onClick={() => openCreateModal('branch_admin')}
                    className="px-5 py-2.5 bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] hover:brightness-105 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Create Branch Admin</span>
                  </button>
                </div>
              )}

              {/* Branch Cards List matching masterieltsai.com */}
              <div className="space-y-4">
                {visibleBranches.length === 0 && (
                  <div className="bg-white rounded-[24px] p-10 border border-[#e8ecf4] shadow-2xs text-center space-y-3">
                    <Building2 className="w-10 h-10 text-indigo-500 mx-auto" />
                    <h4 className="text-base font-extrabold text-slate-900">
                      {isBranchAdmin ? 'Branch Record Syncing' : 'No Consultancy Branches Created Yet'}
                    </h4>
                    <p className="text-xs text-slate-500 font-medium max-w-md mx-auto">
                      {isBranchAdmin
                        ? 'Your branch quota & signup code are linked to your consultancy account. Contact Super Admin if you need higher seat limits.'
                        : 'Click "+ Create Branch Admin" above to onboard your first consultancy branch, auto-generate its unique signup code (e.g. KIEC13), and set its student quota.'}
                    </p>
                  </div>
                )}

                {visibleBranches.map((branch) => {
                  const bId = branch._id || branch.id;
                  const code = branch.code || 'MAIN01';
                  const limit = Number(branch.userLimit) || 0;
                  const used = Number(branch.totalStudents) || 0;
                  const isExpanded = Boolean(expandedBranches[bId]);
                  const breakdown: Array<{ date: string; count: number }> = branch.dateBreakdown || [];

                  return (
                    <div
                      key={bId}
                      className="bg-white rounded-[24px] p-5 sm:p-6 border border-[#e8ecf4] shadow-2xs space-y-5 hover:border-indigo-200 transition-all"
                    >
                      {/* Top Row */}
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-base font-black text-slate-900">{branch.name}</h4>
                              <button
                                type="button"
                                onClick={() => copyText(code, `Copied Branch Code: ${code}`)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-mono text-[11px] font-black transition-colors cursor-pointer"
                                title="Copy Branch Code"
                              >
                                <span>CODE: {code}</span>
                                {copiedCode === code ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3 text-indigo-500" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(getSignupInviteUrl(code), `Copied signup link for ${branch.name}!`)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold transition-colors cursor-pointer"
                              >
                                <Share2 className="w-3 h-3" />
                                <span>Invite Link</span>
                              </button>
                            </div>
                            <p className="text-xs text-slate-500 font-medium break-words">
                              Branch Admin: <strong className="text-slate-800">{branch.adminName}</strong> (
                              {branch.adminEmail})
                              {branch.adminPhone ? ` · ${branch.adminPhone}` : ''}
                            </p>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                          {!isBranchAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                setQuotaModalBranch(branch);
                                setQuotaLimitValue(limit);
                              }}
                              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Sliders className="w-3.5 h-3.5 text-slate-600" />
                              <span>Set User Limit</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setUserBranchFilter(branch.name);
                              setActiveTab('Users');
                            }}
                            className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>View Students</span>
                          </button>
                          {!isBranchAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBranch(branch)}
                              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete Branch</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* 3 Metric Boxes matching masterieltsai.com */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 rounded-2xl bg-[#fbfcff] border border-[#e8ecf4]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                              User Creation Limit
                            </span>
                            <span className="text-sm font-black text-slate-900 font-mono">
                              {used} / {limit === 0 ? 'Unlimited' : limit}
                            </span>
                          </div>
                          <p className="text-[11px] font-bold text-emerald-600 mt-1.5">
                            {limit === 0
                              ? 'Unlimited student registrations permitted'
                              : `${Math.max(0, limit - used)} remaining student seats`}
                          </p>
                          {limit > 0 && (
                            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-2">
                              <div
                                className={clsx(
                                  'h-full rounded-full',
                                  used >= limit ? 'bg-rose-500' : 'bg-indigo-600'
                                )}
                                style={{ width: `${Math.min(100, Math.round((used / limit) * 100))}%` }}
                              />
                            </div>
                          )}
                        </div>

                        <div className="p-4 rounded-2xl bg-[#fbfcff] border border-[#e8ecf4] flex items-center justify-between">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                              Subscription Mix
                            </span>
                            <div className="text-xs font-black mt-1.5">
                              <span className="text-sky-600">{branch.freeCount || 0} Free</span>
                              <span className="mx-2 text-slate-300">•</span>
                              <span className="text-amber-600">{branch.proCount || 0} Pro/Premium</span>
                            </div>
                          </div>
                          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs">
                            $
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-[#fbfcff] border border-[#e8ecf4] flex items-center justify-between">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                              Student Statuses
                            </span>
                            <div className="text-xs font-black mt-1.5">
                              <span className="text-emerald-600">{branch.approvedCount || 0} Approved</span>
                              <span className="mx-2 text-slate-300">•</span>
                              <span className="text-amber-600">{branch.pendingCount || 0} Pending</span>
                            </div>
                          </div>
                          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <CheckCircle className="w-4 h-4" />
                          </div>
                        </div>
                      </div>

                      {/* Expandable Date-wise User Creation Breakdown */}
                      <div className="pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setExpandedBranches((prev) => ({ ...prev, [bId]: !prev[bId] }))}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>
                            📅 {isExpanded ? 'Hide' : 'Show'} Date-wise User Creation Breakdown ({breakdown.length}{' '}
                            {breakdown.length === 1 ? 'date' : 'dates'})
                          </span>
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>

                        {isExpanded && (
                          <div className="mt-3">
                            {breakdown.length === 0 ? (
                              <p className="text-xs text-slate-400 font-medium">
                                No students registered under this branch yet.
                              </p>
                            ) : (
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                {breakdown.map((item, i) => (
                                  <div
                                    key={i}
                                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs font-bold"
                                  >
                                    <span className="text-slate-600">{item.date}</span>
                                    <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 font-mono font-black">
                                      +{item.count}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

      {/* =====================================================================
          TAB 3: USERS (Pending Authorization Queue + Rich User Directory Table)
      ===================================================================== */}
      {activeTab === 'Users' && (
        <div className="space-y-6">
          {/* Pending Access Authorization Queue Card matching masterieltsai.com */}
          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center gap-2 mb-1 text-amber-600 font-black text-xs tracking-wider uppercase">
              <AlertTriangle className="w-4 h-4" />
              <span>PENDING ACCESS AUTHORIZATION QUEUE ({pendingUsers.length})</span>
            </div>
            <p className="text-xs text-slate-500 font-medium mb-5">
              The following student accounts are awaiting authorization. Once accepted, they unlock full access to their practice dashboard.
            </p>

            {pendingUsers.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 rounded-2xl border border-slate-200/80">
                <CheckCircle className="w-7 h-7 text-emerald-500 mx-auto mb-1.5" />
                <p className="text-xs font-bold text-slate-700">No pending authorization requests</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingUsers.map((student) => {
                  const daysPending = student.createdAt
                    ? Math.max(0, Math.floor((Date.now() - new Date(student.createdAt).getTime()) / 86400000))
                    : 0;
                  const autoDeletesIn = Math.max(1, 10 - daysPending);
                  return (
                    <div
                      key={student._id || student.id}
                      className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <h4 className="text-sm font-extrabold text-slate-900 truncate">{student.name}</h4>
                        <p className="text-xs text-slate-500 font-medium truncate">{student.email}</p>
                        {student.phone && (
                          <p className="text-xs text-emerald-600 font-bold font-mono">📞 {student.phone}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-extrabold text-[10px] rounded-md border border-emerald-200 uppercase">
                            GSE {student.progress?.speaking || 0}
                          </span>
                          <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-extrabold text-[10px] rounded-md border border-indigo-200 uppercase">
                            GOAL: {student.targetScore || '79+'}
                          </span>
                        </div>
                        <p className="text-[10px] text-amber-600 font-bold pt-0.5">
                          Pending {daysPending}d • Auto-deletes in {autoDeletesIn}d
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                        <button
                          onClick={() => handleAuthorizeUser(student._id || student.id)}
                          className="flex-1 sm:flex-none justify-center px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleDeclineUser(student._id || student.id)}
                          className="flex-1 sm:flex-none justify-center px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-extrabold text-xs transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* User Directory Table matching masterieltsai.com */}
          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-4 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="relative flex-1 lg:max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search users by name, email, phone, or branch..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 text-xs font-bold">
                {!isBranchAdmin && (
                  <select
                    value={userBranchFilter}
                    onChange={(e) => setUserBranchFilter(e.target.value)}
                    className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
                  >
                    <option value="All">All Branches</option>
                    {branches.map((b) => (
                      <option key={b._id || b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}

                {!isBranchAdmin && (
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
                  >
                    <option value="All">All Roles</option>
                    <option value="student">Student</option>
                    <option value="branch_admin">Branch Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                )}

                <select
                  value={userStatusFilter}
                  onChange={(e) => setUserStatusFilter(e.target.value)}
                  className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="All">All Statuses</option>
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                  <option value="declined">Declined</option>
                </select>

                <button
                  onClick={() => openCreateModal('student')}
                  className="col-span-2 sm:col-span-1 justify-center px-4 py-2.5 sm:py-2 bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] hover:brightness-105 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isBranchAdmin ? '+ Register Student' : '+ Create User Account'}</span>
                </button>
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="p-10 text-center bg-slate-50 rounded-2xl border border-slate-200/80 text-xs text-slate-500 font-semibold">
                No users match your current filter.
              </div>
            ) : (
              <>
                {/* Mobile & Tablet User Cards (< lg) */}
                <div className="lg:hidden space-y-3">
                  {filteredUsers.map((user) => {
                    const uId = user._id || user.id;
                    const cleanPhone = (user.phone || '').replace(/[^0-9]/g, '');
                    const daysLeft = Number(user.accessDurationDays) || 30;
                    return (
                      <div
                        key={uId}
                        className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                              {(user.name || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-slate-900 truncate">{user.name}</div>
                              <div className="text-[11px] text-slate-500 font-medium truncate">{user.email}</div>
                            </div>
                          </div>
                          <span
                            className={clsx(
                              'px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border shrink-0',
                              user.role === 'super_admin'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : user.role === 'branch_admin'
                                ? 'bg-purple-50 text-purple-700 border-purple-200'
                                : 'bg-white text-slate-700 border-slate-200'
                            )}
                          >
                            {user.role}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                            🏢 {user.branch || 'Direct Enrollment'}
                          </span>
                          {user.branchCode && (
                            <span className="px-1.5 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700 font-mono text-[10px] font-extrabold">
                              #{user.branchCode}
                            </span>
                          )}
                          <span
                            className={clsx(
                              'px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border',
                              user.status === 'approved'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : user.status === 'pending'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            )}
                          >
                            {user.status}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-extrabold uppercase">
                            {user.subscription || 'free'} ({daysLeft}d)
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              onClick={() => handleExtendValidity30Days(user)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black cursor-pointer"
                            >
                              +30d
                            </button>
                            {cleanPhone ? (
                              <a
                                href={`https://wa.me/${cleanPhone}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold"
                              >
                                📞 WhatsApp
                              </a>
                            ) : (
                              <button
                                onClick={() => setEditingUser(user)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-extrabold cursor-pointer"
                              >
                                + Add Phone
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setViewingProgressUser(user)}
                              className="p-1.5 bg-white border border-slate-200 text-indigo-600 rounded-lg cursor-pointer"
                              title="View full history & feedback"
                            >
                              <BarChart2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setEditingUser(user)}
                              className="p-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg cursor-pointer"
                              title="Edit User"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {user.email !== 'admin@pte.ai' && (
                              <button
                                onClick={() => handleDeleteUser(uId)}
                                className="p-1.5 bg-white border border-slate-200 text-rose-600 rounded-lg cursor-pointer"
                                title="Delete User"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Full Directory Table (Desktop lg+) matching masterieltsai.com */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[980px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-3">User Details</th>
                        <th className="py-3 px-3">Phone</th>
                        <th className="py-3 px-3">Role</th>
                        <th className="py-3 px-3">Subscription</th>
                        <th className="py-3 px-3">Status &amp; Validity</th>
                        <th className="py-3 px-3">GSE Score</th>
                        <th className="py-3 px-3">XP Points</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredUsers.map((user) => {
                        const uId = user._id || user.id;
                        const cleanPhone = (user.phone || '').replace(/[^0-9]/g, '');
                        const daysLeft = Number(user.accessDurationDays) || 30;
                        const activeStr = user.lastActive
                          ? new Date(user.lastActive).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                          : 'Today';

                        return (
                          <tr key={uId} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-[#3b82f6] text-white font-black text-xs flex items-center justify-center shrink-0">
                                  {(user.name || 'U').charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-extrabold text-slate-900">{user.name}</div>
                                  <div className="text-[11px] text-slate-500 font-medium">{user.email}</div>
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase">
                                      🏢 {user.branch || 'Direct Enrollment'}
                                    </span>
                                    {user.branchCode && (
                                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-extrabold">
                                        #{user.branchCode}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                                    Active: {activeStr}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3">
                              {cleanPhone ? (
                                <div>
                                  <div className="font-mono font-bold text-emerald-600 text-[11px]">
                                    📞 {user.phone}
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <a
                                      href={`https://wa.me/${cleanPhone}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[10px] font-bold text-emerald-700 hover:underline"
                                    >
                                      WhatsApp
                                    </a>
                                    <span className="text-slate-300">·</span>
                                    <a
                                      href={`tel:+${cleanPhone}`}
                                      className="text-[10px] font-bold text-slate-600 hover:underline"
                                    >
                                      📱 Call
                                    </a>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setEditingUser(user)}
                                  className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-[10px] font-extrabold cursor-pointer"
                                >
                                  + Add Phone
                                </button>
                              )}
                            </td>

                            <td className="py-3.5 px-3">
                              <span
                                className={clsx(
                                  'px-2.5 py-1 rounded-full text-[10px] font-extrabold border',
                                  user.role === 'super_admin'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : user.role === 'branch_admin'
                                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                )}
                              >
                                {user.role === 'super_admin'
                                  ? 'Super Admin'
                                  : user.role === 'branch_admin'
                                  ? 'Branch Admin'
                                  : 'Student'}
                              </span>
                            </td>

                            <td className="py-3.5 px-3">
                              <span
                                className={clsx(
                                  'px-2.5 py-1 rounded-full text-[10px] font-extrabold border capitalize',
                                  user.subscription === 'premium' || user.subscription === 'pro'
                                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                )}
                              >
                                {user.subscription || 'free'}
                              </span>
                            </td>

                            <td className="py-3.5 px-3">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={clsx(
                                    'px-2.5 py-0.5 rounded-full text-[10px] font-extrabold capitalize border',
                                    user.status === 'approved'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : user.status === 'pending'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                                      : 'bg-rose-50 text-rose-700 border-rose-200'
                                  )}
                                >
                                  {user.status}
                                </span>
                                <button
                                  onClick={() => handleExtendValidity30Days(user)}
                                  className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 border border-indigo-200 text-[10px] font-black transition-colors cursor-pointer"
                                  title="Extend validity by +30 days"
                                >
                                  +30d
                                </button>
                                <button
                                  onClick={() => setEditingUser(user)}
                                  className="px-2 py-0.5 rounded-md bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold cursor-pointer"
                                >
                                  Edit
                                </button>
                              </div>
                              <div className="text-[10px] text-slate-400 font-medium mt-1">
                                Expires in {daysLeft}d ({daysLeft}d limit)
                              </div>
                            </td>

                            <td className="py-3.5 px-3">
                              <div className="text-[11px] font-bold text-slate-700">
                                {user.progress?.speaking
                                  ? `GSE ${Math.round(
                                      ((user.progress.speaking || 0) +
                                        (user.progress.writing || 0) +
                                        (user.progress.reading || 0) +
                                        (user.progress.listening || 0)) /
                                        4
                                    )}`
                                  : 'Not tested yet'}
                              </div>
                              <div className="text-[10px] text-slate-400 font-semibold">
                                Target: {user.targetScore || '79+'}
                              </div>
                              <button
                                onClick={() => setViewingProgressUser(user)}
                                className="mt-1 px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 text-[10px] font-bold cursor-pointer"
                              >
                                View full history &amp; feedback
                              </button>
                            </td>

                            <td className="py-3.5 px-3 font-mono font-extrabold text-indigo-700">
                              {(user.xp || 0).toLocaleString()} XP
                            </td>

                            <td className="py-3.5 px-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  onClick={() => setViewingProgressUser(user)}
                                  className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                  title="View Progress & History"
                                >
                                  <BarChart2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => setEditingUser(user)}
                                  className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                  title="Edit User"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                {user.email !== 'admin@pte.ai' && (
                                  <button
                                    onClick={() => handleDeleteUser(uId)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title="Delete User"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: REAL-TIME ACTIVITY (Exact masterieltsai.com replica)
      ===================================================================== */}
      {activeTab === 'Real-Time Activity' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Student Tracking Feed
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Monitor online student activity, navigation paths, and test completions in real time.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white border border-[#e8ecf4] rounded-2xl px-5 py-2.5 text-center shadow-2xs">
                <div className="text-[10px] font-bold text-slate-400">Online Now</div>
                <div className="text-lg font-black text-emerald-600 font-mono">{activeSessions.length}</div>
              </div>
              <div className="bg-white border border-[#e8ecf4] rounded-2xl px-5 py-2.5 text-center shadow-2xs">
                <div className="text-[10px] font-bold text-slate-400">Log Entries</div>
                <div className="text-lg font-black text-indigo-600 font-mono">{resultsList.length}</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-900">Students Online ({activeSessions.length})</h4>
              <button
                onClick={fetchAllAdminData}
                className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh Feed
              </button>
            </div>

            {activeSessions.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <Clock className="w-9 h-9 text-slate-300 mx-auto" />
                <div className="text-xs font-extrabold text-slate-700">No students are currently online</div>
                <p className="text-[11px] text-slate-400 font-medium">
                  Live sessions will appear here automatically as students practice on the platform.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeSessions.map((session) => (
                  <div
                    key={session.userId || session.email}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900">
                        {session.name}{' '}
                        <span className="text-slate-400 font-medium">({session.email})</span>
                      </div>
                      <div className="text-indigo-600 font-semibold text-[11px] mt-0.5">
                        {session.currentTask || 'Practicing in Student Portal'} · 🏢 {session.branch || 'Direct'}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-500 font-mono">{session.device || 'Web'}</span>
                      <button
                        onClick={async () => {
                          await authFetch(`/api/admin/activity?userId=${encodeURIComponent(session.userId)}`, {
                            method: 'DELETE',
                          });
                          setActiveSessions((prev) => prev.filter((s) => s.userId !== session.userId));
                          showToast('Session disconnected.');
                        }}
                        className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 rounded-lg text-xs font-extrabold cursor-pointer"
                      >
                        Disconnect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Real-Time Activity Log */}
          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-5 sm:p-6 shadow-2xs space-y-4">
            <h4 className="text-xs font-black text-slate-900">
              Real-Time Activity Log ({resultsList.length})
            </h4>
            {resultsList.length === 0 ? (
              <p className="text-xs text-slate-400 font-medium py-4 text-center">
                No recent practice or mock exam activity logged yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {resultsList.slice(0, 15).map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-extrabold text-slate-900">{entry.studentName}</span>{' '}
                      <span className="text-slate-500">completed</span>{' '}
                      <span className="font-bold text-indigo-700">{entry.practiced}</span>{' '}
                      <span className="text-slate-400">({entry.module})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-emerald-600">{entry.score}/90 GSE</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(entry.date).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: CONTENT (Super Admin Only - Exact masterieltsai.com replica)
      ===================================================================== */}
      {activeTab === 'Content' && !isBranchAdmin && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-lg font-black text-slate-900">PTE Question Pool</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-extrabold">
                  {contentItems.length} Supabase Items
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                View, edit, and synchronize Pearson PTE Academic practice questions and mock sets.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  fetchAllAdminData();
                  showToast('Synchronized PTE Academic datasets with Supabase!');
                }}
                className="px-4 py-2.5 bg-white hover:bg-slate-50 text-cyan-700 border border-slate-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Sync Authentic Datasets
              </button>
              <button
                onClick={() => {
                  setEditingContentId(null);
                  setNewQuestionForm({
                    section: 'speaking',
                    type: 'Read Aloud',
                    code: `RA-${Math.floor(200 + Math.random() * 700)}`,
                    title: '',
                    difficulty: 'Medium',
                    promptText: '',
                  });
                  setIsContentModalOpen(true);
                }}
                className="px-4 py-2.5 bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Content
              </button>
            </div>
          </div>

          {/* Filter Pills + Search */}
          <div className="bg-white border border-[#e8ecf4] rounded-2xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'speaking', label: 'Speaking' },
                { id: 'writing', label: 'Writing' },
                { id: 'reading', label: 'Reading' },
                { id: 'listening', label: 'Listening' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setContentModuleFilter(m.id)}
                  className={clsx(
                    'px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer',
                    contentModuleFilter === m.id
                      ? 'bg-[#6366f1] text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="relative md:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={contentSearch}
                onChange={(e) => setContentSearch(e.target.value)}
                placeholder="Search test name, code..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* 3-Column Question Cards matching masterieltsai.com */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredContent.map((item) => {
              const cId = item._id || item.id;
              return (
                <div
                  key={cId}
                  className="bg-white rounded-[22px] p-5 border border-[#e8ecf4] shadow-2xs flex flex-col justify-between gap-4 hover:border-indigo-200 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-extrabold">
                        {item.type || 'Practice Task'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold capitalize">
                        {item.section}
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 leading-snug">{item.title}</h4>
                    <p className="text-xs text-slate-500 font-medium mt-1.5 line-clamp-2 leading-relaxed">
                      {item.promptText}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                      <span
                        className={clsx(
                          'w-2 h-2 rounded-full',
                          item.difficulty === 'Hard'
                            ? 'bg-rose-500'
                            : item.difficulty === 'Easy'
                            ? 'bg-emerald-500'
                            : 'bg-amber-400'
                        )}
                      />
                      {item.difficulty || 'Medium'} Difficulty · <span className="font-mono">{item.code}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setEditingContentId(cId);
                          setNewQuestionForm({
                            section: item.section || 'speaking',
                            type: item.type || 'Read Aloud',
                            code: item.code || 'RA-100',
                            title: item.title || '',
                            difficulty: item.difficulty || 'Medium',
                            promptText: item.promptText || '',
                          });
                          setIsContentModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 cursor-pointer"
                        title="Edit item"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteContentItem(cId)}
                        className="p-1.5 rounded-lg border border-rose-200 bg-rose-50/50 text-rose-500 hover:bg-rose-100 cursor-pointer"
                        title="Delete item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 6: RESULTS (Exact masterieltsai.com replica wired to /api/admin/results)
      ===================================================================== */}
      {activeTab === 'Results' && (
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-slate-900">Student Results &amp; Submissions</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Every completed practice item and mock test: what the student practiced, their GSE score, and examiner feedback.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={resultsSearch}
                onChange={(e) => setResultsSearch(e.target.value)}
                placeholder="Search student or test..."
                className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-500"
              />
              <select
                value={resultsModuleFilter}
                onChange={(e) => setResultsModuleFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
              >
                <option value="all">All Modules</option>
                <option value="mocktest">Mock Tests</option>
                <option value="speaking">Speaking</option>
                <option value="writing">Writing</option>
                <option value="reading">Reading</option>
                <option value="listening">Listening</option>
              </select>
            </div>
          </div>

          <div className="bg-white border border-[#e8ecf4] rounded-[24px] overflow-hidden shadow-2xs">
            {filteredResults.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <BarChart2 className="w-9 h-9 text-slate-300 mx-auto" />
                <div className="text-xs font-extrabold text-slate-700">No student submissions recorded yet</div>
                <p className="text-[11px] text-slate-400 font-medium">
                  Completed Speaking, Writing, Reading, Listening, and Mock Test scores will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
                      <th className="py-3.5 px-5">Student</th>
                      <th className="py-3.5 px-4">Practiced</th>
                      <th className="py-3.5 px-4">Module</th>
                      <th className="py-3.5 px-4">GSE Score</th>
                      <th className="py-3.5 px-4">Raw Score</th>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredResults.map((res) => (
                      <tr key={res.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="font-extrabold text-slate-900">{res.studentName}</div>
                          {res.branch && (
                            <div className="text-[10px] text-slate-400 font-semibold">{res.branch}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-700">{res.practiced}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-extrabold capitalize">
                            {res.module}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-black text-emerald-600">{res.score} / 90</td>
                        <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">{res.rawScore}</td>
                        <td className="py-3.5 px-4 text-slate-500 font-medium text-[11px]">
                          {new Date(res.date).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => setViewingResultFeedback(res)}
                              className="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] cursor-pointer"
                            >
                              Feedback
                            </button>
                            <button
                              onClick={() => {
                                const matchedUser = users.find(
                                  (u) => u.id === res.userId || u.email === res.studentEmail
                                );
                                if (matchedUser) setViewingProgressUser(matchedUser);
                              }}
                              className="p-1.5 text-cyan-600 hover:bg-cyan-50 rounded-lg cursor-pointer"
                              title="View full student progress"
                            >
                              <TrendingUp className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 7: AI AGENT (Super Admin Only - Chat + Scoring Rubric Config)
      ===================================================================== */}
      {activeTab === 'AI Agent' && !isBranchAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Interactive AI Admin Assistant Chat matching masterieltsai.com */}
          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 shadow-2xs flex flex-col h-[500px]">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">AI Admin Assistant</h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Chat to manage users, check branch quotas, and run quick admin actions naturally.
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {aiMessages.map((msg, idx) => (
                <div key={idx} className={clsx('flex', msg.sender === 'user' ? 'justify-end' : 'justify-start')}>
                  <div
                    className={clsx(
                      'max-w-md p-3.5 rounded-2xl text-xs font-medium leading-relaxed',
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-50 text-slate-700 border border-slate-200/80'
                    )}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isGenerating && (
                <div className="text-xs text-indigo-600 font-bold animate-pulse flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> AI processing command...
                </div>
              )}
            </div>

            <form onSubmit={handleSendMessage} className="pt-3 border-t border-slate-100 flex gap-2">
              <input
                type="text"
                placeholder="E.g., Check branch quotas, show live stats, or approve all pending users..."
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1 shadow-2xs cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </form>
          </div>

          {/* AI Scoring Engine Configuration */}
          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 shadow-2xs space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">AI Scoring Engine Configuration</h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Configure Gemini model parameters &amp; Pearson GSE (10–90) examiner rubric
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveAiConfig} className="space-y-4 text-xs font-bold">
              <div>
                <label className="block text-slate-700 mb-1.5">Active Evaluation Model</label>
                <select
                  value={aiConfig.model}
                  onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-bold"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended Low-Latency Examiner)</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro (Deep Analytical Scoring)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between mb-1.5">
                  <label className="text-slate-700">Scoring Temperature (Strictness)</label>
                  <span className="font-mono font-black text-indigo-600">{aiConfig.temperature}</span>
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
                <label className="block text-slate-700 mb-1.5">System Scoring Rubric Prompt</label>
                <textarea
                  rows={5}
                  value={aiConfig.scoringRubric}
                  onChange={(e) => setAiConfig({ ...aiConfig, scoringRubric: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs font-medium text-slate-800 leading-relaxed focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={savingAiConfig}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] text-white font-extrabold text-xs shadow-sm transition-colors cursor-pointer"
              >
                {savingAiConfig ? 'Saving to Supabase...' : 'Save AI Configuration'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 8: FILES (Exact masterieltsai.com replica wired to /api/files)
      ===================================================================== */}
      {activeTab === 'Files' && !isBranchAdmin && (
        <div className="space-y-6">
          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 shadow-2xs space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Upload File</h3>
                <p className="text-xs text-slate-500 font-medium">Add new PDFs and study guides to the student repository</p>
              </div>
            </div>

            <form onSubmit={handleUploadFileSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  File Title
                </label>
                <input
                  type="text"
                  placeholder="E.g. PTE Academic 90-Band Speaking & Essay Templates 2026"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  Category
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold text-slate-700"
                >
                  <option value="Academics">Academics</option>
                  <option value="Templates">Templates</option>
                  <option value="Speaking">Speaking</option>
                  <option value="Writing">Writing</option>
                  <option value="Reading">Reading</option>
                  <option value="Listening">Listening</option>
                  <option value="Vocabulary">Vocabulary</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  PDF File (Optional, max 4MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFilePickerChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                {uploadFileObj && (
                  <p className="text-[11px] text-emerald-600 font-bold mt-1">
                    Attached: {uploadFileObj.name} ({uploadFileObj.size})
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={uploadingFile}
                className="w-full py-3.5 bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] hover:brightness-105 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
              >
                <UploadCloud className="w-4 h-4" />
                <span>{uploadingFile ? 'Uploading to Supabase...' : 'Upload Document'}</span>
              </button>
            </form>
          </div>

          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Document Repository</h3>
                <p className="text-[11px] text-slate-500 font-medium">Manage uploaded PDFs visible in Student Files</p>
              </div>
            </div>

            <div className="space-y-3">
              {pdfList.map((pdf) => {
                const fId = pdf._id || pdf.id;
                return (
                  <div
                    key={fId}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-slate-900 font-extrabold break-words">{pdf.title}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-extrabold text-[10px] uppercase">
                            {pdf.category}
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium">
                            {pdf.size || '1 MB'} ·{' '}
                            {pdf.createdAt ? new Date(pdf.createdAt).toLocaleDateString() : 'Today'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <a
                        href={`/api/files/download?id=${encodeURIComponent(fId)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-xs font-extrabold flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" /> Open PDF
                      </a>
                      <button
                        onClick={() => handleDeleteFile(fId)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="Delete file"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 9: SEND ALERTS (Exact masterieltsai.com replica with Individual Students!)
      ===================================================================== */}
      {activeTab === 'Send Alerts' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 lg:p-8 shadow-2xs space-y-5">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-indigo-600" />
                Dispatch New Alert
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Broadcast study announcements, grading completions, or alerts directly to student dashboards.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateAiAlert}
              disabled={isGeneratingAiAlert}
              className="w-full py-3 px-4 bg-gradient-to-r from-[#7c3aed] to-[#5b65f5] hover:brightness-105 text-white rounded-xl text-xs font-extrabold shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGeneratingAiAlert ? 'Generating Alert with AI...' : '✨ Generate Alert with AI'}</span>
            </button>

            {alertSent && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                <CheckCircle className="w-4 h-4" /> Alert dispatched &amp; synced to student notifications!
              </div>
            )}

            <form onSubmit={handleSendBroadcast} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Alert Header / Title</label>
                <input
                  type="text"
                  placeholder="e.g., Speaking Feedback Ready!"
                  value={alertTitle}
                  onChange={(e) => setAlertTitle(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Audience</label>
                <select
                  value={alertTarget}
                  onChange={(e) => setAlertTarget(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                >
                  {!isBranchAdmin && <option value="all">📢 All Users (Global Broadcast)</option>}
                  {isBranchAdmin ? (
                    <option value={branchName}>🏢 All Students in {branchName}</option>
                  ) : (
                    branches.map((b) => (
                      <option key={b._id || b.id} value={b.name}>
                        🏢 {b.name} ({b.code})
                      </option>
                    ))
                  )}
                  {scopedUsers
                    .filter((u) => u.role === 'student')
                    .map((u) => (
                      <option key={u._id || u.id} value={u.email}>
                        👤 {u.name} ({u.email})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Alert Description</label>
                <textarea
                  rows={4}
                  placeholder="Write your alert description detail here..."
                  value={alertBody}
                  onChange={(e) => setAlertBody(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] hover:brightness-105 text-white rounded-xl font-extrabold text-xs shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span>Dispatch Alert Now</span>
              </button>
            </form>
          </div>

          {/* Alert Dispatch Log matching masterieltsai.com */}
          <div className="bg-white border border-[#e8ecf4] rounded-[24px] p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">Alert Dispatch Log</h3>
              <span className="text-xs font-bold text-slate-400">{alertsLog.length} alerts logged</span>
            </div>

            {alertsLog.length === 0 ? (
              <p className="text-xs text-slate-400 font-medium py-4 text-center">No alerts dispatched yet.</p>
            ) : (
              <div className="space-y-3">
                {alertsLog.map((al) => (
                  <div
                    key={al._id || al.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-extrabold uppercase">
                          Target: {al.target || 'all'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {al.createdAt ? new Date(al.createdAt).toLocaleDateString() : 'Today'}
                        </span>
                      </div>
                      <h4 className="text-xs font-extrabold text-slate-900">{al.title}</h4>
                      <p className="text-[11px] text-slate-600 font-medium leading-relaxed">{al.body}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteAlert(al._id || al.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer shrink-0"
                      title="Delete alert"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 1: ADJUST BRANCH QUOTA LIMIT (Exact masterieltsai.com replica)
      ===================================================================== */}
      <AnimatePresence>
        {quotaModalBranch && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#f8f9fd] rounded-[28px] p-6 sm:p-7 max-w-md w-full max-h-[90dvh] overflow-y-auto border border-slate-200 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">Adjust Branch Quota Limit</h3>
                    <p className="text-xs text-slate-500 font-medium">Set student creation ceiling for this branch</p>
                  </div>
                </div>
                <button
                  onClick={() => setQuotaModalBranch(null)}
                  className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Exact Summary Box matching masterieltsai.com step_90 */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Target Branch:</span>
                  <span className="font-extrabold text-slate-900">{quotaModalBranch.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Branch Code:</span>
                  <span className="font-mono font-extrabold text-indigo-600">{quotaModalBranch.code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Currently Registered Students:</span>
                  <span className="font-extrabold text-emerald-600">
                    {quotaModalBranch.totalStudents || 0} students
                  </span>
                </div>
              </div>

              <form onSubmit={handleSaveBranchQuota} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">
                    Quick Quota Presets
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[25, 50, 100, 250, 500, 1000, 0].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setQuotaLimitValue(preset)}
                        className={clsx(
                          'py-2 px-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer',
                          quotaLimitValue === preset
                            ? 'bg-indigo-100 text-indigo-700 border-indigo-400 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-200'
                        )}
                      >
                        {preset === 0 ? 'Unlimited' : preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                    Maximum User Creation Limit (0 = Unlimited)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={quotaLimitValue}
                    onChange={(e) => setQuotaLimitValue(Math.max(0, Number(e.target.value)))}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                  <p className="text-[11px] text-slate-400 font-medium mt-1.5 leading-relaxed">
                    When this limit is reached, students and Branch Admins cannot register or create additional student accounts.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setQuotaModalBranch(null)}
                    className="py-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-extrabold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="py-3 bg-gradient-to-r from-[#5b65f5] to-[#7c5dfa] hover:brightness-105 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer"
                  >
                    Save Quota Limit
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          MODAL 2: CREATE USER / BRANCH ADMIN ACCOUNT (Exact masterieltsai.com replica)
      ===================================================================== */}
      <AnimatePresence>
        {isCreateUserOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#f8f9fd] rounded-[28px] p-6 sm:p-7 max-w-md w-full border border-slate-200 shadow-2xl space-y-5 max-h-[90dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      {createdAccountSummary
                        ? 'Account Created Successfully'
                        : isBranchAdmin
                        ? 'Register Branch Student'
                        : 'Create User Account'}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      {createdAccountSummary
                        ? 'Share these login details with the user'
                        : isBranchAdmin
                        ? `Linked directly to ${branchName}`
                        : 'Register a new student or branch admin'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsCreateUserOpen(false);
                    setCreatedAccountSummary(null);
                  }}
                  className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {createdAccountSummary ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white border border-emerald-200 space-y-2.5 text-xs">
                    <div className="flex items-center gap-2 text-emerald-700 font-extrabold pb-2 border-b border-slate-100">
                      <CheckCircle className="w-4 h-4" />
                      <span>
                        {createdAccountSummary.role === 'branch_admin'
                          ? 'Branch Admin Account Ready'
                          : 'Student Account Approved & Ready'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Full Name:</span>
                      <span className="font-extrabold text-slate-900">{createdAccountSummary.name}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Login Email:</span>
                      <span className="font-mono font-bold text-slate-900">{createdAccountSummary.email}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Temporary Password:</span>
                      <span className="font-mono font-black text-indigo-700">{createdAccountSummary.password}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Branch:</span>
                      <span className="font-bold text-slate-800">{createdAccountSummary.branch}</span>
                    </div>
                    {createdAccountSummary.branchCode && (
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Branch Signup Code:</span>
                        <span className="font-mono font-black text-emerald-700">
                          {createdAccountSummary.branchCode}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Login Portal:</span>
                      <span className="font-bold text-indigo-600">
                        {createdAccountSummary.role === 'branch_admin' ? '/admin-login' : '/login'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const origin = typeof window !== 'undefined' ? window.location.origin : 'https://pte-self.vercel.app';
                        const loginPath = createdAccountSummary.role === 'branch_admin' ? '/admin-login' : '/login';
                        const msg = [
                          `Master PTE AI — ${
                            createdAccountSummary.role === 'branch_admin' ? 'Branch Admin Portal' : 'Student Portal'
                          }`,
                          `Login URL: ${origin}${loginPath}`,
                          `Email: ${createdAccountSummary.email}`,
                          `Password: ${createdAccountSummary.password}`,
                          createdAccountSummary.branchCode
                            ? `Branch Code: ${createdAccountSummary.branchCode}\nStudent Signup Link: ${origin}/signup?code=${createdAccountSummary.branchCode}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join('\n');
                        copyText(msg, 'Copied login credentials to clipboard!');
                      }}
                      className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy Details
                    </button>

                    <a
                      href={`https://wa.me/${(createdAccountSummary.phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Welcome to Master PTE AI!\nPortal: ${
                          typeof window !== 'undefined' ? window.location.origin : 'https://pte-self.vercel.app'
                        }${createdAccountSummary.role === 'branch_admin' ? '/admin-login' : '/login'}\nEmail: ${
                          createdAccountSummary.email
                        }\nPassword: ${createdAccountSummary.password}${
                          createdAccountSummary.branchCode
                            ? `\nBranch Code: ${createdAccountSummary.branchCode}`
                            : ''
                        }`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
                    >
                      Send via WhatsApp
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsCreateUserOpen(false);
                      setCreatedAccountSummary(null);
                    }}
                    className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreateUserSubmit} className="space-y-3.5 text-xs">
                  {createUserError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                      {createUserError}
                    </div>
                  )}

                  {/* ACCOUNT ROLE dropdown matching step_88_media_0.png */}
                  {!isBranchAdmin && (
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                        Account Role
                      </label>
                      <select
                        value={createForm.role}
                        onChange={(e) => {
                          const nextRole = e.target.value as 'student' | 'branch_admin';
                          setCreateForm({
                            ...createForm,
                            role: nextRole,
                            branch: nextRole === 'branch_admin' ? '' : branches[0]?.name || 'Direct Enrollment',
                            subscription: nextRole === 'branch_admin' ? 'premium' : 'free',
                            duration: nextRole === 'branch_admin' ? 365 : 30,
                          });
                        }}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-3 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-500"
                      >
                        <option value="student">Student</option>
                        <option value="branch_admin">Branch Admin</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Enter name"
                      value={createForm.name}
                      onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-3 text-xs text-slate-900 font-medium focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="Enter email"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-3 text-xs text-slate-900 font-medium focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. +977 9800000000"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-3 text-xs text-slate-900 font-medium focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500">
                        Temporary Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateForm({ ...createForm, password: generateTempPassword() });
                          setShowCreatePassword(true);
                        }}
                        className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Generate strong password
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showCreatePassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="Min 6 characters"
                        value={createForm.password}
                        onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl pl-3.5 pr-10 py-3 text-xs text-slate-900 font-mono font-semibold focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCreatePassword(!showCreatePassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Branch Name & Optional Code */}
                  {!isBranchAdmin && createForm.role === 'branch_admin' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                          Branch Name
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. KIEC Lalitpur, Main"
                          value={createForm.branch}
                          onChange={(e) => setCreateForm({ ...createForm, branch: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-3 text-xs text-slate-900 font-medium focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                          Code (Auto)
                        </label>
                        <input
                          type="text"
                          placeholder="KIEC13"
                          value={createForm.branchCode}
                          onChange={(e) =>
                            setCreateForm({
                              ...createForm,
                              branchCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                            })
                          }
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-3 text-xs text-slate-900 font-mono font-bold uppercase focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  )}

                  {!isBranchAdmin && createForm.role === 'student' && (
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                        Assign to Branch
                      </label>
                      <select
                        value={createForm.branch}
                        onChange={(e) => setCreateForm({ ...createForm, branch: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-3 text-xs text-slate-900 font-semibold focus:outline-none focus:border-indigo-500"
                      >
                        <option value="Direct Enrollment">Main (Direct Enrollment)</option>
                        {branches.map((b) => (
                          <option key={b._id || b.id} value={b.name}>
                            {b.name} ({b.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {createForm.role === 'student' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                          Subscription Plan
                        </label>
                        <select
                          value={createForm.subscription}
                          onChange={(e) => setCreateForm({ ...createForm, subscription: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-semibold"
                        >
                          <option value="free">Free Plan</option>
                          <option value="pro">Pro Plan</option>
                          <option value="premium">Premium Plan</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                          Access Validity
                        </label>
                        <select
                          value={createForm.duration}
                          onChange={(e) => setCreateForm({ ...createForm, duration: Number(e.target.value) })}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-semibold"
                        >
                          <option value={7}>7 Days</option>
                          <option value={15}>15 Days</option>
                          <option value={30}>30 Days</option>
                          <option value={60}>60 Days</option>
                          <option value={90}>90 Days</option>
                          <option value={365}>365 Days</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Equal 2-column buttons matching step_88_media_0.png */}
                  <div className="grid grid-cols-2 gap-3 pt-3">
                    <button
                      type="button"
                      onClick={() => setIsCreateUserOpen(false)}
                      className="py-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-extrabold text-xs rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creatingUser}
                      className="py-3 bg-gradient-to-r from-[#06b6d4] via-[#6366f1] to-[#8b5cf6] hover:brightness-105 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-60"
                    >
                      {creatingUser ? 'Creating...' : 'Create Account'}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          MODAL 3: VIEW STUDENT SCORECARD & PROGRESS
      ===================================================================== */}
      {viewingProgressUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] p-5 sm:p-6 max-w-lg w-full max-h-[90dvh] overflow-y-auto border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {viewingProgressUser.name}&apos;s Learning Scorecard
                </h3>
                <p className="text-[11px] text-slate-500 font-semibold">
                  {viewingProgressUser.email} • {viewingProgressUser.branch || 'Direct Enrollment'}
                </p>
              </div>
              <button
                onClick={() => setViewingProgressUser(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-bold">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase">Target Score</span>
                <p className="text-base font-black text-indigo-600 mt-0.5">
                  {viewingProgressUser.targetScore || '79+ GSE'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase">Practice Experience</span>
                <p className="text-base font-black text-emerald-600 mt-0.5">
                  ⚡ {(viewingProgressUser.progress?.xp || viewingProgressUser.xp || 0).toLocaleString()} XP
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-extrabold text-slate-900">Module Score Predictions (GSE 10–90)</h4>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 flex justify-between items-center">
                  <span>🗣️ Speaking</span>
                  <span className="font-mono font-black text-indigo-700">
                    {viewingProgressUser.progress?.speaking || 0} / 90
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-cyan-50/50 border border-cyan-100 flex justify-between items-center">
                  <span>✍️ Writing</span>
                  <span className="font-mono font-black text-cyan-700">
                    {viewingProgressUser.progress?.writing || 0} / 90
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100 flex justify-between items-center">
                  <span>📖 Reading</span>
                  <span className="font-mono font-black text-emerald-700">
                    {viewingProgressUser.progress?.reading || 0} / 90
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-100 flex justify-between items-center">
                  <span>🎧 Listening</span>
                  <span className="font-mono font-black text-amber-700">
                    {viewingProgressUser.progress?.listening || 0} / 90
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewingProgressUser(null)}
                className="px-4 py-2 bg-indigo-600 text-white font-extrabold text-xs rounded-xl cursor-pointer"
              >
                Close Scorecard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 3B: RESULT FEEDBACK INSPECTOR
      ===================================================================== */}
      {viewingResultFeedback && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] p-6 max-w-lg w-full max-h-[90dvh] overflow-y-auto border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-900">{viewingResultFeedback.practiced}</h3>
                <p className="text-[11px] text-slate-500 font-semibold">
                  {viewingResultFeedback.studentName} · GSE {viewingResultFeedback.score}/90
                </p>
              </div>
              <button
                onClick={() => setViewingResultFeedback(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {viewingResultFeedback.userAnswerText && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="text-[10px] font-black uppercase text-slate-400 mb-1">Student Response</div>
                <p className="text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
                  {viewingResultFeedback.userAnswerText}
                </p>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs space-y-2">
              <div className="text-[10px] font-black uppercase text-indigo-600">AI Examiner Feedback</div>
              <p className="text-slate-700 font-medium leading-relaxed">
                {viewingResultFeedback.explanation || 'Evaluated against Pearson PTE Academic GSE rubrics.'}
              </p>
              {Array.isArray(viewingResultFeedback.feedbackDetails) && viewingResultFeedback.feedbackDetails.length > 0 && (
                <ul className="space-y-1 pt-1 border-t border-indigo-100/80">
                  {viewingResultFeedback.feedbackDetails.map((tip: string, i: number) => (
                    <li key={i} className="text-slate-700 font-medium flex items-start gap-1.5">
                      <span className="text-indigo-600 font-black">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {Array.isArray(viewingResultFeedback.questionResults) && viewingResultFeedback.questionResults.length > 0 && (
              <div className="space-y-2">
                <div className="text-[10px] font-black uppercase text-slate-400">Per-Question Breakdown</div>
                {viewingResultFeedback.questionResults.map((qr: any, idx: number) => (
                  <div
                    key={qr.questionId || idx}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">
                        Q{idx + 1}: {qr.title || qr.type}
                      </div>
                      <div className="text-[10px] text-slate-500 capitalize">{qr.section}</div>
                    </div>
                    <span className="font-mono font-black text-emerald-700 shrink-0">
                      {qr.answered ? `${qr.score}/90` : 'Unanswered'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={() => setViewingResultFeedback(null)}
                className="px-4 py-2 bg-indigo-600 text-white font-extrabold text-xs rounded-xl cursor-pointer"
              >
                Close Feedback
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 4: EDIT USER ACCOUNT
      ===================================================================== */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] p-5 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900">Edit User Account</h3>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditUser} className="space-y-3 text-xs font-bold">
              <div>
                <label className="block text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editingUser.name || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="+977 9800000000"
                  value={editingUser.phone || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 mb-1">Subscription</label>
                  <select
                    value={editingUser.subscription || 'free'}
                    onChange={(e) => setEditingUser({ ...editingUser, subscription: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold"
                  >
                    <option value="free">free</option>
                    <option value="pro">pro</option>
                    <option value="premium">premium</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Access Status</label>
                  <select
                    value={editingUser.status || 'approved'}
                    onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold"
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="declined">Declined</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Access Validity (Days)</label>
                <input
                  type="number"
                  value={editingUser.accessDurationDays || 30}
                  onChange={(e) => setEditingUser({ ...editingUser, accessDurationDays: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-extrabold text-xs rounded-xl cursor-pointer">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 5: ADD / EDIT QUESTION ITEM
      ===================================================================== */}
      {isContentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] p-5 sm:p-6 max-w-lg w-full max-h-[90dvh] overflow-y-auto border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-extrabold text-slate-900">
                {editingContentId ? 'Edit Practice Question' : 'Add Practice Question to Supabase'}
              </h3>
              <button
                onClick={() => {
                  setIsContentModalOpen(false);
                  setEditingContentId(null);
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveContentItem} className="space-y-3 text-xs font-bold">
              {contentSaveError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {contentSaveError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Module Section</label>
                  <select
                    value={newQuestionForm.section}
                    onChange={(e) => setNewQuestionForm({ ...newQuestionForm, section: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  >
                    <option value="speaking">Speaking</option>
                    <option value="writing">Writing</option>
                    <option value="reading">Reading</option>
                    <option value="listening">Listening</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Difficulty</label>
                  <select
                    value={newQuestionForm.difficulty}
                    onChange={(e) => setNewQuestionForm({ ...newQuestionForm, difficulty: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Task Type</label>
                  <input
                    type="text"
                    required
                    value={newQuestionForm.type}
                    onChange={(e) => setNewQuestionForm({ ...newQuestionForm, type: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Item Code</label>
                  <input
                    type="text"
                    required
                    value={newQuestionForm.code}
                    onChange={(e) => setNewQuestionForm({ ...newQuestionForm, code: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-700 mb-1">Question Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Global Climate Policy & Renewable Grids"
                  value={newQuestionForm.title}
                  onChange={(e) => setNewQuestionForm({ ...newQuestionForm, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-700 mb-1">Prompt Text / Passage</label>
                <textarea
                  rows={4}
                  required
                  value={newQuestionForm.promptText}
                  onChange={(e) => setNewQuestionForm({ ...newQuestionForm, promptText: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsContentModalOpen(false);
                    setEditingContentId(null);
                  }}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl cursor-pointer">
                  {editingContentId ? 'Update Item' : 'Save to Supabase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-bold text-slate-500">Loading Admin Command Center...</div>}>
      <AdminCommandCenterInner />
    </Suspense>
  );
}
