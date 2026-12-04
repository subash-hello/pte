import { supabaseAdmin } from './supabase';

const BUCKET_NAME = 'pte-database';

export type CollectionName =
  | 'users'
  | 'branches'
  | 'question_items'
  | 'practice_questions'
  | 'announcements'
  | 'practice_responses'
  | 'scorecards'
  | 'templates'
  | 'vocabulary'
  | 'mock_tests'
  | 'ai_config'
  | 'files'
  | 'notebook';

// Append-only event collections stored as immutable per-record JSON files
// so inserts NEVER overwrite or wipe existing history under any concurrency or transient error.
const APPEND_ONLY_COLLECTIONS = new Set<CollectionName>(['practice_responses', 'scorecards']);

// Default initial data for collections (clean — no fake branches or fake announcements)
export const INITIAL_BRANCHES: any[] = [];

export const INITIAL_QUESTION_ITEMS = [
  { _id: 'q_01', id: 'q_01', section: 'speaking', type: 'Read Aloud', code: 'RA-104', title: 'Climate Dynamics in Sub-Saharan Africa', difficulty: 'Medium', promptText: 'Climate variability in sub-Saharan Africa creates severe agricultural vulnerabilities...', testedCount: 342, isActive: true, createdAt: new Date().toISOString() },
  { _id: 'q_02', id: 'q_02', section: 'speaking', type: 'Repeat Sentence', code: 'RS-208', title: 'Library Operating Hours Exam Period', difficulty: 'Easy', promptText: 'The university library will remain open throughout the exam period.', testedCount: 512, isActive: true, createdAt: new Date().toISOString() },
  { _id: 'q_03', id: 'q_03', section: 'writing', type: 'Write Essay', code: 'WE-402', title: 'AI and Future Employment Structures', difficulty: 'Hard', promptText: 'Discuss how generative artificial intelligence impacts workforce employment.', testedCount: 289, isActive: true, createdAt: new Date().toISOString() },
  { _id: 'q_04', id: 'q_04', section: 'writing', type: 'Summarize Written Text', code: 'SWT-301', title: 'Urbanization Patterns and Renewable Energy Transitions', difficulty: 'Medium', promptText: 'Rapid urbanization throughout developing countries necessitates renewable grids...', testedCount: 195, isActive: true, createdAt: new Date().toISOString() },
  { _id: 'q_05', id: 'q_05', section: 'reading', type: 'Fill in Blanks (R&W)', code: 'FIB-RW-112', title: 'Cognitive Neuroscience and Human Memory Retainability', difficulty: 'Hard', promptText: 'Neuroscience reveals synaptic plasticity is the primary driver of long-term memory...', testedCount: 420, isActive: true, createdAt: new Date().toISOString() },
  { _id: 'q_06', id: 'q_06', section: 'reading', type: 'Re-order Paragraphs', code: 'ROP-205', title: 'Historical Evolution of Printing Press Mechanization', difficulty: 'Medium', promptText: 'Before the invention of the movable type printing press by Johannes Gutenberg...', testedCount: 310, isActive: true, createdAt: new Date().toISOString() },
  { _id: 'q_07', id: 'q_07', section: 'listening', type: 'Summarize Spoken Text', code: 'SST-504', title: 'Deep Ocean Biodiversity and Marine Protected Zones', difficulty: 'Hard', promptText: 'Marine biologists have surveyed deep ocean trenches discovering thousands of organisms...', testedCount: 260, isActive: true, createdAt: new Date().toISOString() },
  { _id: 'q_08', id: 'q_08', section: 'listening', type: 'Write from Dictation', code: 'WFD-619', title: 'Departmental Assignment Guidelines', difficulty: 'Easy', promptText: 'All submitted assignments must follow the departmental formatting guidelines.', testedCount: 680, isActive: true, createdAt: new Date().toISOString() },
];

export const INITIAL_ANNOUNCEMENTS: any[] = [];

