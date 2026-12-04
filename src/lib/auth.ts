import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import { connectToDatabase } from './mongodb';
import User, { IUser } from '../models/User';
import { supabaseAuthAdapter } from '@/server/services/supabaseAuthAdapter';

const JWT_SECRET = process.env.JWT_SECRET || 'pte-master-ai-production-jwt-secret-2026-x9k4m7qz';
const JWT_EXPIRES_IN = '7d';

export interface JWTPayload {
  id: string;
  role: string;
  tokenVersion: number;
}

/**
 * Generate a signed JWT token for a user
 */
export function generateToken(user: any): string {
  const userId = user.id || (user._id ? user._id.toString() : '');
  const payload: JWTPayload = {
    id: userId,
    role: user.role || 'student',
    tokenVersion: user.tokenVersion !== undefined ? user.tokenVersion : 1,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify JWT token and return decoded payload
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

/**
 * Extract JWT token from request headers
 * Supports: Authorization: Bearer <token> and X-App-Token: <token>
 */
export function extractToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('Authorization') || request.headers.get('X-App-Token') || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.replace('Bearer ', '');
  }
  return authHeader || null;
}

/**
 * Full authentication verification:
 * 1. Extract token from request
 * 2. Verify JWT signature
 * 3. Fetch user from Supabase Auth primary, then MongoDB fallback
 * 4. Enforce tokenVersion (single-device sessions)
 * 5. Check account status
 */
export async function verifyAuth(request: NextRequest): Promise<any | null> {
  const token = extractToken(request);
  if (!token) return null;

  const decoded = verifyToken(token);
  if (!decoded) return null;

  try {
    // 1. Primary Check: Supabase Auth
    const supaUser = await supabaseAuthAdapter.getUserById(decoded.id);
    if (supaUser) {
      if (decoded.tokenVersion !== undefined && supaUser.tokenVersion !== undefined && supaUser.tokenVersion !== decoded.tokenVersion) {
        return null; // Expired by newer login on another device
      }
      return supaUser;
    }

    // 2. Secondary Check: MongoDB
    const db = await connectToDatabase();
    if (db) {
      const user = await User.findById(decoded.id).select('-password');
      if (user) {
        if (decoded.tokenVersion !== undefined && user.tokenVersion !== decoded.tokenVersion) {
          return null;
        }
        return user;
      }
    }

    // 3. Fallback Database
    const fbUser = (await import('./fallbackDb')).fallbackDb.findById(decoded.id);
    if (fbUser) {
      if (decoded.tokenVersion !== undefined && fbUser.tokenVersion !== decoded.tokenVersion) {
        return null;
      }
      return fbUser;
    }

    return null;
  } catch (error) {
    console.error('Auth verification error:', error);
    const fbUser = (await import('./fallbackDb')).fallbackDb.findById(decoded.id);
    return fbUser || null;
  }
}

/**
 * Verify auth AND require approval status for student accounts.
 * Admins (super_admin, branch_admin) are always permitted; students must have status === 'approved'.
 */
export async function verifyApprovedAuth(
  request: NextRequest
): Promise<{ user?: any; errorStatus?: 401 | 403; errorMessage?: string }> {
  const user = await verifyAuth(request);
  if (!user) {
    return { errorStatus: 401, errorMessage: 'Unauthorized. Please sign in.' };
  }
  if (user.role === 'student' && user.status !== 'approved') {
    return {
      errorStatus: 403,
      errorMessage:
        user.status === 'declined'
          ? 'Your account authorization was declined. Please contact administration.'
          : 'Your account is pending administrator approval. Access is restricted until approved.',
    };
  }
  return { user };
}

/**
 * Verify auth and require admin or branch_admin role
 */
export async function verifyAdminAuth(request: NextRequest): Promise<any | null> {
  const user = await verifyAuth(request);
  if (!user) return null;
  if (user.role !== 'super_admin' && user.role !== 'branch_admin') return null;
  return user;
}

/**
 * Verify auth and require super_admin role only
 */
export async function verifySuperAdminAuth(request: NextRequest): Promise<any | null> {
  const user = await verifyAuth(request);
  if (!user) return null;
  if (user.role !== 'super_admin') return null;
  return user;
}

/**
 * Sanitize user object for client response (remove sensitive fields)
 */
export function sanitizeUser(user: any) {
  const userId = user.id || (user._id ? user._id.toString() : '');
  return {
    _id: userId,
    id: userId,
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    role: user.role || 'student',
    status: user.status || 'pending',
    branch: user.branch || 'Kathmandu Central Campus',
    pteGoal: user.pteGoal || 79,
    targetScore: user.targetScore || `${user.pteGoal || 79}+ (GSE ${user.pteGoal || 79})`,
    subscription: user.subscription || 'premium',
    accessDurationDays: user.accessDurationDays || 365,
    approvedAt: user.approvedAt || null,
    xp: Number(user.xp) || 0,
    streak: Number(user.streak) || 0,
    level: Number(user.level) || 1,
    progress: user.progress || {
      completedCount: 0,
      xp: Number(user.xp) || 0,
      streak: Number(user.streak) || 0,
      speaking: 0,
      writing: 0,
      reading: 0,
      listening: 0,
    },
    lastLoginAt: user.lastLoginAt || user.lastActive || null,
    createdAt: user.createdAt || new Date().toISOString(),
    updatedAt: user.updatedAt || new Date().toISOString(),
  };
}

export const extractUserFromRequest = verifyAuth;
export default verifyAuth;
