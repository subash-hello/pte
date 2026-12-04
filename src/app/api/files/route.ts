import { NextRequest, NextResponse } from 'next/server';
import { verifyApprovedAuth, verifyAdminAuth } from '@/lib/auth';
import { supabaseStore } from '@/server/db/supabaseStore';

const DEFAULT_FILES = [
  {
    _id: 'file_guide_1',
    id: 'file_guide_1',
    title: 'Master PTE AI Official User Guide & 90-Band Roadmap',
    category: 'Academics',
    fileName: 'Master-PTE-AI-User-Guide.pdf',
    size: '1.4 MB',
    url: '/api/files/download?id=file_guide_1',
    uploadedBy: 'Super Admin',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'file_tpl_2',
    id: 'file_tpl_2',
    title: 'PTE Speaking (DI & RL) & Writing Essay Templates Vault',
    category: 'Templates',
    fileName: 'PTE-90-Band-Templates.pdf',
    size: '980 KB',
    url: '/api/files/download?id=file_tpl_2',
    uploadedBy: 'Super Admin',
    createdAt: new Date().toISOString(),
  },
];

function normalizeFileRecord(f: any) {
  const fid = f._id || f.id || 'file_guide_1';
  const rawUrl = String(f.url || '');
  const isLegacyRoute = !rawUrl || rawUrl.startsWith('/dashboard');
  return {
    ...f,
    url: isLegacyRoute ? `/api/files/download?id=${encodeURIComponent(fid)}` : rawUrl,
  };
}

export async function GET(request: NextRequest) {
  const auth = await verifyApprovedAuth(request);
  if (!auth.user) {
    return NextResponse.json(
      { success: false, message: auth.errorMessage || 'Unauthorized' },
      { status: auth.errorStatus || 401 }
    );
  }

  try {
    const files = await supabaseStore.getCollection<any>('files');
    const source = files.length ? files : DEFAULT_FILES;
    return NextResponse.json({
      success: true,
      files: source.map(normalizeFileRecord),
    });
  } catch {
    return NextResponse.json({ success: true, files: DEFAULT_FILES });
  }
}

export async function POST(request: NextRequest) {
  const adminUser = await verifyAdminAuth(request);
  if (!adminUser) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { title, category, fileName, size, url, fileData } = body;

    if (!title || !String(title).trim()) {
      return NextResponse.json({ success: false, message: 'Document title is required.' }, { status: 400 });
    }

    const existing = await supabaseStore.getCollection<any>('files');
    if (existing.length === 0) {
      await supabaseStore.saveCollection('files', [...DEFAULT_FILES]);
    }

    const created = await supabaseStore.insertItem('files', {
      _id: `file_${Date.now()}`,
      title: String(title).trim(),
      category: category || 'Academics',
      fileName: fileName || `${String(title).trim().replace(/\s+/g, '-')}.pdf`,
      size: size || '1.0 MB',
      url: url || '',
      fileData: fileData || '',
      uploadedBy: adminUser.name || 'Admin',
      branch: adminUser.role === 'branch_admin' ? adminUser.branch : 'Global',
    });

    return NextResponse.json({ success: true, file: created }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message || 'Upload failed' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const adminUser = await verifyAdminAuth(request);
  if (!adminUser) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ success: false, message: 'Missing file id' }, { status: 400 });
  }

  await supabaseStore.deleteItem('files', id);
  return NextResponse.json({ success: true });
}
