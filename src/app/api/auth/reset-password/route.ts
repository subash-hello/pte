import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message: 'Please use the password reset link sent to your email inbox.',
    },
    { status: 410 }
  );
}
