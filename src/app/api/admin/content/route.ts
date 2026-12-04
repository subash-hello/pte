import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminAuth } from '@/lib/auth';
import { supabaseStore, INITIAL_QUESTION_ITEMS } from '@/server/db/supabaseStore';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const section = searchParams.get('section');
  const type = searchParams.get('type');
  const search = searchParams.get('search');

  try {
    let results = await supabaseStore.getCollection<any>('question_items');
    if (!results || results.length === 0) {
      results = [...INITIAL_QUESTION_ITEMS];
    }

    if (section && section !== 'all') {
      results = results.filter((q) => (q.section || '').toLowerCase() === section.toLowerCase());
    }
    if (type) {
      results = results.filter((q) => (q.type || '').toLowerCase().includes(type.toLowerCase()));
    }
    if (search) {
      const s = search.toLowerCase();
      results = results.filter(
        (q) =>
          (q.title || '').toLowerCase().includes(s) ||
          (q.code || '').toLowerCase().includes(s)
      );
    }

    return NextResponse.json({ success: true, items: results, questions: results });
  } catch {
    return NextResponse.json({ success: true, items: INITIAL_QUESTION_ITEMS, questions: INITIAL_QUESTION_ITEMS });
  }
}

export async function POST(request: NextRequest) {
  const adminUser = await verifyAdminAuth(request);
  if (!adminUser) {
    return NextResponse.json({ success: false, message: 'Unauthorized: Admin access required.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      code,
      section,
      type,
      title,
      difficulty,
      promptText,
      referenceAnswer,
      keywords,
      options,
      audioUrl,
      imageUrl,
    } = body;

    // P1 #8 & #9: Block publishing incomplete items with clear validation errors
    if (!section || !type || !title || !String(title).trim()) {
      return NextResponse.json(
        { success: false, message: 'Section, Task Type, and Question Title are required.' },
        { status: 400 }
      );
    }
    if (!promptText || String(promptText).trim().length < 10) {
      return NextResponse.json(
        {
          success: false,
          message: 'Prompt Text / Passage must be at least 10 characters long before publishing.',
        },
        { status: 400 }
      );
    }

    const typeLower = String(type).toLowerCase();
    if (typeLower.includes('mcq') || typeLower.includes('multiple choice')) {
      if (!Array.isArray(options) || options.length < 2) {
        return NextResponse.json(
          { success: false, message: 'Multiple Choice items require at least 2 answer options.' },
          { status: 400 }
        );
      }
    }

    const itemCode =
      (code && String(code).trim()) ||
      `${String(section).substring(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const newQ = await supabaseStore.insertItem('question_items', {
      _id: `q_${Date.now()}`,
      code: itemCode,
      section: String(section).toLowerCase(),
      type: String(type).trim(),
      title: String(title).trim(),
      difficulty: difficulty || 'Medium',
      promptText: String(promptText).trim(),
      referenceAnswer: referenceAnswer || '',
      keywords: Array.isArray(keywords) ? keywords : [],
      options: Array.isArray(options) ? options : [],
      audioUrl: audioUrl || '',
      imageUrl: imageUrl || '',
      testedCount: 0,
      isActive: true,
    });

    return NextResponse.json({ success: true, item: newQ, question: newQ }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to save item to Supabase.' },
      { status: 500 }
    );
  }
}
