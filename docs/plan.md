# MinionTaskCrew — Architecture Plan (v2)

## Overview

MinionTaskCrew is a **Progressive Web App (PWA)** built with **Next.js**, **shadcn/ui**, **Tailwind CSS**, and **Supabase**. It connects to a user's YouTrack instance, fetches tasks, and uses a configurable AI provider to analyze each task using the MinionTaskCrew prompt template. Each user logs in, stores their YouTrack credentials and AI API keys securely in Supabase, and gets a personalized task analysis dashboard accessible from any device.

---

## Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Framework | Next.js 14 (App Router) | Full-stack, API routes replace Express, SSR/SSG, PWA-friendly |
| UI Components | shadcn/ui | Accessible, composable, Tailwind-based components |
| Styling | Tailwind CSS | Responsive, mobile-first |
| Auth | Supabase Auth | Email/password + OAuth, session management |
| Database | Supabase PostgreSQL | Store user settings, credentials, analysis history |
| Secrets Storage | Supabase Vault / encrypted columns | Secure per-user YouTrack tokens and AI API keys |
| AI Engine | OpenAI / Anthropic / Ollama | Configurable per user via settings |
| PWA | next-pwa + Workbox | Service worker, installable on iOS and Android |
| State Management | Zustand or React Context | Lightweight client state |
| Deployment | Vercel (frontend + API routes) + Supabase Cloud | Scalable, zero-config |

---

## System Architecture

```mermaid
graph TD
    User[User - Browser or Phone PWA]
    NextApp[Next.js App - UI + API Routes]
    SupabaseAuth[Supabase Auth]
    SupabaseDB[Supabase PostgreSQL]
    YouTrack[YouTrack REST API v3]
    AI[AI Provider - OpenAI / Anthropic / Ollama]

    User -->|Login / Register| SupabaseAuth
    User -->|Uses dashboard| NextApp
    NextApp -->|Verify session| SupabaseAuth
    NextApp -->|Read/write user settings and history| SupabaseDB
    NextApp -->|Fetch tasks using stored credentials| YouTrack
    NextApp -->|Analyze task using stored AI key| AI
```

---

## Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant N as Next.js App
    participant S as Supabase
    participant Y as YouTrack
    participant A as AI Provider

    U->>N: Login
    N->>S: Verify session via Supabase Auth
    S-->>N: Session token

    U->>N: Open Dashboard
    N->>S: Fetch user settings - YouTrack URL + token
    S-->>N: Decrypted credentials
    N->>Y: GET /api/issues
    Y-->>N: Task list
    N-->>U: Render task list

    U->>N: Click task - Analyze
    N->>S: Fetch AI provider + key for user
    S-->>N: Decrypted AI config
    N->>Y: GET /api/issues/:id - full details
    Y-->>N: Task detail
    N->>A: POST MinionTaskCrew prompt + task data
    A-->>N: Structured analysis
    N->>S: Save analysis to history table
    N-->>U: Display analysis
```

---

## Supabase Database Schema

### `user_settings` table
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK, references auth.users |
| youtrack_url | text | e.g. https://team.youtrack.cloud |
| youtrack_token | text (encrypted) | Permanent API token |
| youtrack_project_id | text | Default project filter |
| ai_provider | text | openai / anthropic / ollama |
| ai_api_key | text (encrypted) | User's own API key |
| ai_model | text | e.g. gpt-4o, claude-3-5-sonnet |
| ai_base_url | text | For Ollama or custom endpoints |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `analysis_history` table
| Column | Type | Notes |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK to auth.users |
| youtrack_task_id | text | e.g. PROJ-123 |
| task_title | text | |
| task_status | text | |
| analysis | jsonb | Full 9-section AI output |
| suggested_stage | text | Kanban stage suggestion |
| created_at | timestamptz | |

> **Security:** YouTrack tokens and AI API keys are stored using **Supabase Vault** (pgcrypto encryption) or as encrypted columns. Row Level Security (RLS) ensures users can only access their own rows.

---

## Next.js API Routes

| Method | Route | Description |
|---|---|---|
| GET | `/api/tasks` | Fetch task list from YouTrack using user's stored credentials |
| GET | `/api/tasks/[id]` | Fetch single task details from YouTrack |
| POST | `/api/analyze/[id]` | Run AI analysis on a task, save to history |
| GET | `/api/history` | Fetch user's analysis history from Supabase |
| POST | `/api/settings` | Save/update user settings in Supabase |
| POST | `/api/settings/test-youtrack` | Test YouTrack connection |
| POST | `/api/settings/test-ai` | Test AI provider connection |

All API routes are protected — they verify the Supabase session before executing.

---

## AI Analysis Engine

The backend constructs the MinionTaskCrew prompt by injecting real task data into the template, then calls the configured AI provider.

### Adapter Pattern

```
AIAdapter (interface)
  ├── OpenAIAdapter   → api.openai.com (gpt-4o, gpt-4-turbo, etc.)
  ├── AnthropicAdapter → api.anthropic.com (claude-3-5-sonnet, etc.)
  └── OllamaAdapter   → custom base URL (llama3, mistral, etc.)
