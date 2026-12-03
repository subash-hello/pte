import { NextRequest, NextResponse } from 'next/server';
import { supabaseStore, INITIAL_BRANCHES } from '@/server/db/supabaseStore';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawCode = (searchParams.get('code') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

  if (!rawCode || rawCode.length < 2) {
    return NextResponse.json({ success: false, found: false, message: 'Invalid branch code' }, { status: 400 });
  }

  try {
    const branches = await supabaseStore.getCollection<any>('branches');
    const allBranches = branches.length ? branches : INITIAL_BRANCHES;
    const matched = allBranches.find(
      (b: any) =>
        (b.code || '').toUpperCase() === rawCode ||
        (b.name || '').toLowerCase() === rawCode.toLowerCase()
    );

    if (!matched) {
      return NextResponse.json({ success: true, found: false });
    }

    return NextResponse.json({
      success: true,
      found: true,
      branch: {
        name: matched.name,
        code: matched.code,
        location: matched.location || '',
      },
    });
  } catch {
    return NextResponse.json({ success: true, found: false });
  }
}
