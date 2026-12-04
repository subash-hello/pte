import { NextRequest, NextResponse } from 'next/server';
import { supabaseStore } from '@/server/db/supabaseStore';

function escapePdfText(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

/**
 * Generates a standards-compliant PDF 1.4 binary with crisp Helvetica typography.
 * Opens natively in Chrome, Edge, Safari, Firefox, and Adobe Reader.
 */
function buildSimplePdf(title: string, subtitle: string, lines: string[]): Buffer {
  const safeTitle = escapePdfText(title);
  const safeSub = escapePdfText(subtitle);

  const ops: string[] = [];
  ops.push('BT');
  ops.push('/F2 18 Tf');
  ops.push('50 760 Td');
  ops.push(`(${safeTitle}) Tj`);
  ops.push('/F1 10 Tf');
  ops.push('0 -20 Td');
  ops.push(`(${safeSub}) Tj`);
  ops.push('0 -26 Td');
  ops.push('/F1 11 Tf');

  let y = 714;
  for (const rawLine of lines) {
    if (y < 60) break;
    const line = escapePdfText(rawLine);
    if (rawLine.startsWith('## ')) {
      ops.push('0 -10 Td');
      ops.push('/F2 13 Tf');
      ops.push(`(${escapePdfText(rawLine.slice(3))}) Tj`);
      ops.push('/F1 11 Tf');
      ops.push('0 -18 Td');
      y -= 28;
    } else if (!rawLine.trim()) {
      ops.push('0 -10 Td');
      y -= 10;
    } else {
      ops.push(`(${line}) Tj`);
      ops.push('0 -16 Td');
      y -= 16;
    }
  }
  ops.push('ET');

  const streamContent = ops.join('\n');
  const objects: string[] = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n'
  );
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');
  objects.push(
    `6 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  );

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

const BUILTIN_PDF_CONTENT: Record<string, { fileName: string; title: string; subtitle: string; lines: string[] }> = {
  file_guide_1: {
    fileName: 'Master-PTE-AI-User-Guide.pdf',
    title: 'Master PTE AI - Official User Guide & 90-Band Roadmap',
    subtitle: 'Pearson PTE Academic Global Scale of English (GSE 10-90) Study Manual',
    lines: [
      '## 1. PTE Academic Exam Structure',
      '- Part 1 (Speaking & Writing): 54-67 minutes (RA, RS, DI, RL, ASQ, SWT, Essay)',
      '- Part 2 (Reading): 29-30 minutes (FIB R&W, MCMA, Re-order Paragraphs, FIB, MCSA)',
      '- Part 3 (Listening): 30-43 minutes (SST, MCMA, FIB, HCS, MCSA, SMW, HIW, WFD)',
      '',
      '## 2. High-Weightage Tasks for 79+ / 84+ GSE',
      '1. Write from Dictation (WFD): Contributes up to 35% of Listening + Writing scores.',
      '2. Repeat Sentence (RS): Contributes heavily to Speaking + Listening fluency.',
      '3. Read Aloud (RA): Contributes to Speaking + Reading accuracy and oral fluency.',
      '4. Reading & Writing Fill in the Blanks (FIB-RW): Key driver for 79+ Reading.',
      '',
      '## 3. Daily 90-Minute Master Study Schedule',
      '- 20 min: 10 Read Aloud + 15 Repeat Sentence (focus on smooth cadence, zero hesitation)',
      '- 15 min: 4 Describe Image + 2 Re-tell Lecture using structured templates',
      '- 25 min: 8 FIB R&W + 4 Re-order Paragraphs + 6 FIB Reading',
      '- 30 min: 15 Write from Dictation + 2 Summarize Spoken Text + 1 Essay/SWT',
      '',
      '## 4. GSE Band Score Equivalents',
      '- 84-90 GSE: Superior (IELTS 9.0 Equivalent)',
      '- 79-83 GSE: Proficient Plus (IELTS 8.0 Equivalent)',
      '- 65-78 GSE: Proficient (IELTS 7.0 Equivalent)',
      '- 50-64 GSE: Competent (IELTS 6.0 Equivalent)',
    ],
  },
  file_tpl_2: {
    fileName: 'PTE-90-Band-Templates.pdf',
    title: 'PTE Academic 90-Band Speaking & Writing Templates Vault',
    subtitle: 'Verified High-Scoring Structures for DI, RL, SWT, Essay & SST',
    lines: [
      '## 1. Describe Image (DI) - 35-Second Fluency Frame',
      '- Intro: The given [chart/graph/map] illustrates clear information regarding [TITLE].',
      '- Highest: From the visual data, the highest value is observed in [CATEGORY A] at [VALUE].',
      '- Lowest: In contrast, the lowest figure is recorded for [CATEGORY B] at [VALUE].',
      '- Conclusion: Overall, this chart highlights a notable trend across [TOPIC].',
      '',
      '## 2. Re-tell Lecture (RL) - 38-Second Academic Frame',
      '- The speaker delivered an informative lecture discussing [MAIN TOPIC].',
      '- Firstly, the lecturer emphasized [KEYWORD PHRASE 1] and its impact on [CONTEXT].',
      '- Furthermore, the presentation highlighted [KEYWORD PHRASE 2] as a major factor.',
      '- To conclude, the talk provided valuable academic insights into [MAIN TOPIC].',
      '',
      '## 3. Summarize Written Text (SWT) - Single Sentence (35-55 Words)',
      '- [Main subject from paragraph 1] demonstrates [core argument], which leads to',
      '  [key consequence], while also emphasizing [supporting point from paragraph 2].',
      '- Rule: Strictly ONE sentence, 5-75 words, one capital letter, one final period.',
      '',
      '## 4. Write Essay (WE) - 200 to 300 Words (4 Paragraphs)',
      '- Para 1 (Intro): Hook + Paraphrase prompt + Clear thesis statement (~50 words)',
      '- Para 2 (Body 1): Topic sentence + Reason + Concrete example + Link (~75 words)',
      '- Para 3 (Body 2): Second argument / Counter-argument + Example (~75 words)',
      '- Para 4 (Conclusion): Restate thesis + Summarize main points (~45 words)',
    ],
  },
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id') || 'file_guide_1';

  try {
    const files = await supabaseStore.getCollection<any>('files');
    const matched = (files || []).find((f: any) => f._id === id || f.id === id);

    // If admin uploaded an actual PDF data URL (data:application/pdf;base64,...)
    if (matched?.fileData && typeof matched.fileData === 'string' && matched.fileData.startsWith('data:')) {
      const commaIdx = matched.fileData.indexOf(',');
      if (commaIdx > 0) {
        const meta = matched.fileData.slice(5, commaIdx);
        const mime = meta.split(';')[0] || 'application/pdf';
        const b64 = matched.fileData.slice(commaIdx + 1);
        const bytes = Buffer.from(b64, 'base64');
        return new NextResponse(new Uint8Array(bytes), {
          status: 200,
          headers: {
            'Content-Type': mime,
            'Content-Disposition': `inline; filename="${(matched.fileName || 'document.pdf').replace(/"/g, '')}"`,
            'Cache-Control': 'private, max-age=3600',
          },
        });
      }
    }

    const builtin = BUILTIN_PDF_CONTENT[id];
    const pdfBytes = builtin
      ? buildSimplePdf(builtin.title, builtin.subtitle, builtin.lines)
      : buildSimplePdf(
          matched?.title || 'Master PTE AI Study Document',
          `Category: ${matched?.category || 'Academics'} | Uploaded by ${matched?.uploadedBy || 'Admin'}`,
          [
            '## Document Summary',
            `Title: ${matched?.title || 'PTE Academic Study Resource'}`,
            `Category: ${matched?.category || 'Academics'}`,
            '',
            'This official PDF study resource is hosted by Master PTE AI.',
            'Use this guide alongside timed practice modules and Full Mock Tests.',
          ]
        );

    const fileName = builtin?.fileName || matched?.fileName || 'Master-PTE-AI-Resource.pdf';
    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${fileName.replace(/"/g, '')}"`,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Unable to generate PDF' }, { status: 500 });
  }
}