```

- Provider and key are fetched from Supabase per user at request time
- Keys are never exposed to the client — all AI calls happen server-side in API routes
- Response is parsed into the structured 9-section output and stored as JSONB

---

## Frontend Screens

### 1. Auth Pages
- `/login` — Email/password login (shadcn Form + Supabase Auth)
- `/register` — Sign up
- `/forgot-password` — Password reset via Supabase

### 2. Dashboard (`/`)
- Task list fetched from YouTrack
- Each task card shows: title, status badge, tags, task type
- Filter bar: by status, tag, type
- Click task → Task Detail page
- PWA install prompt banner

### 3. Task Detail (`/tasks/[id]`)
- Full AI analysis rendered in sections:
  - **Summary** — short paragraph
  - **Task Type** — badge (Bug Fix / Feature / Refactor / etc.)
  - **What Needs to Be Done** — checklist
  - **Step-by-Step Plan** — numbered list with code snippets
  - **Suggested Kanban Stage** — highlighted badge
  - **Environment Mapping** — Dev / Staging / Production
  - **Technical Notes** — bullet list
  - **Risks / Blockers** — bullet list
  - **Kanban Automation Hint** — prominent stage badge
- "Open in YouTrack" button (deep link)
- "Re-analyze" button
- "View History" link

### 4. Settings (`/settings`)
- **YouTrack** section: URL, token, project ID, Test Connection button
- **AI Provider** section: provider dropdown, API key, model, base URL, Test button
- All saved to Supabase on submit

### 5. History (`/history`)
- List of past analyses with task ID, title, date, suggested stage
- Click to view cached analysis (no re-fetch needed)

---

## PWA Configuration

- [`next.config.js`](minion-task-crew/next.config.js) — `next-pwa` plugin config
- [`public/manifest.json`](minion-task-crew/public/manifest.json) — app name, icons, `display: standalone`, theme color
- Workbox strategy: **Cache First** for static assets, **Network First** for API data
- Installable on:
  - **Android** — Chrome install prompt
  - **iOS** — Safari "Add to Home Screen"

---

## Project Structure

```
minion-task-crew/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── forgot-password/page.tsx
│   ├── (dashboard)/
│   │   ├── page.tsx                  # Dashboard
│   │   ├── tasks/[id]/page.tsx       # Task Detail + Analysis
│   │   ├── history/page.tsx          # Analysis History
│   │   └── settings/page.tsx         # Settings
│   ├── api/
│   │   ├── tasks/route.ts
│   │   ├── tasks/[id]/route.ts
│   │   ├── analyze/[id]/route.ts
│   │   ├── history/route.ts
│   │   └── settings/route.ts
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/                           # shadcn/ui components
│   ├── TaskCard.tsx
│   ├── AnalysisView.tsx
│   ├── KanbanStageBadge.tsx
│   ├── SettingsForm.tsx
│   └── HistoryList.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts                 # Browser Supabase client
│   │   └── server.ts                 # Server Supabase client
│   ├── ai/
│   │   ├── AIAdapter.ts
│   │   ├── OpenAIAdapter.ts
│   │   ├── AnthropicAdapter.ts
│   │   └── OllamaAdapter.ts
│   ├── youtrack/
│   │   └── youtrackService.ts
│   └── prompt/
│       └── promptBuilder.ts          # MinionTaskCrew prompt template
├── public/
│   ├── manifest.json
│   └── icons/
├── supabase/
│   └── migrations/
│       ├── 001_user_settings.sql
│       └── 002_analysis_history.sql
├── next.config.js
├── tailwind.config.ts
└── package.json
```

---

## Implementation Phases

### Phase 1 — Foundation
- [ ] Scaffold Next.js 14 app with Tailwind + shadcn/ui
- [ ] Configure Supabase project (Auth + DB + RLS policies)
- [ ] Build Auth pages (login, register, forgot password)
- [ ] Build Settings page with YouTrack + AI config saved to Supabase
- [ ] Add PWA manifest + next-pwa service worker

### Phase 2 — Core Features
- [ ] Build YouTrack service (fetch task list + task detail)
- [ ] Build AI adapter layer (OpenAI first, then Anthropic + Ollama)
- [ ] Build prompt builder (MinionTaskCrew template injection)
- [ ] Build `/api/analyze/[id]` route
- [ ] Build Dashboard task list view
- [ ] Build Task Detail + Analysis view

### Phase 3 — History & Polish
- [ ] Build Analysis History page
- [ ] Add offline caching via Workbox
- [ ] Add "Open in YouTrack" deep links
- [ ] Add Re-analyze button
- [ ] Mobile responsiveness pass
- [ ] Deploy to Vercel + Supabase Cloud

---

## Risks & Considerations

| Risk | Mitigation |
|---|---|
| YouTrack CORS restrictions | All YouTrack calls go through Next.js API routes server-side |
| AI key security | Keys stored encrypted in Supabase Vault, never sent to client |
| Supabase RLS misconfiguration | Write and test RLS policies before storing any credentials |
| PWA on iOS Safari limitations | Use cache-first strategy; test Add to Home Screen flow |
| Ollama requires local server | Document setup; default to OpenAI if base URL not set |
| YouTrack API rate limits | Cache task list in Supabase, add debounce on re-analyze |
