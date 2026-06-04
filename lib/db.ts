import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(process.cwd(), 'ajaia-data.json');

// ===== Data Types =====

export type User = {
  id: number;
  username: string;
  display_name: string;
  password_hash: string;
  avatar_color: string;
  created_at: string;
};

export type Document = {
  id: string;
  title: string;
  content: string;
  owner_id: number;
  created_at: string;
  updated_at: string;
};

export type Share = {
  id: number;
  document_id: string;
  user_id: number;
  permission: string;
  created_at: string;
};

export type Session = {
  token: string;
  user_id: number;
  created_at: string;
  expires_at: string;
};

type DbData = {
  users: User[];
  documents: Document[];
  shares: Share[];
  sessions: Session[];
  _nextShareId: number;
};

// ===== Database Class =====

class JsonDb {
  private data: DbData;

  constructor() {
    this.data = this.load();
  }

  private load(): DbData {
    if (fs.existsSync(DB_PATH)) {
      try {
        const raw = fs.readFileSync(DB_PATH, 'utf-8');
        return JSON.parse(raw);
      } catch {
        // corrupt file, re-initialize
      }
    }
    return this.initialize();
  }

  private initialize(): DbData {
    const hash = bcrypt.hashSync('password123', 10);
    const now = new Date().toISOString();

    const data: DbData = {
      users: [
        { id: 1, username: 'sofia', display_name: 'Sofia Chen', password_hash: hash, avatar_color: '#8b5cf6', created_at: now },
        { id: 2, username: 'alex', display_name: 'Alex Rivera', password_hash: hash, avatar_color: '#06b6d4', created_at: now },
        { id: 3, username: 'jordan', display_name: 'Jordan Park', password_hash: hash, avatar_color: '#f59e0b', created_at: now },
      ],
      documents: [],
      shares: [],
      sessions: [],
      _nextShareId: 1,
    };

    this.persist(data);
    return data;
  }

  private persist(data?: DbData) {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(data || this.data, null, 2));
    } catch {
      // Serverless environments (Vercel) have read-only filesystems
      // App works fine in-memory, data just won't persist across cold starts
    }
  }

  save() {
    this.persist();
  }

  // ===== Users =====

  findUserByUsername(username: string): User | undefined {
    return this.data.users.find((u) => u.username === username);
  }

  findUserById(id: number): User | undefined {
    return this.data.users.find((u) => u.id === id);
  }

  getAllUsersExcept(userId: number): Omit<User, 'password_hash'>[] {
    return this.data.users
      .filter((u) => u.id !== userId)
      .map(({ password_hash: _, ...rest }) => rest);
  }

  // ===== Sessions =====

  createSession(token: string, userId: number, expiresAt: string) {
    this.data.sessions.push({
      token,
      user_id: userId,
      created_at: new Date().toISOString(),
      expires_at: expiresAt,
    });
    this.save();
  }

  findSession(token: string): Session | undefined {
    const now = new Date().toISOString();
    return this.data.sessions.find(
      (s) => s.token === token && s.expires_at > now
    );
  }

  deleteSession(token: string) {
    this.data.sessions = this.data.sessions.filter((s) => s.token !== token);
    this.save();
  }

  // ===== Documents =====

  getOwnedDocuments(userId: number) {
    return this.data.documents
      .filter((d) => d.owner_id === userId)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map((d) => {
        const owner = this.findUserById(d.owner_id)!;
        return { ...d, owner_name: owner.display_name, owner_color: owner.avatar_color, access: 'owner' };
      });
  }

  getSharedDocuments(userId: number) {
    const userShares = this.data.shares.filter((s) => s.user_id === userId);
    return userShares
      .map((s) => {
        const doc = this.data.documents.find((d) => d.id === s.document_id);
        if (!doc) return null;
        const owner = this.findUserById(doc.owner_id)!;
        return { ...doc, owner_name: owner.display_name, owner_color: owner.avatar_color, access: s.permission };
      })
      .filter(Boolean)
      .sort((a, b) => b!.updated_at.localeCompare(a!.updated_at));
  }

  createDocument(id: string, title: string, content: string, ownerId: number): Document {
    const now = new Date().toISOString();
    const doc: Document = { id, title, content, owner_id: ownerId, created_at: now, updated_at: now };
    this.data.documents.push(doc);
    this.save();
    return doc;
  }

  findDocument(id: string): Document | undefined {
    return this.data.documents.find((d) => d.id === id);
  }

  findDocumentWithOwner(id: string) {
    const doc = this.findDocument(id);
    if (!doc) return undefined;
    const owner = this.findUserById(doc.owner_id)!;
    return { ...doc, owner_name: owner.display_name, owner_color: owner.avatar_color };
  }

  updateDocument(id: string, updates: { title?: string; content?: string }) {
    const doc = this.data.documents.find((d) => d.id === id);
    if (!doc) return undefined;
    if (updates.title !== undefined) doc.title = updates.title;
    if (updates.content !== undefined) doc.content = updates.content;
    doc.updated_at = new Date().toISOString();
    this.save();
    return doc;
  }

  deleteDocument(id: string) {
    this.data.documents = this.data.documents.filter((d) => d.id !== id);
    this.data.shares = this.data.shares.filter((s) => s.document_id !== id);
    this.save();
  }

  // ===== Shares =====

  getSharesForDocument(documentId: string) {
    return this.data.shares
      .filter((s) => s.document_id === documentId)
      .map((s) => {
        const user = this.findUserById(s.user_id)!;
        return { ...s, username: user.username, display_name: user.display_name, avatar_color: user.avatar_color };
      });
  }

  findShare(documentId: string, userId: number): Share | undefined {
    return this.data.shares.find(
      (s) => s.document_id === documentId && s.user_id === userId
    );
  }

  addShare(documentId: string, userId: number, permission: string) {
    const existing = this.findShare(documentId, userId);
    if (existing) {
      existing.permission = permission;
    } else {
      this.data.shares.push({
        id: this.data._nextShareId++,
        document_id: documentId,
        user_id: userId,
        permission,
        created_at: new Date().toISOString(),
      });
    }
    this.save();
  }

  removeShare(documentId: string, userId: number) {
    this.data.shares = this.data.shares.filter(
      (s) => !(s.document_id === documentId && s.user_id === userId)
    );
    this.save();
  }
}

// ===== Singleton =====

let _db: JsonDb | null = null;

export function getDb(): JsonDb {
  if (!_db) {
    _db = new JsonDb();
  }
  return _db;
}
