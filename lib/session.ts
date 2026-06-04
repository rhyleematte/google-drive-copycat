import { cookies } from 'next/headers';
import { getDb, type User } from './db';
import { v4 as uuidv4 } from 'uuid';

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function createSession(userId: number): Promise<string> {
  const db = getDb();
  const token = uuidv4();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();

  db.createSession(token, userId, expiresAt);

  const cookieStore = await cookies();
  cookieStore.set('session_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_DURATION_MS / 1000,
    path: '/',
  });

  return token;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get('session_token')?.value;

  if (token) {
    const db = getDb();
    db.deleteSession(token);
    cookieStore.delete('session_token');
  }
}

export async function getCurrentUser(): Promise<Omit<User, 'password_hash'> | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('session_token')?.value;
  if (!token) return null;

  const db = getDb();
  const session = db.findSession(token);
  if (!session) return null;

  const user = db.findUserById(session.user_id);
  if (!user) return null;

  const { password_hash: _, ...safeUser } = user;
  return safeUser;
}
