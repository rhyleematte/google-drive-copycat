import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const name = file.name.toLowerCase();
    const isDocx = name.endsWith('.docx');
    const isTxt = name.endsWith('.txt');
    const isMd = name.endsWith('.md');

    if (!isTxt && !isMd && !isDocx) {
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload a .txt, .md, or .docx file.' },
        { status: 400 }
      );
    }

    let html: string;

    if (isDocx) {
      // Convert .docx to HTML using mammoth
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      try {
        const mammoth = await import('mammoth');
        const result = await mammoth.convertToHtml({ buffer });
        html = result.value;
        if (!html.trim()) {
          return NextResponse.json({ error: 'Document is empty' }, { status: 400 });
        }
      } catch {
        return NextResponse.json(
          { error: 'Failed to parse .docx file. The file may be corrupted.' },
          { status: 400 }
        );
      }
    } else {
      const text = await file.text();
      if (!text.trim()) {
        return NextResponse.json({ error: 'File is empty' }, { status: 400 });
      }

      if (isMd) {
        html = markdownToHtml(text);
      } else {
        html = text
          .split(/\n\n+/)
          .map((para) => `<p>${escapeHtml(para.replace(/\n/g, '<br/>'))}</p>`)
          .join('');
      }
    }

    const title = file.name.replace(/\.(txt|md|docx)$/i, '');
    const id = uuidv4();

    const db = getDb();
    const doc = db.createDocument(id, title, html, user.id);

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (err) {
    console.error('[UPLOAD ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function markdownToHtml(md: string): string {
  const lines = md.split('\n');
  const htmlParts: string[] = [];
  let inUl = false;
  let inOl = false;

  for (const line of lines) {
    if (inUl && !line.match(/^\s*[-*+]\s/)) { htmlParts.push('</ul>'); inUl = false; }
    if (inOl && !line.match(/^\s*\d+\.\s/)) { htmlParts.push('</ol>'); inOl = false; }
    if (!line.trim()) continue;

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      htmlParts.push(`<h${headingMatch[1].length}>${inlineFormat(headingMatch[2])}</h${headingMatch[1].length}>`);
      continue;
    }
    const ulMatch = line.match(/^\s*[-*+]\s+(.+)$/);
    if (ulMatch) {
      if (!inUl) { htmlParts.push('<ul>'); inUl = true; }
      htmlParts.push(`<li><p>${inlineFormat(ulMatch[1])}</p></li>`);
      continue;
    }
    const olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
    if (olMatch) {
      if (!inOl) { htmlParts.push('<ol>'); inOl = true; }
      htmlParts.push(`<li><p>${inlineFormat(olMatch[1])}</p></li>`);
      continue;
    }
    htmlParts.push(`<p>${inlineFormat(line)}</p>`);
  }

  if (inUl) htmlParts.push('</ul>');
  if (inOl) htmlParts.push('</ol>');
  return htmlParts.join('');
}

function inlineFormat(text: string): string {
  let r = escapeHtml(text);
  r = r.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  r = r.replace(/__(.+?)__/g, '<strong>$1</strong>');
  r = r.replace(/\*(.+?)\*/g, '<em>$1</em>');
  r = r.replace(/_(.+?)_/g, '<em>$1</em>');
  r = r.replace(/`(.+?)`/g, '<code>$1</code>');
  return r;
}