let bucketChecked = false;
const memoryCache = new Map<CollectionName, any[]>();
// Immutable per-record cache (since append-only records never change once written)
const immutableRecordCache = new Map<string, any>();

async function ensureBucket(): Promise<boolean> {
  if (bucketChecked) return true;
  try {
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    const exists = (buckets || []).some((b) => b.name === BUCKET_NAME);
    if (!exists) {
      await supabaseAdmin.storage.createBucket(BUCKET_NAME, {
        public: false,
      });
    }
    bucketChecked = true;
    return true;
  } catch (err) {
    console.warn('Supabase storage bucket check warning:', err);
    return false;
  }
}

function getDefaultCollection(name: CollectionName): any[] {
  switch (name) {
    case 'branches':
      return [...INITIAL_BRANCHES];
    case 'question_items':
      return [...INITIAL_QUESTION_ITEMS];
    case 'announcements':
      return [...INITIAL_ANNOUNCEMENTS];
    default:
      return [];
  }
}

async function downloadJsonFile(storagePath: string): Promise<{ ok: boolean; notFound?: boolean; data?: any }> {
  try {
    const { data: signed, error: signErr } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .createSignedUrl(storagePath, 60);

    if (!signErr && signed?.signedUrl) {
      const sep = signed.signedUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${signed.signedUrl}${sep}_cb=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store' },
      });
      if (res.ok) {
        const text = await res.text();
        return { ok: true, data: JSON.parse(text) };
      }
      if (res.status === 404 || res.status === 400) {
        return { ok: false, notFound: true };
      }
    }

    const { data, error } = await supabaseAdmin.storage.from(BUCKET_NAME).download(storagePath);
    if (!error && data) {
      const text = await data.text();
      return { ok: true, data: JSON.parse(text) };
    }
    const msg = String(error?.message || '').toLowerCase();
    if (msg.includes('not found') || msg.includes('404')) {
      return { ok: false, notFound: true };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

async function readAppendOnlyCollection<T = any>(name: CollectionName): Promise<T[]> {
  await ensureBucket();

  const mergedById = new Map<string, any>();

  // 1. Read immutable per-record files from records/<name>/
  const folder = `records/${name}`;
  try {
    const { data: files, error } = await supabaseAdmin.storage.from(BUCKET_NAME).list(folder, {
      limit: 500,
      sortBy: { column: 'created_at', order: 'desc' },
    });

    if (!error && Array.isArray(files) && files.length > 0) {
      const jsonFiles = files.filter((f) => f.name && f.name.endsWith('.json'));
      // Fetch uncached immutable records in parallel batches of 15
      const batchSize = 15;
      for (let i = 0; i < jsonFiles.length; i += batchSize) {
        const batch = jsonFiles.slice(i, i + batchSize);
        const results = await Promise.all(
          batch.map(async (f) => {
            const fullPath = `${folder}/${f.name}`;
            if (immutableRecordCache.has(fullPath)) {
              return immutableRecordCache.get(fullPath);
            }
            const res = await downloadJsonFile(fullPath);
            if (res.ok && res.data && typeof res.data === 'object') {
              immutableRecordCache.set(fullPath, res.data);
              return res.data;
            }
            return null;
          })
        );
        for (const rec of results) {
          if (rec) {
            const key = String(rec._id || rec.id || '');
            if (key) mergedById.set(key, rec);
          }
        }
      }
    }
  } catch (err) {
    console.warn(`Append-only list(${folder}) warning:`, err);
  }

  // 2. Also merge legacy monolithic <name>.json (preserves all historical records prior to per-record migration)
  const legacy = await downloadJsonFile(`${name}.json`);
  if (legacy.ok && Array.isArray(legacy.data)) {
    for (const rec of legacy.data) {
      if (rec && typeof rec === 'object') {
        const key = String(rec._id || rec.id || '');
        if (key && !mergedById.has(key)) {
          mergedById.set(key, rec);
        }
      }
    }
  }

  const combined = Array.from(mergedById.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  memoryCache.set(name, combined);
  return combined as T[];
}

export const supabaseStore = {
  /**
   * Read a collection from Supabase Storage (cache-busted; merges immutable per-record files for append-only collections)
   */
  async getCollection<T = any>(name: CollectionName): Promise<T[]> {
    if (APPEND_ONLY_COLLECTIONS.has(name)) {
      return readAppendOnlyCollection<T>(name);
    }

    try {
      await ensureBucket();
      const res = await downloadJsonFile(`${name}.json`);
      if (res.ok && Array.isArray(res.data)) {
        memoryCache.set(name, res.data);
        return res.data as T[];
      }
    } catch {
      // Fall through to cache or defaults
    }

    if (memoryCache.has(name)) {
      return memoryCache.get(name) as T[];
    }

    const defaults = getDefaultCollection(name);
    memoryCache.set(name, defaults);
    return defaults as T[];
  },

  /**
   * Save an entire collection into Supabase Storage with cacheControl: '0'
   */
  async saveCollection<T = any>(name: CollectionName, items: T[]): Promise<boolean> {
    memoryCache.set(name, items);
    try {
      await ensureBucket();
      const payload = JSON.stringify(items, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const { error } = await supabaseAdmin.storage
        .from(BUCKET_NAME)
        .upload(`${name}.json`, blob, {
          contentType: 'application/json',
          cacheControl: '0',
          upsert: true,
        });
      return !error;
    } catch (err) {
      console.warn(`Supabase storage saveCollection(${name}) warning:`, err);
      return false;
    }
  },

  /**
   * Insert a single item.
   * For append-only collections (practice_responses, scorecards), writes an immutable per-record file
   * and throws if persistence fails so data is NEVER overwritten or silently lost.
   */
  async insertItem<T extends Record<string, any>>(name: CollectionName, item: T): Promise<T> {
    const id = item._id || item.id || `${name.slice(0, 2)}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const record: any = {
      ...item,
      _id: id,
      id,
      createdAt: item.createdAt || now,
      updatedAt: item.updatedAt || now,
    };

    if (APPEND_ONLY_COLLECTIONS.has(name)) {
      await ensureBucket();
      const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, '_');
      const recordPath = `records/${name}/${Date.now()}_${safeId}.json`;
      const payload = JSON.stringify(record, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });

      const { error } = await supabaseAdmin.storage
        .from(BUCKET_NAME)
        .upload(recordPath, blob, {
          contentType: 'application/json',
          cacheControl: '0',
          upsert: false,
        });

      if (error) {
        throw new Error(`Failed to persist ${name} record: ${error.message}`);
      }

      immutableRecordCache.set(recordPath, record);
      const cached = memoryCache.get(name);
      if (Array.isArray(cached)) {
        memoryCache.set(name, [record, ...cached.filter((x: any) => (x._id || x.id) !== id)]);
      }
      return record as T;
    }

    const items = await this.getCollection<T>(name);
    items.unshift(record);
    const saved = await this.saveCollection(name, items);
    if (!saved) {
      throw new Error(`Failed to save ${name} collection to Supabase Storage.`);
    }
    return record as T;
  },

  /**
   * Update an item by id/_id in a collection in Supabase
   */
  async updateItem<T extends Record<string, any>>(
    name: CollectionName,
    id: string,
    updates: Partial<T>
  ): Promise<T | null> {
    const items = await this.getCollection<T>(name);
    const idx = items.findIndex((it: any) => it._id === id || it.id === id);
    if (idx === -1) return null;

    const updated = {
      ...items[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    items[idx] = updated;
    await this.saveCollection(name, items);
    return updated;
  },

  /**
   * Delete an item by id/_id in a collection in Supabase
   */
  async deleteItem(name: CollectionName, id: string): Promise<boolean> {
    const items = await this.getCollection<any>(name);
    const filtered = items.filter((it: any) => it._id !== id && it.id !== id);
    if (filtered.length === items.length) return false;
    await this.saveCollection(name, filtered);
    return true;
  },
};

export default supabaseStore;
