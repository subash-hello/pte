import { NextRequest, NextResponse } from 'next/server';
import { supabaseClient } from '@/server/db/supabase';

const GENERIC_RESET_MESSAGE =
  'If an account exists for that email address, a password reset link has been sent to your inbox.';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const origin =
      request.headers.get('origin') ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'https://pte-self.vercel.app';

    // Send reset link via Supabase Auth inbox only; never reveal whether the email exists or return any code
    try {
      await supabaseClient.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${origin}/login`,
      });
    } catch {
      // Intentionally swallow to guarantee identical response for known and unknown emails
    }

    return NextResponse.json(
      {
        success: true,
        message: GENERIC_RESET_MESSAGE,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        success: true,
        message: GENERIC_RESET_MESSAGE,
      },
      { status: 200 }
    );
  }
}
