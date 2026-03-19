# 🤖 MinionTaskCrew

AI-powered YouTrack task analysis dashboard — a Progressive Web App (PWA) built with **Next.js**, **shadcn/ui**, **Tailwind CSS**, and **Supabase**.

---

## Features

- 🔐 **Auth** — Email/password login via Supabase Auth
- 📋 **Task Dashboard** — Fetch and browse your YouTrack tasks
- 🤖 **AI Analysis** — Full 9-section breakdown of each task using the MinionTaskCrew prompt
- 📍 **Kanban Stage Suggestion** — AI recommends where to move the card
- 🗂️ **Analysis History** — All past analyses saved to Supabase
- ⚙️ **Configurable AI** — OpenAI, Anthropic (Claude), or Ollama (local)
- 📱 **PWA** — Installable on iOS and Android

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| UI | shadcn/ui + Tailwind CSS |
| Auth + DB | Supabase |
| AI | OpenAI / Anthropic / Ollama |
| PWA | next-pwa + Workbox |

---

## Getting Started

### 1. Clone and install

```bash
git clone <repo>
cd minion-task-crew
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Run the migrations in `supabase/migrations/` in the Supabase SQL editor:
   - `001_user_settings.sql`
   - `002_analysis_history.sql`
3. Copy your project URL and anon key

### 3. Configure environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## YouTrack Setup

1. Go to your YouTrack instance → **Profile → Account Security → Tokens**
2. Create a **Permanent Token** with `YouTrack` scope
3. In the app, go to **Settings** and enter:
   - Your YouTrack instance URL (e.g. `https://yourteam.youtrack.cloud`)
   - Your permanent token
   - Your project ID (e.g. `MY-PROJECT`)

---

## AI Provider Setup

In **Settings**, choose your provider:

| Provider | Where to get API key |
|---|---|
| OpenAI | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| Anthropic | [console.anthropic.com](https://console.anthropic.com) |
| Ollama | Run locally: `ollama serve` — no key needed |

---

## PWA Installation

- **Android (Chrome):** Tap the install banner or browser menu → "Add to Home Screen"
- **iOS (Safari):** Tap Share → "Add to Home Screen"

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Dashboard
│   ├── login/page.tsx              # Login
│   ├── register/page.tsx           # Register
│   ├── forgot-password/page.tsx    # Password reset
│   ├── settings/page.tsx           # Settings
│   ├── history/page.tsx            # Analysis history
│   ├── tasks/[id]/page.tsx         # Task detail + AI analysis
│   ├── auth/callback/route.ts      # Supabase auth callback
│   └── api/
│       ├── tasks/route.ts
│       ├── analyze/[id]/route.ts
│       ├── history/route.ts
│       └── settings/route.ts
├── lib/
│   ├── supabase/                   # Supabase clients
│   ├── youtrack/                   # YouTrack API service
│   ├── ai/                         # AI adapters (OpenAI, Anthropic, Ollama)
│   ├── prompt/                     # MinionTaskCrew prompt builder
│   ├── types.ts                    # Shared TypeScript types
│   └── utils.ts                    # cn() utility
└── middleware.ts                   # Auth protection
```

---

## Deployment

### Vercel (recommended)

```bash
npm install -g vercel
vercel
```

Set the same environment variables in the Vercel dashboard.

---

## License

MIT
