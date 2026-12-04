import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabaseAdmin } from '@/server/db/supabase';

const BUCKET_NAME = 'pte-database';

const VOICE_MAP: Record<string, { geminiVoice: string; googleLang: string; accentPrompt: string }> = {
  'en-AU': {
    geminiVoice: 'Aoede',
    googleLang: 'en-AU',
    accentPrompt: 'Speak naturally, warmly, and clearly like a real human PTE Academic examiner with an Australian English accent:',
  },
  'en-GB': {
    geminiVoice: 'Kore',
    googleLang: 'en-GB',
    accentPrompt: 'Speak naturally, warmly, and clearly like a real human PTE Academic examiner with a British English accent:',
  },
  'en-US': {
    geminiVoice: 'Zephyr',
    googleLang: 'en-US',
    accentPrompt: 'Speak naturally, warmly, and clearly like a real human coach with an American English accent:',
  },
  'male-GB': {
    geminiVoice: 'Charon',
    googleLang: 'en-GB',
    accentPrompt: 'Speak naturally and clearly like a real human male university lecturer with a British English accent:',
  },
  'male-US': {
    geminiVoice: 'Fenrir',
    googleLang: 'en-US',
    accentPrompt: 'Speak naturally and clearly like a real human male academic speaker with an American English accent:',
  },
};

function pcm16ToWav(pcmBuffer: Buffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // Subchunk1Size (PCM)
  header.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function generateChimeWav(): Buffer {
  const sampleRate = 24000;
  const durationSec = 1.4;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const pcm = Buffer.alloc(totalSamples * 2);
  const freqs = [523.25, 659.25, 783.99]; // C5, E5, G5 pleasant triad

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const env = Math.min(1, t * 12) * Math.exp(-t * 2.4);
    let sample = 0;
    for (let f = 0; f < freqs.length; f++) {
      if (t >= f * 0.15) {
        sample += Math.sin(2 * Math.PI * freqs[f] * t) * 0.25;
      }
    }
    const val = Math.max(-1, Math.min(1, sample * env));
    pcm.writeInt16LE(Math.round(val * 32767), i * 2);
  }
  return pcm16ToWav(pcm, sampleRate);
}

