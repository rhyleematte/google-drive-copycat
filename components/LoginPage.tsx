'use client';

import { useState } from 'react';

type User = {
  id: number;
  username: string;
  display_name: string;
  avatar_color: string;
};

const DEMO_USERS = [
  { username: 'sofia', display_name: 'Sofia Chen', avatar_color: '#8b5cf6' },
  { username: 'alex', display_name: 'Alex Rivera', avatar_color: '#06b6d4' },
  { username: 'jordan', display_name: 'Jordan Park', avatar_color: '#f59e0b' },
];

export default function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingUser, setLoadingUser] = useState<string | null>(null);

  const doLogin = async (u: string, p: string) => {
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: p }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
        return;
      }
      onLogin(data.user);
    } catch {
      setError('Network error. Please try again.');
    }
  };

  const handleQuickLogin = async (u: string) => {
    setLoadingUser(u);
    await doLogin(u, 'password123');
    setLoadingUser(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password');
      return;
    }
    setLoading(true);
    await doLogin(username.trim(), password);
    setLoading(false);
  };

  return (
    <div className="login-container">
      <div className="login-card card animate-slide-up">
        <h1 className="login-logo">Ajaia Docs</h1>
        <p className="login-subtitle">
          Collaborative documents for teams that move fast
        </p>

        {/* Quick sign-in buttons */}
        <p style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', marginBottom: 'var(--space-3)' }}>
          Quick sign in as a demo user
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
          {DEMO_USERS.map((u) => (
            <button
              key={u.username}
              id={`quick-login-${u.username}`}
              className="btn btn-secondary"
              onClick={() => handleQuickLogin(u.username)}
              disabled={loadingUser !== null}
              style={{
                width: '100%',
                padding: 'var(--space-3) var(--space-4)',
                justifyContent: 'flex-start',
                gap: 'var(--space-3)',
              }}
            >
              <span
                className="avatar"
                style={{ background: u.avatar_color, width: 32, height: 32, fontSize: '0.8125rem' }}
              >
                {u.display_name.charAt(0)}
              </span>
              <span style={{ flex: 1, textAlign: 'left' }}>
                <span style={{ fontWeight: 600 }}>{u.display_name}</span>
                <span style={{ color: 'var(--text-tertiary)', marginLeft: 'var(--space-2)', fontSize: '0.8125rem' }}>
                  @{u.username}
                </span>
              </span>
              {loadingUser === u.username && (
                <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)' }}>Signing in...</span>
              )}
              {loadingUser !== u.username && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              )}
            </button>
          ))}
        </div>

        {/* Divider */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
          margin: '0 0 var(--space-5) 0',
        }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            or sign in manually
          </span>
          <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <input
            id="login-username"
            className="input"
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
          <input
            id="login-password"
            className="input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />

          {error && <div className="login-error">{error}</div>}

          <button
            id="login-submit"
            className="btn btn-primary"
            type="submit"
            disabled={loading}
            style={{ width: '100%', padding: 'var(--space-3)' }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
