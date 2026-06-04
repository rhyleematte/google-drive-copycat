'use client';

import { useState, useEffect, useCallback } from 'react';
import UploadDialog from './UploadDialog';

type User = {
  id: number;
  username: string;
  display_name: string;
  avatar_color: string;
};

type DocumentItem = {
  id: string;
  title: string;
  content: string;
  owner_id: number;
  owner_name: string;
  owner_color: string;
  access: string;
  created_at: string;
  updated_at: string;
};

type Props = {
  user: User;
  onLogout: () => void;
  onOpenDocument: (docId: string) => void;
};

export default function Dashboard({ user, onLogout, onOpenDocument }: Props) {
  const [owned, setOwned] = useState<DocumentItem[]>([]);
  const [shared, setShared] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch('/api/documents');
      const data = await res.json();
      if (res.ok) {
        setOwned(data.owned || []);
        setShared(data.shared || []);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const createDocument = async () => {
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok && data.document) {
        onOpenDocument(data.document.id);
      }
    } catch {
      // handle error
    }
  };

  const deleteDocument = async (docId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      await fetch(`/api/documents/${docId}`, { method: 'DELETE' });
      setOwned((prev) => prev.filter((d) => d.id !== docId));
    } catch {
      // handle error
    }
  };

  const handleUploadComplete = (docId: string) => {
    setShowUpload(false);
    onOpenDocument(docId);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const stripHtml = (html: string) => {
    if (typeof window === 'undefined') return '';
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <span className="dashboard-brand">Ajaia Docs</span>
        <div className="dashboard-actions">
          <button
            id="btn-upload"
            className="btn btn-secondary"
            onClick={() => setShowUpload(true)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Upload
          </button>
          <button
            id="btn-new-doc"
            className="btn btn-primary"
            onClick={createDocument}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Document
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginLeft: 'var(--space-2)' }}>
            <div
              className="avatar"
              style={{ background: user.avatar_color }}
            >
              {user.display_name.charAt(0)}
            </div>
            <button
              id="btn-logout"
              className="btn btn-ghost"
              onClick={onLogout}
              style={{ fontSize: '0.8125rem' }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-content animate-fade-in">
        {loading ? (
          <div className="empty-state">
            <p>Loading documents...</p>
          </div>
        ) : (
          <>
            {/* My Documents */}
            <section className="dashboard-section">
              <div className="section-header">
                <h2 className="section-title">My Documents</h2>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>
                  {owned.length} document{owned.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="doc-grid">
                {/* Create card */}
                <div
                  className="card doc-card-create"
                  onClick={createDocument}
                  id="card-create-doc"
                >
                  <div className="doc-card-create-inner">
                    <div className="icon">+</div>
                    <p>New Document</p>
                  </div>
                </div>

                {owned.map((doc) => (
                  <div
                    key={doc.id}
                    className="card card-interactive doc-card"
                    onClick={() => onOpenDocument(doc.id)}
                  >
                    <div className="doc-card-body">
                      <div className="doc-card-title">{doc.title}</div>
                      <div className="doc-card-preview">
                        {stripHtml(doc.content) || 'Empty document'}
                      </div>
                      <div className="doc-card-footer">
                        <div className="doc-card-meta">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          {formatDate(doc.updated_at)}
                        </div>
                        <div className="doc-card-actions">
                          <button
                            className="btn btn-ghost btn-icon"
                            onClick={(e) => deleteDocument(doc.id, e)}
                            title="Delete document"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Shared With Me */}
            <section className="dashboard-section">
              <div className="section-header">
                <h2 className="section-title">Shared With Me</h2>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>
                  {shared.length} document{shared.length !== 1 ? 's' : ''}
                </span>
              </div>
              {shared.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📨</div>
                  <p>No documents shared with you yet</p>
                </div>
              ) : (
                <div className="doc-grid">
                  {shared.map((doc) => (
                    <div
                      key={doc.id}
                      className="card card-interactive doc-card"
                      onClick={() => onOpenDocument(doc.id)}
                    >
                      <div className="doc-card-body">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div className="doc-card-title" style={{ flex: 1, minWidth: 0 }}>
                            {doc.title}
                          </div>
                          <span className={`doc-card-badge ${doc.access === 'edit' ? 'badge-edit' : 'badge-view'}`}>
                            {doc.access}
                          </span>
                        </div>
                        <div className="doc-card-preview">
                          {stripHtml(doc.content) || 'Empty document'}
                        </div>
                        <div className="doc-card-footer">
                          <div className="doc-card-owner">
                            <span
                              className="avatar"
                              style={{
                                background: doc.owner_color,
                                width: 20,
                                height: 20,
                                fontSize: '0.5625rem',
                              }}
                            >
                              {doc.owner_name.charAt(0)}
                            </span>
                            {doc.owner_name}
                          </div>
                          <div className="doc-card-meta">
                            {formatDate(doc.updated_at)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {showUpload && (
        <UploadDialog
          onClose={() => setShowUpload(false)}
          onComplete={handleUploadComplete}
        />
      )}
    </div>
  );
}
