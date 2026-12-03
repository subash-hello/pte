import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminAuth, sanitizeUser } from '@/lib/auth';
import { supabaseAuthAdapter } from '@/server/services/supabaseAuthAdapter';

function generateAutoBranchCode(branchName: string): string {
  const prefix =
    branchName
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase()
      .slice(0, 4) || 'BRCH';
  return `${prefix}${Math.floor(10 + Math.random() * 89)}`;
}

export async function GET(request: NextRequest) {
  const adminUser = await verifyAdminAuth(request);
  if (!adminUser) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const role = searchParams.get('role') || undefined;
  const status = searchParams.get('status') || undefined;
  const search = searchParams.get('search') || undefined;
  const branch = adminUser.role === 'branch_admin' ? adminUser.branch : searchParams.get('branch') || undefined;

  try {
    const supaUsers = await supabaseAuthAdapter.listUsers({
      role,
      status,
      branch,
      search,
    });

    return NextResponse.json({
      success: true,
      users: supaUsers.map((u) => sanitizeUser(u)),
      source: 'supabase',
    });
  } catch (err: any) {
    const { fallbackDb } = await import('@/lib/fallbackDb');
    let fbUsers = fallbackDb.getUsers();

    if (adminUser.role === 'branch_admin') {
      fbUsers = fbUsers.filter((u) =>
        (u.branch || '').toLowerCase().includes((adminUser.branch || '').toLowerCase())
      );
    }
    if (role && role !== 'All') {
      fbUsers = fbUsers.filter((u) => u.role === role);
    }
    if (status && status !== 'All') {
      fbUsers = fbUsers.filter((u) => u.status === status);
    }
    if (search) {
      const q = search.toLowerCase();
      fbUsers = fbUsers.filter(
        (u) =>
          (u.name || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.phone || '').includes(q)
      );
    }

    return NextResponse.json({
      success: true,
      users: fbUsers.map((u) => sanitizeUser(u)),
    });
  }
}

export async function POST(request: NextRequest) {
  const adminUser = await verifyAdminAuth(request);
  if (!adminUser) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    let {
      name,
      email,
      phone,
      password,
      role,
      branch,
      branchCode,
      status,
      targetScore,
      accessDurationDays,
      subscription,
      userLimit,
    } = body;

    if (!name || !email) {
      return NextResponse.json(
        { success: false, message: 'Full Name and Email Address are required.' },
        { status: 400 }
      );
    }

    if (adminUser.role === 'branch_admin') {
      branch = adminUser.branch;
      branchCode = adminUser.branchCode || branchCode || '';
      role = 'student';
    }

    const finalRole = (role || 'student') as 'student' | 'branch_admin';
    const cleanBranchName = (branch || 'Direct Enrollment').trim();
    let cleanBranchCode = branchCode ? String(branchCode).toUpperCase().replace(/[^A-Z0-9]/g, '') : '';

    const { supabaseStore, INITIAL_BRANCHES } = await import('@/server/db/supabaseStore');
    const branches = await supabaseStore.getCollection<any>('branches');
    const allBranches = branches.length ? branches : INITIAL_BRANCHES;

    // Match existing branch if any
    const matchedBranch = allBranches.find(
      (b: any) =>
        (b.name || '').toLowerCase() === cleanBranchName.toLowerCase() ||
        (cleanBranchCode && (b.code || '').toUpperCase() === cleanBranchCode)
    );

    // Check Branch Quota Limit when creating a student
    if (finalRole === 'student' && matchedBranch) {
      cleanBranchCode = matchedBranch.code || cleanBranchCode;
      const limit = Number(matchedBranch.userLimit) || 0;
      if (limit > 0) {
        const existingStudents = await supabaseAuthAdapter.listUsers({ branch: matchedBranch.name });
        const count = existingStudents.filter((u) => u.role === 'student').length;
        if (count >= limit) {
          return NextResponse.json(
            {
              success: false,
              message: `Quota Limit Reached: Branch "${matchedBranch.name}" has reached its maximum student limit (${count}/${limit}). Ask Super Admin to increase the branch quota.`,
            },
            { status: 403 }
          );
        }
      }
    }

    // Generate branchCode BEFORE signUp() so both Branch Admin user and branches.json have the EXACT same code!
    if (finalRole === 'branch_admin') {
      if (matchedBranch) {
        cleanBranchCode = matchedBranch.code || cleanBranchCode || generateAutoBranchCode(cleanBranchName);
      } else if (!cleanBranchCode) {
        cleanBranchCode = generateAutoBranchCode(cleanBranchName);
      }
    }

    const assignedStatus = status || 'approved';
    const assignedPassword = password && String(password).trim().length >= 6 ? String(password).trim() : 'pte123456';

    const supaUser = await supabaseAuthAdapter.signUp({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: assignedPassword,
      phone: phone ? String(phone).trim() : '',
      role: finalRole,
      branch: matchedBranch ? matchedBranch.name : cleanBranchName,
      branchCode: cleanBranchCode,
      status: assignedStatus,
      targetScore: targetScore || '79+ (GSE 79)',
      accessDurationDays: Number(accessDurationDays) || (finalRole === 'branch_admin' ? 365 : 30),
      subscription: subscription || (finalRole === 'branch_admin' ? 'premium' : 'free'),
    });

    if (supaUser.success && supaUser.user) {
      await supabaseStore.insertItem('users', supaUser.user).catch(() => {});

      // Ensure branch record exists or is updated with this Branch Admin
      if (finalRole === 'branch_admin' && cleanBranchName) {
        if (!matchedBranch) {
          await supabaseStore
            .insertItem('branches', {
              _id: `b_${Date.now()}`,
              name: cleanBranchName,
              code: cleanBranchCode,
              location: cleanBranchName,
              adminId: supaUser.user.id,
              adminName: name.trim(),
              adminEmail: email.toLowerCase().trim(),
              adminPhone: phone ? String(phone).trim() : '',
              status: 'active',
              userLimit: userLimit !== undefined ? Number(userLimit) : 0,
              studentCapacity: Number(userLimit) || 100,
            })
            .catch(() => {});
        } else {
          await supabaseStore
            .updateItem('branches', matchedBranch._id || matchedBranch.id, {
              adminId: supaUser.user.id,
              adminName: name.trim(),
              adminEmail: email.toLowerCase().trim(),
              adminPhone: phone ? String(phone).trim() : matchedBranch.adminPhone || '',
              code: cleanBranchCode,
            })
            .catch(() => {});
        }
      }

      return NextResponse.json(
        {
          success: true,
          user: sanitizeUser(supaUser.user),
          branchCode: cleanBranchCode,
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      { success: false, message: supaUser.error || 'Failed to create user in Supabase' },
      { status: 409 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
