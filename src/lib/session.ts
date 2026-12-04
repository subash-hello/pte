/**
 * Client-side session management utilities.
 * Isolates Admin sessions from Student sessions so signing into /admin in one tab
 * NEVER hijacks or overwrites a student's active session in another tab.
 */

const ADMIN_TOKEN_KEY = 'pte_admin_auth_token';
const ADMIN_USER_KEY = 'pte_admin_user_session';
const STUDENT_TOKEN_KEY = 'pte_student_auth_token';
const STUDENT_USER_KEY = 'pte_student_user_session';

// Legacy keys (cleaned up / migrated safely)
const LEGACY_TOKEN_KEY = 'pte_auth_token';
const LEGACY_USER_KEY = 'pte_user_session';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'student' | 'branch_admin' | 'super_admin';
  status: 'pending' | 'approved' | 'declined';
  branch: string;
  pteGoal: number;
  subscription: string;
  accessDurationDays: number;
  approvedAt: string | null;
  xp: number;
  streak: number;
  level: number;
  lastLoginAt: string | null;
  createdAt: string;
}

function isAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname || '';
  return path.startsWith('/admin');
}

function readJsonUser(key: string): SessionUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Store authentication session (token + user data) into role-isolated storage keys.
 */
export function setSession(token: string, user: SessionUser): void {
  if (typeof window === 'undefined') return;
  const isAdm = user.role === 'super_admin' || user.role === 'branch_admin';
  if (isAdm) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.setItem(STUDENT_TOKEN_KEY, token);
    localStorage.setItem(STUDENT_USER_KEY, JSON.stringify(user));
  }
  // Remove legacy shared keys so they can never cause cross-role bleed
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_USER_KEY);
}

/**
 * Get stored JWT token for the current portal scope (/admin vs student /dashboard).
 */
export function getToken(): string | null {
  if (typeof window === 'undefined') return null;

  if (isAdminRoute()) {
    const adminTok = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (adminTok) return adminTok;
    const legacyUser = readJsonUser(LEGACY_USER_KEY);
    if (legacyUser && (legacyUser.role === 'super_admin' || legacyUser.role === 'branch_admin')) {
      return localStorage.getItem(LEGACY_TOKEN_KEY);
    }
    return null;
  }

  // Student / public portal routes: always prefer student session first
  const studentTok = localStorage.getItem(STUDENT_TOKEN_KEY);
  if (studentTok) return studentTok;

  // Fallback to admin token ONLY when no student is logged in (allows admin to preview /dashboard)
  const adminTok = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (adminTok) return adminTok;

  return localStorage.getItem(LEGACY_TOKEN_KEY);
}

/**
 * Get stored user data for the current portal scope (/admin vs student /dashboard).
 */
export function getUser(): SessionUser | null {
  if (typeof window === 'undefined') return null;

  if (isAdminRoute()) {
    const adminUser = readJsonUser(ADMIN_USER_KEY);
    if (adminUser) return adminUser;
    const legacyUser = readJsonUser(LEGACY_USER_KEY);
    if (legacyUser && (legacyUser.role === 'super_admin' || legacyUser.role === 'branch_admin')) {
      return legacyUser;
    }
    return null;
  }

  const studentUser = readJsonUser(STUDENT_USER_KEY);
  if (studentUser) return studentUser;

  const adminUser = readJsonUser(ADMIN_USER_KEY);
  if (adminUser) return adminUser;

  return readJsonUser(LEGACY_USER_KEY);
}

/**
 * Get stored session (token + user)
 */
export function getSession(): { token: string; user: SessionUser } | null {
  const token = getToken();
  const user = getUser();
  if (!token || !user) return null;
  return { token, user };
}

/**
 * Clear session for the active portal scope (logout in admin does NOT log out a student tab, and vice versa).
 */
export function clearSession(): void {
  if (typeof window === 'undefined') return;
  if (isAdminRoute()) {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
  } else {
    localStorage.removeItem(STUDENT_TOKEN_KEY);
    localStorage.removeItem(STUDENT_USER_KEY);
    // If no student session existed and user was an admin previewing /dashboard, clear admin too
    if (!localStorage.getItem(STUDENT_TOKEN_KEY)) {
      const legacy = readJsonUser(LEGACY_USER_KEY);
      if (legacy?.role === 'student') {
        localStorage.removeItem(LEGACY_TOKEN_KEY);
        localStorage.removeItem(LEGACY_USER_KEY);
      }
    }
  }
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_USER_KEY);
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return !!getToken() && !!getUser();
}

/**
 * Check if user has admin access
 */
export function isAdmin(): boolean {
  const user = getUser();
  return !!user && (user.role === 'super_admin' || user.role === 'branch_admin');
}

/**
 * Check if user is super admin
 */
export function isSuperAdmin(): boolean {
  const user = getUser();
  return !!user && user.role === 'super_admin';
}

/**
 * Authenticated fetch wrapper — automatically injects Authorization: Bearer <token> header.
 * Use this for ALL API calls that require authentication.
 */
export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(url, {
    ...options,
    headers,
  });
}
