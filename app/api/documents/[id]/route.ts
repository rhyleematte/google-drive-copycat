import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const db = getDb();
    const doc = db.findDocumentWithOwner(id);

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    const isOwner = doc.owner_id === user.id;
    const share = db.findShare(id, user.id);

    if (!isOwner && !share) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const access = isOwner ? 'owner' : share!.permission;
    return NextResponse.json({ document: { ...doc, access } });
  } catch (err) {
    console.error('[GET DOC ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const db = getDb();
    const doc = db.findDocument(id);

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    const isOwner = doc.owner_id === user.id;
    const share = db.findShare(id, user.id);

    if (!isOwner && (!share || share.permission !== 'edit')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const body = await request.json();
    const updated = db.updateDocument(id, {
      title: body.title,
      content: body.content,
    });

    return NextResponse.json({ document: updated });
  } catch (err) {
    console.error('[UPDATE DOC ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const db = getDb();
    const doc = db.findDocument(id);

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    if (doc.owner_id !== user.id) {
      return NextResponse.json({ error: 'Only the owner can delete a document' }, { status: 403 });
    }

    db.deleteDocument(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE DOC ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
