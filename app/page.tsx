'use client';

import { useState, useEffect, useCallback } from 'react';
import LoginPage from '@/components/LoginPage';
import Dashboard from '@/components/Dashboard';
import EditorPage from '@/components/EditorPage';

type User = {
  id: number;
  username: string;
  display_name: string;
  avatar_color: string;
};

type View = 
  | { page: 'login' }
  | { page: 'dashboard' }
  | { page: 'editor'; documentId: string };

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<View>({ page: 'login' });
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setView({ page: 'dashboard' });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleLogin = useCallback((loggedInUser: User) => {
    setUser(loggedInUser);
    setView({ page: 'dashboard' });
  }, []);

  const handleLogout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setView({ page: 'login' });
  }, []);

  const handleOpenDocument = useCallback((docId: string) => {
    setView({ page: 'editor', documentId: docId });
  }, []);

  const handleBackToDashboard = useCallback(() => {
    setView({ page: 'dashboard' });
  }, []);

  if (loading) {
    return (
      <div className="login-container">
        <div style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>
          Loading...
        </div>
      </div>
    );
  }

  switch (view.page) {
    case 'login':
      return <LoginPage onLogin={handleLogin} />;
    case 'dashboard':
      return (
        <Dashboard
          user={user!}
          onLogout={handleLogout}
          onOpenDocument={handleOpenDocument}
        />
      );
    case 'editor':
      return (
        <EditorPage
          user={user!}
          documentId={view.documentId}
          onBack={handleBackToDashboard}
        />
      );
  }
}
