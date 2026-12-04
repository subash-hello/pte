import { NextRequest, NextResponse } from 'next/server';
import { supabaseAuthAdapter } from '@/server/services/supabaseAuthAdapter';
import { generateToken, sanitizeUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Please provide both email and password.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Direct, fast Supabase Auth sign-in (no slow 10-20s MongoDB fallback timeout)
    const supaResult = await supabaseAuthAdapter.signIn(normalizedEmail, password);
    if (!supaResult.success || !supaResult.user) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid credentials. Please verify your email and password.',
        },
        { status: 401 }
      );
    }

    const user = supaResult.user;
    const nextVersion = (user.tokenVersion || 0) + 1;
    const nowIso = new Date().toISOString();

    // Await tokenVersion persistence BEFORE issuing JWT so immediate /api/auth/me never sees stale tokenVersion (fixes 3-5x login bounce)
    const updatedUser = await supabaseAuthAdapter
      .updateUser(user.id, {
        tokenVersion: nextVersion,
        lastActive: nowIso,
        lastLoginAt: nowIso,
      })
      .catch(() => null);

    // If update failed for any reason, keep the existing persisted tokenVersion so JWT always matches Supabase
    user.tokenVersion = updatedUser ? nextVersion : (user.tokenVersion || 0);
    user.lastActive = nowIso;

    const token = generateToken(user);

    if (user.status === 'declined') {
      return NextResponse.json(
        {
          success: false,
          message: 'Your registration request was declined by campus administration.',
          status: 'declined',
          token,
          user: sanitizeUser(user),
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        token,
        user: sanitizeUser(user),
        authProvider: 'supabase',
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal authentication error' },
      { status: 500 }
    );
  }
}
