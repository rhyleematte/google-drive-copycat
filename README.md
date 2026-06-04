# Ajaia Docs

A lightweight collaborative document editor for teams. Create, edit, share, and import rich-text documents with real-time saving and role-based access control.

![Next.js](https://img.shields.io/badge/Next.js-15-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue) ![TipTap](https://img.shields.io/badge/TipTap-2.x-purple)

---

## Quick Start

### Prerequisites

- **Node.js** v18+ (tested on v24.13.1)
- **npm** v9+

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev

# 3. Open in browser
# → http://localhost:3000
```

### Demo Accounts

| Username | Password       | Name         |
| -------- | -------------- | ------------ |
| sofia    | `password123`  | Sofia Chen   |
| alex     | `password123`  | Alex Rivera  |
| jordan   | `password123`  | Jordan Park  |

Click any user chip on the login page for one-click sign-in.

### Run Tests

```bash
npm test
```

---

## Features

### Core
- **Rich-text editor** — Bold, italic, underline, strikethrough, headings (H1–H3), bullet/ordered lists, blockquotes, horizontal rules, undo/redo
- **Auto-save** — Content saves 1 second after you stop typing, with a live status indicator
- **Document management** — Create, rename, delete documents from a dashboard view

### File Upload
- **Import .txt files** — plain text auto-converted to rich-text paragraphs
- **Import .md files** — markdown parsed to HTML (headings, bold, italic, lists, code)
- **Import .docx files** — Word documents converted via `mammoth`
- **Drag-and-drop** or click-to-browse file picker

### Sharing & Access Control
- **Share documents** with other users as **editor** or **viewer**
- **View-only mode** — viewers see the document with formatting but cannot edit
- **Owner-only controls** — only the document owner can share, manage access, or delete
- **Dashboard separation** — "My Documents" vs "Shared with Me" tabs

### UX Polish
- **Dark mode** glassmorphism design system
- **Responsive** layout
- **Smooth animations** (fade-in, slide-up transitions)
- **Inline title editing** in the editor
- **Loading states** and error handling throughout

---

## Architecture

### Tech Stack

| Layer      | Technology                          | Why                                              |
| ---------- | ----------------------------------- | ------------------------------------------------ |
| Framework  | **Next.js 15** (App Router)         | Full-stack in one project, API routes + SSR       |
| Editor     | **TipTap 2** (ProseMirror)          | Best-in-class extensible rich-text for React      |
| Database   | **JSON file** (`ajaia-data.json`)   | Zero-dependency, instant setup, no build tools    |
| Auth       | **Cookie sessions** + bcrypt        | Simple, secure, no external auth provider needed  |
| Styling    | **Vanilla CSS** custom properties   | Full control, no build-step dependencies          |
| Tests      | **Vitest** + Testing Library        | Fast, TypeScript-native, compatible with Next.js  |

### Project Structure

```
c:\FullStack\
├── app/
│   ├── api/
│   │   ├── auth/          # Login, logout, current user, user list
│   │   ├── documents/     # CRUD + sharing endpoints
│   │   └── upload/        # File import (txt, md, docx → HTML)
│   ├── globals.css        # Design system (dark mode, tokens, components)
│   ├── layout.tsx          # Root layout with meta tags
│   └── page.tsx            # Client-side SPA routing (login → dashboard → editor)
├── components/
│   ├── LoginPage.tsx       # Auth with quick-login buttons
│   ├── Dashboard.tsx       # Document list with tabs & actions
│   ├── EditorPage.tsx      # TipTap editor with auto-save
│   ├── Toolbar.tsx         # Formatting toolbar
│   ├── ShareDialog.tsx     # User picker with permission control
│   └── UploadDialog.tsx    # Drag-and-drop file import
├── lib/
│   ├── db.ts               # JSON-file database with typed helpers
│   └── session.ts          # Cookie-based session management
├── __tests__/
│   └── db.test.ts          # Data layer integration tests
└── types/
    └── sql.js.d.ts         # Type declarations
```

### Key Design Decisions

1. **JSON file database over SQLite** — `better-sqlite3` requires C++ build tools (Visual Studio on Windows), and `sql.js` (WASM) had compatibility issues with Next.js's bundler. JSON-file storage has zero dependencies, works on every platform, and is perfectly adequate for a demo with 3 users. Trade-off: no concurrent write safety, but acceptable for this scope.

2. **Client-side routing in a single page** — Instead of Next.js file-based routing (which requires more pages/layouts), the entire app lives in `page.tsx` with state-driven views (login → dashboard → editor). This reduces complexity while keeping all the functionality.

3. **TipTap over alternatives** — Chose TipTap over Slate/Draft.js because it has the best React integration, is built on ProseMirror (battle-tested), and has first-class TypeScript support. The toolbar is fully custom rather than using a pre-built plugin for design control.

4. **Session auth over JWT** — HTTP-only cookies with server-side session lookup. Simpler to implement, more secure by default (no token in localStorage), and easy to invalidate.

5. **What I deprioritized** — Real-time collaboration (WebSockets/CRDTs), version history, and multi-device sync. These are important for a production Google Docs competitor but would take days to implement properly and weren't feasible within the timebox.

---

## Validation & Error Handling

- **Auth**: Invalid credentials return clear error messages; expired sessions redirect to login
- **Documents**: 404 for missing docs, 403 for unauthorized access, 400 for invalid input
- **Upload**: File type validation (`.txt`, `.md`, `.docx`), empty file detection, corrupt `.docx` handling
- **Sharing**: Cannot share with yourself, cannot share if not owner, permission validation (`view`/`edit` only)
- **UI**: Loading spinners, disabled buttons during async operations, error banners with descriptive messages

---

## AI-Native Workflow Note

### Tools Used
- **Antigravity (Gemini-based coding assistant)** — primary AI tool for architecture design, code generation, debugging, and documentation

### Where AI Materially Sped Up Work
- **Boilerplate generation** — API route handlers, TypeScript types, CSS design tokens. AI generated the scaffolding for ~10 API endpoints in minutes rather than typing each by hand.
- **CSS design system** — The glassmorphism dark-mode theme with custom properties, animations, and component styles was generated as a comprehensive system rather than built incrementally.
- **Debugging environment issues** — Node.js PATH issues, `better-sqlite3` build failures, sql.js WASM loading — AI diagnosed each failure and proposed fixes rapidly.

### What I Changed or Rejected
- **Rejected `better-sqlite3`** — AI initially chose this for the database, but it required Visual Studio C++ build tools. After build failures, we pivoted to `sql.js` (WASM), which also had bundler compatibility issues, and finally to a JSON-file approach that works universally.
- **Rejected Turbopack defaults** — Next.js 16's Turbopack had workspace root inference issues; configured explicit root path.
- **Modified authentication flow** — Added one-click demo login buttons (AI generated a password-only form initially; I directed adding quick-login UX for reviewer convenience).

### How I Verified Correctness
- **Manual testing** — Full user flows: login, create document, edit with formatting, auto-save, share with different permissions, upload files, switch users to verify access control
- **Automated tests** — Vitest test suite covering data layer operations: CRUD, sharing permissions, session expiry
- **Error path testing** — Tried invalid credentials, unauthorized document access, corrupted file uploads, and empty files
- **Terminal error logging** — Added `console.error` with tagged prefixes (`[LOGIN ERROR]`, `[UPLOAD ERROR]`) to every API route catch block for rapid debugging

---

## Deployment

### Local Development
```bash
npm run dev
# → http://localhost:3000
```

### Production Build
```bash
npm run build
npm start
```

### Deploy to Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

The app uses file-system storage (`ajaia-data.json`), so for persistent production deployment, you'd want to swap the data layer for a hosted database (Postgres, PlanetScale, etc.). For review purposes, the local dev server or Vercel preview deployment is sufficient.

---

## License

MIT
