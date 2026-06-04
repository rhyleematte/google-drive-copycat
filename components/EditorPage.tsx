'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import Toolbar from './Toolbar';
import ShareDialog from './ShareDialog';

type User = {
  id: number;
  username: string;
  display_name: string;
  avatar_color: string;
};

type DocumentData = {
  id: string;
  title: string;
  content: string;
  owner_id: number;
  owner_name: string;
  owner_color: string;
  access: string;
};

type Props = {
  user: User;
  documentId: string;
  onBack: () => void;
};

export default function EditorPage({ user, documentId, onBack }: Props) {
  const [doc, setDoc] = useState<DocumentData | null>(null);
  const [title, setTitle] = useState('');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [showShare, setShowShare] = useState(false);
  const [error, setError] = useState('');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canEdit = doc?.access === 'owner' || doc?.access === 'edit';

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        history: {
          depth: 100,
        },
      }),
      Underline,
      Placeholder.configure({
        placeholder: 'Start writing something amazing...',
      }),
    ],
    content: '',
    editable: false,
    onUpdate: ({ editor }) => {
      if (!canEdit) return;
      setSaveStatus('unsaved');

      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveContent(editor.getHTML());
      }, 1000);
    },
  });

  // Fetch document
  useEffect(() => {
    const fetchDoc = async () => {
      try {
        const res = await fetch(`/api/documents/${documentId}`);
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || 'Failed to load document');
          return;
        }

        setDoc(data.document);
        setTitle(data.document.title);

        if (editor) {
          editor.commands.setContent(data.document.content || '<p></p>');
          const editable = data.document.access === 'owner' || data.document.access === 'edit';
          editor.setEditable(editable);
        }
      } catch {
        setError('Failed to load document');
      }
    };

    fetchDoc();
  }, [documentId, editor]);

  const saveContent = useCallback(
    async (html: string) => {
      setSaveStatus('saving');
      try {
        const res = await fetch(`/api/documents/${documentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: html }),
        });

        if (res.ok) {
          setSaveStatus('saved');
        } else {
          setSaveStatus('unsaved');
        }
      } catch {
        setSaveStatus('unsaved');
      }
    },
    [documentId]
  );

  const saveTitle = useCallback(
    async (newTitle: string) => {
      try {
        await fetch(`/api/documents/${documentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: newTitle }),
        });
      } catch {
        // silent fail
      }
    },
    [documentId]
  );

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);

    if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
    titleTimerRef.current = setTimeout(() => {
      saveTitle(newTitle || 'Untitled Document');
    }, 500);
  };

  if (error) {
    return (
      <div className="editor-page">
        <div className="editor-topbar">
          <button className="editor-back-btn" onClick={onBack}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
        </div>
        <div className="empty-state" style={{ marginTop: 'var(--space-16)' }}>
          <div className="empty-state-icon">⚠️</div>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={onBack}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="editor-page">
        <div className="editor-topbar">
          <button className="editor-back-btn" onClick={onBack}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
        </div>
        <div className="empty-state" style={{ marginTop: 'var(--space-16)' }}>
          <p>Loading document...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="editor-page">
      {/* Top Bar */}
      <div className="editor-topbar">
        <div className="editor-topbar-left">
          <button className="editor-back-btn" onClick={onBack} title="Back to dashboard">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <input
            id="editor-title"
            className="editor-title-input"
            value={title}
            onChange={handleTitleChange}
            placeholder="Untitled Document"
            disabled={!canEdit}
          />
        </div>
        <div className="editor-topbar-right">
          <div className={`save-status ${saveStatus}`}>
            <span className="save-dot" />
            {saveStatus === 'saving' && 'Saving...'}
            {saveStatus === 'saved' && 'Saved'}
            {saveStatus === 'unsaved' && 'Unsaved changes'}
          </div>

          {!canEdit && (
            <span className="readonly-badge">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              View only
            </span>
          )}

          {doc.access === 'owner' && (
            <button
              id="btn-share"
              className="btn btn-secondary"
              onClick={() => setShowShare(true)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
              Share
            </button>
          )}

          {doc.access !== 'owner' && (
            <div className="doc-card-owner" style={{ fontSize: '0.8125rem' }}>
              <span
                className="avatar"
                style={{
                  background: doc.owner_color,
                  width: 24,
                  height: 24,
                  fontSize: '0.6875rem',
                }}
              >
                {doc.owner_name.charAt(0)}
              </span>
              {doc.owner_name}
            </div>
          )}
        </div>
      </div>

      {/* Toolbar */}
      {canEdit && editor && <Toolbar editor={editor} />}

      {/* Editor */}
      <div className="editor-content-wrapper">
        <div className="editor-content animate-fade-in">
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Share Dialog */}
      {showShare && (
        <ShareDialog
          documentId={documentId}
          currentUserId={user.id}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}