function splitTextForTts(text: string, maxLen = 175): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return [cleaned];

  const chunks: string[] = [];
  const sentences = cleaned.match(/[^.!?]+[.!?]*/g) || [cleaned];

  let current = '';
  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;
    if ((current + ' ' + trimmed).trim().length <= maxLen) {
      current = (current + ' ' + trimmed).trim();
    } else {
      if (current) chunks.push(current);
      if (trimmed.length <= maxLen) {
        current = trimmed;
      } else {
        const words = trimmed.split(' ');
        let part = '';
        for (const w of words) {
          if ((part + ' ' + w).trim().length <= maxLen) {
            part = (part + ' ' + w).trim();
          } else {
            if (part) chunks.push(part);
            part = w;
          }
        }
        current = part;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function synthesizeWithGeminiTts(text: string, voiceKey: string): Promise<{ buffer: Buffer; contentType: string; ext: string } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const cfg = VOICE_MAP[voiceKey] || VOICE_MAP['en-US'];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: `${cfg.accentPrompt}\n\n${text}` }],
          },
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: cfg.geminiVoice,
              },
            },
          },
        },
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const inlineData = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData?.data) return null;

    const rawBytes = Buffer.from(inlineData.data, 'base64');
    const mime = String(inlineData.mimeType || 'audio/L16;rate=24000');

    if (mime.includes('mpeg') || mime.includes('mp3')) {
      return { buffer: rawBytes, contentType: 'audio/mpeg', ext: 'mp3' };
    }
    if (mime.includes('wav')) {
      return { buffer: rawBytes, contentType: 'audio/wav', ext: 'wav' };
    }

    // Standard Gemini TTS returns signed 16-bit PCM (audio/L16;codec=pcm;rate=24000)
    const rateMatch = mime.match(/rate=(\d+)/);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const wavBuffer = pcm16ToWav(rawBytes, sampleRate);
    return { buffer: wavBuffer, contentType: 'audio/wav', ext: 'wav' };
  } catch (err) {
    console.warn('Gemini Neural TTS warning:', err);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function synthesizeWithGoogleTts(text: string, voiceKey: string): Promise<{ buffer: Buffer; contentType: string; ext: string } | null> {
  const cfg = VOICE_MAP[voiceKey] || VOICE_MAP['en-US'];
  const chunks = splitTextForTts(text, 175).slice(0, 12);
  const buffers: Buffer[] = [];

  for (const chunk of chunks) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(cfg.googleLang)}&client=tw-ob&q=${encodeURIComponent(chunk)}`;
      const res = await fetch(ttsUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      });
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      if (arr.byteLength > 0) {
        buffers.push(Buffer.from(arr));
      }
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  if (buffers.length === 0) return null;
  return {
    buffer: Buffer.concat(buffers),
    contentType: 'audio/mpeg',
    ext: 'mp3',
  };
}

async function handleTtsRequest(text: string, voiceKey: string, isSample: boolean) {
  const cleanText = text.replace(/[#*_`>~]/g, '').replace(/\s+/g, ' ').trim().slice(0, 1600);
  if (!cleanText) {
    return NextResponse.json({ success: false, message: 'Missing text parameter.' }, { status: 400 });
  }

  const normalizedVoice = VOICE_MAP[voiceKey] ? voiceKey : 'en-US';
  const hash = crypto.createHash('sha256').update(`v2:${normalizedVoice}:${cleanText}`).digest('hex').slice(0, 28);

  // 1. Try cached neural audio in Supabase Storage first
  for (const candidate of [
    { path: `audio/${hash}.wav`, contentType: 'audio/wav' },
    { path: `audio/${hash}.mp3`, contentType: 'audio/mpeg' },
  ]) {
    try {
      const { data, error } = await supabaseAdmin.storage.from(BUCKET_NAME).download(candidate.path);
      if (!error && data) {
        const arr = await data.arrayBuffer();
        if (arr.byteLength > 100) {
          return new NextResponse(arr, {
            status: 200,
            headers: {
              'Content-Type': candidate.contentType,
              'Cache-Control': 'public, max-age=604800, immutable',
              'X-TTS-Provider': 'supabase-cache',
            },
          });
        }
      }
    } catch {
      // Cache miss, continue to synthesis
    }
  }

  // 2. Synthesize with Gemini 2.5 Flash Neural Human Voice
  let result = await synthesizeWithGeminiTts(cleanText, normalizedVoice);
  let provider = 'gemini-neural';

  // 3. Fallback to Google Neural TTS MP3
  if (!result) {
    result = await synthesizeWithGoogleTts(cleanText, normalizedVoice);
    provider = 'google-neural';
  }

  // 4. Equipment-check sample chime fallback if all external TTS are unreachable
  if (!result && isSample) {
    const chime = generateChimeWav();
    return new NextResponse(new Uint8Array(chime), {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'no-store',
        'X-TTS-Provider': 'sample-chime',
      },
    });
  }

  if (!result) {
    return NextResponse.json(
      { success: false, message: 'Neural audio synthesis is temporarily unavailable.' },
      { status: 503 }
    );
  }

  // Persist to Supabase Storage in background so future plays are instant
  const storagePath = `audio/${hash}.${result.ext}`;
  supabaseAdmin.storage
    .from(BUCKET_NAME)
    .upload(storagePath, new Blob([new Uint8Array(result.buffer)], { type: result.contentType }), {
      contentType: result.contentType,
      cacheControl: '604800',
      upsert: true,
    })
    .catch(() => {});

  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      'Content-Type': result.contentType,
      'Cache-Control': 'public, max-age=604800',
      'X-TTS-Provider': provider,
    },
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const text = searchParams.get('text') || '';
  const voice = searchParams.get('voice') || 'en-AU';
  const isSample = searchParams.get('sample') === '1';
  return handleTtsRequest(text, voice, isSample);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const text = String(body.text || '');
    const voice = String(body.voice || 'en-US');
    const isSample = Boolean(body.sample);
    return handleTtsRequest(text, voice, isSample);
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid TTS payload.' }, { status: 400 });
  }
}
