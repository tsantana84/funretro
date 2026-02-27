# FunRetro — Retro Board Design Document

**Date**: 2026-02-27
**Status**: Approved

## Overview

A feature-rich retrospective board for medium-sized teams (7-15 people). Supports async card contribution + real-time facilitated sessions. Link-based access (no auth required). Fully customizable board columns with pre-built templates.

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript (strict)
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: Supabase PostgreSQL + Row Level Security
- **Realtime**: Supabase Realtime (channels per board — presence, broadcast, postgres changes)
- **AI**: Claude API (server-side via Next.js API routes)
- **Drag & Drop**: @dnd-kit
- **Avatars**: Pre-generated fun avatar set in Supabase Storage
- **Deployment**: Vercel

## Architecture

Single Next.js monolith + Supabase. One repo, one deployment.

```
Next.js App (App Router, Server Components, API Routes)
  ├── Pages/UI (React + Tailwind + shadcn/ui)
  ├── API Routes (/api/boards, /api/cards, /api/ai/*)
  └── Server Actions (mutations)
        │
        ▼
    Supabase
      ├── PostgreSQL (data persistence)
      ├── Realtime (WebSocket channels per board)
      └── Storage (avatar images)
        │
        ▼
    Claude API (theme clustering, summaries, sentiment)
```

### Realtime Strategy

- One Supabase channel per board (`board:{boardId}`)
- **Presence**: track online participants + avatars
- **Broadcast**: card CRUD, votes, phase changes, timer sync
- **Postgres Changes**: subscribe to table changes for persistence confirmation

## Data Model

### Board
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | PK |
| slug | text | Unique, used in URL |
| title | text | |
| created_at | timestamptz | |
| facilitator_token | text | Secret token granting facilitator controls |
| settings | jsonb | anonymous mode, max votes, timer defaults |
| status | enum | draft, collecting, voting, discussing, closed |

### Column
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | PK |
| board_id | uuid | FK → Board |
| title | text | |
| color | text | Hex color |
| icon | text | Emoji |
| sort_order | int | |
| description | text | Optional helper text |

### Card
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | PK |
| column_id | uuid | FK → Column |
| board_id | uuid | FK → Board |
| author_name | text | Display name |
| author_session_id | text | localStorage-based identity |
| author_avatar | text | Avatar identifier |
| text | text | Card content |
| created_at | timestamptz | |
| sort_order | int | |
| cluster_id | uuid | Nullable, for AI grouping |

### Vote
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | PK |
| card_id | uuid | FK → Card |
| session_id | text | Voter identity |
| created_at | timestamptz | |

### ActionItem
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | PK |
| board_id | uuid | FK → Board |
| card_id | uuid | Nullable FK → Card |
| text | text | |
| assignee | text | |
| due_date | date | Nullable |
| status | enum | open, in_progress, done |
| carried_from_board_id | uuid | Nullable, lineage tracking |
| created_at | timestamptz | |

### BoardTemplate
| Field | Type | Notes |
|-------|------|-------|
| id | uuid | PK |
| name | text | |
| columns | jsonb | Array of {title, color, icon} |
| is_built_in | boolean | |

## Key Design Decisions

1. **Session-based identity** (`session_id` in localStorage + cookie) — no auth friction
2. **Facilitator token** in URL grants host powers (separate "host link" vs "participant link")
3. **`cluster_id`** on cards enables AI-powered theme grouping
4. **`carried_from_board_id`** tracks action item lineage across retros
5. **Avatar system**: pre-generated fun avatars, selected on join, shown throughout the UI

## Features

### Board Creation & Templates
- Pre-built templates: Start/Stop/Continue, Mad/Sad/Glad, 4Ls, Went Well/Improve/Actions, Sailboat, DAKI
- Fully custom columns: add/remove/reorder, pick colors from palette, pick emoji icons
- Save custom templates for reuse

### Card Management
- Add cards to any column
- Edit/delete your own cards
- Anonymous mode (facilitator toggle — hides author names)
- Card blur mode: cards hidden until facilitator reveals (prevents anchoring bias)
- Drag-and-drop reordering within and across columns

### Voting
- Configurable vote limit per person (default: 5)
- Visual vote indicators (dots/count)
- Facilitator can lock/unlock voting
- Sort cards by votes during discussion phase

### Timer & Facilitation
- Configurable countdown timer per phase
- Visual timer visible to all participants
- Phase controls: collecting → voting → discussing → closed
- Focus mode: facilitator highlights card being discussed

### Real-time Collaboration
- Live card additions/edits/deletes
- Presence indicators (who's online + avatars)
- Typing indicator

### Avatar System
- Grid of ~12 fun avatars to choose from on join
- Avatars rotate per board for variety
- Shown next to cards, in presence bar, on action items
- "More avatars" button to get fresh options

### AI Features (Claude API)
- **Theme clustering**: group similar cards automatically
- **Sentiment analysis**: detect tone per column/board
- **Smart summary**: generate retro summary with key themes and suggested actions
- **Action item suggestions**: AI proposes action items from discussion cards

### Action Items
- Create linked to specific cards
- Assign owner + optional due date
- Track status: open → in_progress → done
- Carry over incomplete items to next retro
- Dashboard view across retros

### Export & History
- Export as PDF, Markdown, or JSON
- Board history: browse past retros
- Trend analytics: recurring themes across retros

## UI Design

### Key Screens
1. **Landing / Create Board**: template picker, column preview, board title input
2. **Join Board**: name entry + avatar selection grid
3. **Main Board**: multi-column card layout, facilitator bar, timer, presence indicators
4. **AI Summary**: key themes, sentiment bar, suggested actions, export options

### Design Principles
- Clean, modern, card-based layout with generous spacing
- Dark mode support (toggle in header)
- Responsive: works on tablets for in-person retros
- Smooth animations (card adds, votes, drag-and-drop)
- Color-coded columns with user-chosen palette
- Avatars integrated everywhere for personality and fun

## Security

- Facilitator token kept secret (only in facilitator's URL)
- Session IDs are random UUIDs, not guessable
- Supabase RLS policies: participants can only modify their own cards
- Rate limiting on API routes (card creation, voting)
- Input sanitization on all text fields (XSS prevention)
- Board slugs are random, not guessable
