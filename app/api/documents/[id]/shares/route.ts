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
    const doc = db.findDocument(id);

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
    if (doc.owner_id !== user.id) {
      return NextResponse.json({ error: 'Only the owner can manage shares' }, { status: 403 });
    }

    const shares = db.getSharesForDocument(id);
    return NextResponse.json({ shares });
  } catch (err) {
    console.error('[SHARES ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const { userId, permission = 'edit' } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }
    if (!['view', 'edit'].includes(permission)) {
      return NextResponse.json({ error: 'Permission must be "view" or "edit"' }, { status: 400 });
    }

    const db = getDb();
    const doc = db.findDocument(id);

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
    if (doc.owner_id !== user.id) {
      return NextResponse.json({ error: 'Only the owner can share a document' }, { status: 403 });
    }
    if (userId === user.id) {
      return NextResponse.json({ error: 'Cannot share with yourself' }, { status: 400 });
    }

    db.addShare(id, userId, permission);
    const shares = db.getSharesForDocument(id);
    return NextResponse.json({ shares }, { status: 201 });
  } catch (err) {
    console.error('[ADD SHARE ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const db = getDb();
    const doc = db.findDocument(id);

    if (!doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
    if (doc.owner_id !== user.id) {
      return NextResponse.json({ error: 'Only the owner can manage shares' }, { status: 403 });
    }

    db.removeShare(id, userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[REMOVE SHARE ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
