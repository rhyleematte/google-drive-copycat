import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { v4 as uuidv4 } from 'uuid';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = getDb();
    const owned = db.getOwnedDocuments(user.id);
    const shared = db.getSharedDocuments(user.id);

    return NextResponse.json({ owned, shared });
  } catch (err) {
    console.error('[DOCUMENTS ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const title = body.title || 'Untitled Document';
    const content = body.content || '<p></p>';
    const id = uuidv4();

    const db = getDb();
    const doc = db.createDocument(id, title, content, user.id);

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (err) {
    console.error('[CREATE DOC ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
