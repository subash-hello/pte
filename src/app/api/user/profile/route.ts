import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth, sanitizeUser } from '@/lib/auth';
import { supabaseAuthAdapter } from '@/server/services/supabaseAuthAdapter';
import { supabaseStore, INITIAL_BRANCHES } from '@/server/db/supabaseStore';

export async function GET(request: NextRequest) {
  const user = await verifyAuth(request);
  if (!user) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ success: true, user: sanitizeUser(user) });
}

export async function PUT(request: NextRequest) {
  const authUser = await verifyAuth(request);
  if (!authUser) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      name,
      phone,
      targetScore,
      pteGoal,
      examDate,
      branchCode,
      currentPassword,
      newPassword,
      preferences,
    } = body;

    const userId = authUser.id || authUser._id;
    const updates: Record<string, any> = {};

    if (typeof name === 'string' && name.trim()) updates.name = name.trim();
    if (typeof phone === 'string') updates.phone = phone.trim();
    if (typeof targetScore === 'string' && targetScore.trim()) updates.targetScore = targetScore.trim();
    if (pteGoal !== undefined && !isNaN(Number(pteGoal))) updates.pteGoal = Number(pteGoal);
    if (typeof examDate === 'string') updates.examDate = examDate;
    if (preferences && typeof preferences === 'object') {
      updates.preferences = { ...(authUser.preferences || {}), ...preferences };
    }

    // Optional: allow a student to link a consultancy branch code
    if (typeof branchCode === 'string' && branchCode.trim() && authUser.role === 'student') {
      const cleanCode = branchCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const branches = await supabaseStore.getCollection<any>('branches');
      const allBranches = branches.length ? branches : INITIAL_BRANCHES;
      const matched = allBranches.find((b: any) => (b.code || '').toUpperCase() === cleanCode);
      if (matched) {
        updates.branch = matched.name;
        updates.branchCode = matched.code;
      } else {
        return NextResponse.json(
          { success: false, message: `Branch code "${cleanCode}" was not found. Please check with your consultancy.` },
          { status: 404 }
        );
      }
    }

    // Optional: Change password with current password verification
    if (newPassword) {
      if (String(newPassword).length < 6) {
        return NextResponse.json(
          { success: false, message: 'New password must be at least 6 characters long.' },
          { status: 400 }
        );
      }
      if (currentPassword) {
        const verifyRes = await supabaseAuthAdapter.signIn(authUser.email, String(currentPassword));
        if (!verifyRes.success) {
          return NextResponse.json(
            { success: false, message: 'Current password is incorrect.' },
            { status: 403 }
          );
        }
      }
      updates.password = String(newPassword);
    }

    const updated = await supabaseAuthAdapter.updateUser(userId, updates);
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Failed to update profile in Supabase.' }, { status: 500 });
    }

    await supabaseStore.updateItem('users', userId, updated).catch(() => {});

    return NextResponse.json({
      success: true,
      user: sanitizeUser(updated),
      message: newPassword ? 'Password updated successfully!' : 'Profile saved successfully!',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Server error' }, { status: 500 });
  }
}
