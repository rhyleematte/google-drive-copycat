'use client';

import { useState, useEffect } from 'react';

type ShareItem = {
  id: number;
  document_id: string;
  user_id: number;
  permission: string;
  username: string;
  display_name: string;
  avatar_color: string;
};

type UserItem = {
  id: number;
  username: string;
  display_name: string;
  avatar_color: string;
};

type Props = {
  documentId: string;
  currentUserId: number;
  onClose: () => void;
};

export default function ShareDialog({ documentId, currentUserId, onClose }: Props) {
  const [shares, setShares] = useState<ShareItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [permission, setPermission] = useState<string>('edit');
  const [loading, setLoading] = useState(false);

  // Suppress unused variable warning — currentUserId is kept in props for future use
  void currentUserId;

  useEffect(() => {
    // Fetch current shares
    fetch(`/api/documents/${documentId}/shares`)
      .then((res) => res.json())
      .then((data) => setShares(data.shares || []))
      .catch(() => {});

    // Fetch available users
    fetch('/api/auth/users')
      .then((res) => res.json())
      .then((data) => setUsers(data.users || []))
      .catch(() => {});
  }, [documentId]);

  const addShare = async () => {
    if (!selectedUserId) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: parseInt(selectedUserId), permission }),
      });

      const data = await res.json();
      if (res.ok) {
        setShares(data.shares || []);
        setSelectedUserId('');
      }
    } catch {
      // handle error
    } finally {
      setLoading(false);
    }
  };

  const removeShare = async (userId: number) => {
    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });

      if (res.ok) {
        setShares((prev) => prev.filter((s) => s.user_id !== userId));
      }
    } catch {
      // handle error
    }
  };

  // Filter out users who already have access
  const availableUsers = users.filter(
    (u) => !shares.find((s) => s.user_id === u.id)
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Share Document</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Add new share */}
        {availableUsers.length > 0 && (
          <div className="share-form">
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
              Add people
            </p>
            <div className="share-form-row">
              <select
                className="share-select"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">Select a user...</option>
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.display_name} (@{u.username})
                  </option>
                ))}
              </select>
              <select
                className="share-select"
                value={permission}
                onChange={(e) => setPermission(e.target.value)}
                style={{ maxWidth: 110 }}
              >
                <option value="edit">Can edit</option>
                <option value="view">Can view</option>
              </select>
            </div>
            <button
              className="btn btn-primary"
              onClick={addShare}
              disabled={!selectedUserId || loading}
              style={{ alignSelf: 'flex-start' }}
            >
              {loading ? 'Sharing...' : 'Share'}
            </button>
          </div>
        )}

        {/* Current shares */}
        {shares.length > 0 && (
          <>
            <p style={{
              fontSize: '0.8125rem',
              color: 'var(--text-secondary)',
              marginTop: 'var(--space-6)',
              marginBottom: 'var(--space-3)',
            }}>
              People with access
            </p>
            <div className="share-list">
              {shares.map((share) => (
                <div key={share.id} className="share-item">
                  <span
                    className="avatar"
                    style={{ background: share.avatar_color }}
                  >
                    {share.display_name.charAt(0)}
                  </span>
                  <div className="share-item-info">
                    <div className="share-item-name">{share.display_name}</div>
                    <div className="share-item-permission">
                      Can {share.permission}
                    </div>
                  </div>
                  <button
                    className="btn btn-ghost btn-icon"
                    onClick={() => removeShare(share.user_id)}
                    title="Remove access"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {shares.length === 0 && availableUsers.length === 0 && (
          <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
            <p>No users available to share with</p>
          </div>
        )}
      </div>
    </div>
  );
}
