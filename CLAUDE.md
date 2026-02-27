# CLAUDE.md — FunRetro

## Project Overview

FunRetro is a real-time retrospective board for agile teams (7-15 people). Link-based access (no auth), fully customizable columns, AI-powered insights, and action item tracking.

## Tech Stack

- **Framework**: Next.js 16 (App Router) + TypeScript (strict)
- **Styling**: Tailwind CSS v4 + shadcn/ui (New York style)
- **Database**: Supabase (PostgreSQL + Realtime + Storage)
- **AI**: OpenAI API (gpt-4o) — server-side only
- **Drag & Drop**: @dnd-kit
- **State**: React Context (`board-provider.tsx`) + Supabase Realtime subscriptions
- **Deployment**: Vercel

## Commands

```bash
npm run dev        # Start dev server (Turbopack)
npm run build      # Production build
npm run start      # Start production server
npm run lint       # Run ESLint
```

## Project Structure

```
src/
├── app/
│   ├── actions/board.ts          # Server action: board creation
│   ├── api/ai/
│   │   ├── summarize/route.ts    # POST: AI retro summary (themes, sentiment, actions)
│   │   └── cluster/route.ts      # POST: AI card clustering by theme
│   ├── board/[slug]/page.tsx     # Board page (server component, fetches initial data)
│   ├── layout.tsx                # Root layout (ThemeProvider, TooltipProvider, Toaster)
│   ├── page.tsx                  # Landing page (template picker, board creation)
│   └── globals.css               # Tailwind imports + custom animations
├── components/
│   ├── ui/                       # shadcn/ui primitives (DO NOT edit manually)
│   ├── board-provider.tsx        # Central state: board data, realtime, all mutations
│   ├── board-view.tsx            # Composes header + columns + facilitator bar
│   ├── board-header.tsx          # Title, status badge, timer, presence, AI/export buttons
│   ├── board-columns.tsx         # Column layout with drag-and-drop (DndContext)
│   ├── retro-card.tsx            # Individual card (edit, delete, vote, blur, sortable)
│   ├── add-card-form.tsx         # New card textarea (collecting phase only)
│   ├── facilitator-bar.tsx       # Phase controls, blur/vote/anon toggles
│   ├── join-dialog.tsx           # Name + avatar picker on board join
│   ├── presence-bar.tsx          # Online participant avatars
│   ├── timer.tsx                 # Countdown timer (facilitator controls play/pause/reset)
│   ├── ai-summary-panel.tsx      # Sheet: AI themes, sentiment, suggested actions
│   ├── action-items-panel.tsx    # Sheet: action items with assignee/due date/status
│   ├── template-picker.tsx       # Template selection grid for board creation
│   ├── column-editor.tsx         # Column customization (name, color, emoji)
│   ├── create-board-form.tsx     # Full board creation form
│   ├── header.tsx                # App header with logo + dark mode toggle
│   └── theme-provider.tsx        # next-themes wrapper
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Browser Supabase client
│   │   ├── server.ts             # Server Supabase client (uses cookies)
│   │   └── middleware.ts         # Middleware session helper
│   ├── types/database.ts         # All TypeScript types and interfaces
│   ├── avatars.ts                # Avatar emoji sets + seeded selection
│   ├── export.ts                 # Markdown/JSON export + download helper
│   ├── session.ts                # localStorage session management (ID, name, avatar)
│   └── utils.ts                  # cn() helper (clsx + tailwind-merge)
supabase/
└── schema.sql                    # Full DB schema, RLS policies, seed templates
```

## Architecture Decisions

- **No auth**: Participants identified by `session_id` (random nanoid in localStorage). Facilitator identified by secret `facilitator_token` in URL query param.
- **Realtime**: One Supabase channel per board (`board:{boardId}`). Uses presence (who's online), postgres_changes (card/vote/board/action_item mutations).
- **State management**: Single `BoardProvider` context holds all board state and exposes mutation functions. No Redux/Zustand — context + Supabase realtime is sufficient.
- **AI is optional**: OpenAI client is lazy-initialized. App works fully without `OPENAI_API_KEY` set — AI features just fail at call time.
- **Board lifecycle**: `collecting → voting → discussing → closed`. Facilitator advances phases via the facilitator bar.

## Key Patterns

- **Server Components** for initial data fetching (board page, landing page)
- **Client Components** for interactive UI (all components under `components/`)
- **Server Actions** for mutations that need server-side validation (`actions/board.ts`)
- **API Routes** only for AI endpoints (need streaming/external API calls)
- **shadcn/ui components** in `components/ui/` — these are generated, don't edit them manually. Add new ones with `npx shadcn@latest add <component>`
- **Toast notifications** via sonner for user feedback on mutations
- **Drag-and-drop** via @dnd-kit with `useSortable` on cards and `DndContext` wrapping columns

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL     # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY # Supabase anonymous key
OPENAI_API_KEY                # OpenAI API key (optional, for AI features)
```

Copy `.env.local.example` to `.env.local` and fill in values.

## Database

Schema is in `supabase/schema.sql`. Run it in the Supabase SQL editor to set up tables, RLS policies, indexes, realtime subscriptions, and seed 6 built-in templates.

Tables: `boards`, `columns`, `cards`, `votes`, `action_items`, `board_templates`

All tables have permissive RLS (public read/write) since access is link-based, not auth-based.

## Conventions

- Use `@/*` import alias (maps to `src/*`)
- Component files are kebab-case (`board-header.tsx`)
- Types live in `src/lib/types/database.ts`
- All client components must have `"use client"` directive
- Use `useBoardContext()` to access board state in any board component
- Use `toast` from `sonner` for user-facing notifications
- Prefer `lucide-react` for icons
