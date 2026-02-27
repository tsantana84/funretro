# FunRetro Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a feature-rich real-time retrospective board with AI-powered insights, customizable columns, voting, timer/facilitation controls, avatars, and action item tracking.

**Architecture:** Next.js 15 App Router monolith with Supabase (Postgres + Realtime + Storage). Server-side AI via Claude API routes. Session-based identity (no auth). Link-based board access with separate facilitator token for host controls.

**Tech Stack:** Next.js 15, TypeScript (strict), Tailwind CSS, shadcn/ui, Supabase (postgres + realtime + storage), @dnd-kit, @anthropic-ai/sdk, Vercel

**Design doc:** `docs/plans/2026-02-27-funretro-design.md`

---

## Phase 1: Project Scaffold & Database

### Task 1: Initialize Next.js project

**Step 1: Create Next.js app**

Run:
```bash
cd /Users/thiagosantana/projects/cint/funretro
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```

Accept defaults. This creates the Next.js 15 scaffold with App Router, TypeScript, Tailwind, and ESLint.

**Step 2: Verify it runs**

Run: `npm run dev`
Expected: App starts on localhost:3000 with the default Next.js page.

**Step 3: Initialize git**

Run:
```bash
git init
git add -A
git commit -m "chore: initialize Next.js 15 project with TypeScript and Tailwind"
```

---

### Task 2: Install core dependencies

**Step 1: Install dependencies**

Run:
```bash
npm install @supabase/supabase-js @supabase/ssr @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities @anthropic-ai/sdk nanoid lucide-react next-themes
```

- `@supabase/supabase-js` — Supabase client
- `@supabase/ssr` — Supabase SSR helpers for Next.js
- `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities` — drag and drop
- `@anthropic-ai/sdk` — Claude API
- `nanoid` — generate short slugs
- `lucide-react` — icons
- `next-themes` — dark mode

**Step 2: Install shadcn/ui**

Run:
```bash
npx shadcn@latest init -d
```

Accept defaults (New York style, zinc base color).

**Step 3: Add shadcn components we'll need**

Run:
```bash
npx shadcn@latest add button card input label dialog dropdown-menu popover avatar badge separator tooltip textarea tabs scroll-area progress sheet select switch
```

**Step 4: Commit**

Run:
```bash
git add -A
git commit -m "chore: install core dependencies and shadcn/ui components"
```

---

### Task 3: Set up Supabase client utilities

**Files:**
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/middleware.ts`
- Create: `.env.local.example`

**Step 1: Create `.env.local.example`**

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
ANTHROPIC_API_KEY=your-anthropic-api-key
```

The user must create `.env.local` with real values from their Supabase project.

**Step 2: Create browser Supabase client**

Create `src/lib/supabase/client.ts`:

```typescript
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

**Step 3: Create server Supabase client**

Create `src/lib/supabase/server.ts`:

```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `setAll` method is called from a Server Component.
            // This can be ignored if you have middleware refreshing sessions.
          }
        },
      },
    }
  );
}
```

**Step 4: Create middleware helper**

Create `src/lib/supabase/middleware.ts`:

```typescript
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  return supabaseResponse;
}
```

**Step 5: Commit**

```bash
git add -A
git commit -m "feat: add Supabase client utilities for browser, server, and middleware"
```

---

### Task 4: Create database types and schema SQL

**Files:**
- Create: `src/lib/types/database.ts`
- Create: `supabase/schema.sql`

**Step 1: Create TypeScript types**

Create `src/lib/types/database.ts`:

```typescript
export type BoardStatus = "draft" | "collecting" | "voting" | "discussing" | "closed";
export type ActionItemStatus = "open" | "in_progress" | "done";

export interface BoardSettings {
  anonymous: boolean;
  maxVotesPerPerson: number;
  timerDurationSeconds: number;
  cardsBlurred: boolean;
  votingLocked: boolean;
}

export const DEFAULT_BOARD_SETTINGS: BoardSettings = {
  anonymous: false,
  maxVotesPerPerson: 5,
  timerDurationSeconds: 300,
  cardsBlurred: false,
  votingLocked: false,
};

export interface Board {
  id: string;
  slug: string;
  title: string;
  created_at: string;
  facilitator_token: string;
  settings: BoardSettings;
  status: BoardStatus;
}

export interface Column {
  id: string;
  board_id: string;
  title: string;
  color: string;
  icon: string;
  sort_order: number;
  description: string | null;
}

export interface Card {
  id: string;
  column_id: string;
  board_id: string;
  author_name: string;
  author_session_id: string;
  author_avatar: string;
  text: string;
  created_at: string;
  sort_order: number;
  cluster_id: string | null;
}

export interface Vote {
  id: string;
  card_id: string;
  session_id: string;
  created_at: string;
}

export interface ActionItem {
  id: string;
  board_id: string;
  card_id: string | null;
  text: string;
  assignee: string;
  due_date: string | null;
  status: ActionItemStatus;
  carried_from_board_id: string | null;
  created_at: string;
}

export interface BoardTemplate {
  id: string;
  name: string;
  columns: { title: string; color: string; icon: string }[];
  is_built_in: boolean;
}

// Card with its vote count for display
export interface CardWithVotes extends Card {
  votes: number;
  hasVoted: boolean;
}

// Column with its cards for display
export interface ColumnWithCards extends Column {
  cards: CardWithVotes[];
}
```

**Step 2: Create SQL schema**

Create `supabase/schema.sql`:

```sql
-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Board status enum
create type board_status as enum ('draft', 'collecting', 'voting', 'discussing', 'closed');

-- Action item status enum
create type action_item_status as enum ('open', 'in_progress', 'done');

-- Boards
create table boards (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  title text not null,
  created_at timestamptz default now(),
  facilitator_token text not null,
  settings jsonb not null default '{"anonymous": false, "maxVotesPerPerson": 5, "timerDurationSeconds": 300, "cardsBlurred": false, "votingLocked": false}'::jsonb,
  status board_status not null default 'collecting'
);

-- Columns
create table columns (
  id uuid primary key default uuid_generate_v4(),
  board_id uuid not null references boards(id) on delete cascade,
  title text not null,
  color text not null default '#6366f1',
  icon text not null default '💬',
  sort_order int not null default 0,
  description text
);

-- Cards
create table cards (
  id uuid primary key default uuid_generate_v4(),
  column_id uuid not null references columns(id) on delete cascade,
  board_id uuid not null references boards(id) on delete cascade,
  author_name text not null,
  author_session_id text not null,
  author_avatar text not null default '🤖',
  text text not null,
  created_at timestamptz default now(),
  sort_order int not null default 0,
  cluster_id uuid
);

-- Votes
create table votes (
  id uuid primary key default uuid_generate_v4(),
  card_id uuid not null references cards(id) on delete cascade,
  session_id text not null,
  created_at timestamptz default now(),
  unique(card_id, session_id)
);

-- Action items
create table action_items (
  id uuid primary key default uuid_generate_v4(),
  board_id uuid not null references boards(id) on delete cascade,
  card_id uuid references cards(id) on delete set null,
  text text not null,
  assignee text not null default '',
  due_date date,
  status action_item_status not null default 'open',
  carried_from_board_id uuid references boards(id) on delete set null,
  created_at timestamptz default now()
);

-- Board templates
create table board_templates (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  columns jsonb not null default '[]'::jsonb,
  is_built_in boolean not null default false
);

-- Indexes
create index idx_columns_board_id on columns(board_id);
create index idx_cards_board_id on cards(board_id);
create index idx_cards_column_id on cards(column_id);
create index idx_votes_card_id on votes(card_id);
create index idx_votes_session_id on votes(session_id);
create index idx_action_items_board_id on action_items(board_id);
create index idx_boards_slug on boards(slug);

-- Enable realtime for all tables
alter publication supabase_realtime add table boards;
alter publication supabase_realtime add table columns;
alter publication supabase_realtime add table cards;
alter publication supabase_realtime add table votes;
alter publication supabase_realtime add table action_items;

-- RLS policies
alter table boards enable row level security;
alter table columns enable row level security;
alter table cards enable row level security;
alter table votes enable row level security;
alter table action_items enable row level security;
alter table board_templates enable row level security;

-- Public read access (link-based access model)
create policy "Anyone can read boards" on boards for select using (true);
create policy "Anyone can insert boards" on boards for insert with check (true);
create policy "Anyone can update boards" on boards for update using (true);

create policy "Anyone can read columns" on columns for select using (true);
create policy "Anyone can insert columns" on columns for insert with check (true);
create policy "Anyone can update columns" on columns for update using (true);
create policy "Anyone can delete columns" on columns for delete using (true);

create policy "Anyone can read cards" on cards for select using (true);
create policy "Anyone can insert cards" on cards for insert with check (true);
create policy "Anyone can update cards" on cards for update using (true);
create policy "Anyone can delete cards" on cards for delete using (true);

create policy "Anyone can read votes" on votes for select using (true);
create policy "Anyone can insert votes" on votes for insert with check (true);
create policy "Anyone can delete votes" on votes for delete using (true);

create policy "Anyone can read action_items" on action_items for select using (true);
create policy "Anyone can insert action_items" on action_items for insert with check (true);
create policy "Anyone can update action_items" on action_items for update using (true);
create policy "Anyone can delete action_items" on action_items for delete using (true);

create policy "Anyone can read templates" on board_templates for select using (true);
create policy "Anyone can insert templates" on board_templates for insert with check (true);

-- Seed built-in templates
insert into board_templates (name, columns, is_built_in) values
  ('Went Well / To Improve / Action Items', '[{"title": "Went Well", "color": "#22c55e", "icon": "😊"}, {"title": "To Improve", "color": "#ef4444", "icon": "😟"}, {"title": "Action Items", "color": "#3b82f6", "icon": "🎯"}]', true),
  ('Start / Stop / Continue', '[{"title": "Start", "color": "#22c55e", "icon": "▶️"}, {"title": "Stop", "color": "#ef4444", "icon": "⏹️"}, {"title": "Continue", "color": "#3b82f6", "icon": "🔄"}]', true),
  ('Mad / Sad / Glad', '[{"title": "Mad", "color": "#ef4444", "icon": "😡"}, {"title": "Sad", "color": "#6366f1", "icon": "😢"}, {"title": "Glad", "color": "#22c55e", "icon": "😊"}]', true),
  ('4Ls (Liked, Learned, Lacked, Longed For)', '[{"title": "Liked", "color": "#22c55e", "icon": "👍"}, {"title": "Learned", "color": "#3b82f6", "icon": "📚"}, {"title": "Lacked", "color": "#ef4444", "icon": "❌"}, {"title": "Longed For", "color": "#f59e0b", "icon": "💭"}]', true),
  ('Sailboat', '[{"title": "Wind (Helps)", "color": "#22c55e", "icon": "💨"}, {"title": "Anchor (Slows)", "color": "#ef4444", "icon": "⚓"}, {"title": "Rocks (Risks)", "color": "#f59e0b", "icon": "🪨"}, {"title": "Island (Goals)", "color": "#3b82f6", "icon": "🏝️"}]', true),
  ('DAKI (Drop, Add, Keep, Improve)', '[{"title": "Drop", "color": "#ef4444", "icon": "🗑️"}, {"title": "Add", "color": "#22c55e", "icon": "➕"}, {"title": "Keep", "color": "#3b82f6", "icon": "✅"}, {"title": "Improve", "color": "#f59e0b", "icon": "📈"}]', true);
```

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: add database types and SQL schema with built-in templates"
```

---

### Task 5: Create session identity utilities

**Files:**
- Create: `src/lib/session.ts`
- Create: `src/lib/avatars.ts`

**Step 1: Create session manager**

Create `src/lib/session.ts`:

```typescript
import { nanoid } from "nanoid";

const SESSION_KEY = "funretro_session_id";
const NAME_KEY = "funretro_display_name";
const AVATAR_KEY = "funretro_avatar";

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = nanoid();
    localStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

export function getDisplayName(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(NAME_KEY);
}

export function setDisplayName(name: string): void {
  localStorage.setItem(NAME_KEY, name);
}

export function getAvatar(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(AVATAR_KEY);
}

export function setAvatar(avatar: string): void {
  localStorage.setItem(AVATAR_KEY, avatar);
}

export function getSessionInfo() {
  return {
    sessionId: getSessionId(),
    displayName: getDisplayName(),
    avatar: getAvatar(),
  };
}
```

**Step 2: Create avatar constants**

Create `src/lib/avatars.ts`:

```typescript
export const AVATAR_SETS: string[][] = [
  ["🤖", "🐱", "🦊", "🐸", "🦄", "🐼", "🦁", "🐙", "🦋", "🎃", "🐲", "🦉"],
  ["🐶", "🐯", "🦈", "🐧", "🦩", "🐨", "🦝", "🐳", "🦜", "👻", "🦖", "🐝"],
  ["🐰", "🐻", "🦀", "🐢", "🦚", "🐮", "🦥", "🐬", "🦎", "🎭", "🦕", "🐞"],
];

export function getAvatarSet(seed: string): string[] {
  // Use the board slug as seed to get a consistent set per board
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  const index = Math.abs(hash) % AVATAR_SETS.length;
  return AVATAR_SETS[index];
}

export function getRandomAvatarSet(): string[] {
  // Flatten all sets and pick 12 random
  const all = AVATAR_SETS.flat();
  const shuffled = [...all].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 12);
}
```

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: add session identity and avatar utilities"
```

---

## Phase 2: Board Creation & Landing Page

### Task 6: Create the app layout and theme provider

**Files:**
- Modify: `src/app/layout.tsx`
- Create: `src/components/theme-provider.tsx`
- Create: `src/components/header.tsx`

**Step 1: Create theme provider**

Create `src/components/theme-provider.tsx`:

```typescript
"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

**Step 2: Create header component**

Create `src/components/header.tsx`:

```typescript
"use client";

import { Moon, Sun, RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function Header() {
  const { theme, setTheme } = useTheme();

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <RotateCcw className="h-6 w-6 text-primary" />
          FunRetro
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </div>
    </header>
  );
}
```

**Step 3: Update root layout**

Replace `src/app/layout.tsx`:

```typescript
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Header } from "@/components/header";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FunRetro — Team Retrospectives",
  description: "A feature-rich retrospective board for agile teams",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Header />
          <main className="min-h-[calc(100vh-3.5rem)]">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

**Step 4: Commit**

```bash
git add -A
git commit -m "feat: add app layout with theme provider and header"
```

---

### Task 7: Build the landing page with board creation

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/app/actions/board.ts`
- Create: `src/components/template-picker.tsx`
- Create: `src/components/column-editor.tsx`

**Step 1: Create board server actions**

Create `src/app/actions/board.ts`:

```typescript
"use server";

import { createClient } from "@/lib/supabase/server";
import { nanoid } from "nanoid";
import { redirect } from "next/navigation";
import { DEFAULT_BOARD_SETTINGS } from "@/lib/types/database";

export async function createBoard(formData: FormData) {
  const supabase = await createClient();
  const title = formData.get("title") as string;
  const columnsJson = formData.get("columns") as string;

  if (!title?.trim()) {
    throw new Error("Board title is required");
  }

  const columns = JSON.parse(columnsJson) as {
    title: string;
    color: string;
    icon: string;
  }[];

  if (columns.length === 0) {
    throw new Error("At least one column is required");
  }

  const slug = nanoid(10);
  const facilitatorToken = nanoid(21);

  const { data: board, error: boardError } = await supabase
    .from("boards")
    .insert({
      slug,
      title: title.trim(),
      facilitator_token: facilitatorToken,
      settings: DEFAULT_BOARD_SETTINGS,
      status: "collecting",
    })
    .select()
    .single();

  if (boardError) throw new Error(boardError.message);

  const columnInserts = columns.map((col, index) => ({
    board_id: board.id,
    title: col.title,
    color: col.color,
    icon: col.icon,
    sort_order: index,
  }));

  const { error: colError } = await supabase
    .from("columns")
    .insert(columnInserts);

  if (colError) throw new Error(colError.message);

  redirect(`/board/${slug}?facilitator=${facilitatorToken}`);
}
```

**Step 2: Create template picker component**

Create `src/components/template-picker.tsx`:

```typescript
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { BoardTemplate } from "@/lib/types/database";

interface TemplatPickerProps {
  templates: BoardTemplate[];
  selectedId: string | null;
  onSelect: (template: BoardTemplate) => void;
}

export function TemplatePicker({ templates, selectedId, onSelect }: TemplatPickerProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {templates.map((template) => (
        <Card
          key={template.id}
          className={cn(
            "cursor-pointer transition-all hover:ring-2 hover:ring-primary/50",
            selectedId === template.id && "ring-2 ring-primary"
          )}
          onClick={() => onSelect(template)}
        >
          <CardContent className="p-4">
            <div className="flex gap-1 mb-2 text-xl">
              {template.columns.slice(0, 4).map((col, i) => (
                <span key={i}>{col.icon}</span>
              ))}
            </div>
            <p className="text-sm font-medium leading-tight">{template.name}</p>
          </CardContent>
        </Card>
      ))}
      <Card
        className={cn(
          "cursor-pointer transition-all hover:ring-2 hover:ring-primary/50 border-dashed",
          selectedId === "custom" && "ring-2 ring-primary"
        )}
        onClick={() =>
          onSelect({
            id: "custom",
            name: "Custom",
            columns: [
              { title: "Column 1", color: "#22c55e", icon: "💬" },
              { title: "Column 2", color: "#ef4444", icon: "💬" },
              { title: "Column 3", color: "#3b82f6", icon: "💬" },
            ],
            is_built_in: false,
          })
        }
      >
        <CardContent className="p-4">
          <div className="text-xl mb-2">✏️</div>
          <p className="text-sm font-medium">Custom</p>
        </CardContent>
      </Card>
    </div>
  );
}
```

**Step 3: Create column editor component**

Create `src/components/column-editor.tsx`:

```typescript
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, X, GripVertical } from "lucide-react";

const COLOR_PALETTE = [
  "#22c55e", "#ef4444", "#3b82f6", "#f59e0b", "#6366f1",
  "#ec4899", "#14b8a6", "#f97316", "#8b5cf6", "#06b6d4",
];

const EMOJI_OPTIONS = [
  "💬", "😊", "😟", "🎯", "▶️", "⏹️", "🔄", "😡", "😢", "👍",
  "📚", "❌", "💭", "💨", "⚓", "🪨", "🏝️", "🗑️", "➕", "✅", "📈",
];

export interface ColumnConfig {
  title: string;
  color: string;
  icon: string;
}

interface ColumnEditorProps {
  columns: ColumnConfig[];
  onChange: (columns: ColumnConfig[]) => void;
}

export function ColumnEditor({ columns, onChange }: ColumnEditorProps) {
  const [editingEmoji, setEditingEmoji] = useState<number | null>(null);

  const updateColumn = (index: number, updates: Partial<ColumnConfig>) => {
    const updated = columns.map((col, i) =>
      i === index ? { ...col, ...updates } : col
    );
    onChange(updated);
  };

  const addColumn = () => {
    if (columns.length >= 6) return;
    onChange([
      ...columns,
      {
        title: `Column ${columns.length + 1}`,
        color: COLOR_PALETTE[columns.length % COLOR_PALETTE.length],
        icon: "💬",
      },
    ]);
  };

  const removeColumn = (index: number) => {
    if (columns.length <= 1) return;
    onChange(columns.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {columns.map((col, index) => (
        <div key={index} className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />

          <div className="relative">
            <button
              type="button"
              className="text-xl p-1 hover:bg-muted rounded"
              onClick={() =>
                setEditingEmoji(editingEmoji === index ? null : index)
              }
            >
              {col.icon}
            </button>
            {editingEmoji === index && (
              <div className="absolute top-full left-0 z-50 mt-1 p-2 bg-popover border rounded-lg shadow-lg grid grid-cols-7 gap-1">
                {EMOJI_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="text-lg p-1 hover:bg-muted rounded"
                    onClick={() => {
                      updateColumn(index, { icon: emoji });
                      setEditingEmoji(null);
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Input
            value={col.title}
            onChange={(e) => updateColumn(index, { title: e.target.value })}
            className="flex-1"
            placeholder="Column name"
          />

          <div className="flex gap-1 shrink-0">
            {COLOR_PALETTE.slice(0, 5).map((color) => (
              <button
                key={color}
                type="button"
                className={`w-6 h-6 rounded-full border-2 transition-all ${
                  col.color === color ? "border-foreground scale-110" : "border-transparent"
                }`}
                style={{ backgroundColor: color }}
                onClick={() => updateColumn(index, { color })}
              />
            ))}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => removeColumn(index)}
            disabled={columns.length <= 1}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}

      {columns.length < 6 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addColumn}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-1" /> Add Column
        </Button>
      )}
    </div>
  );
}
```

**Step 4: Build the landing page**

Replace `src/app/page.tsx`:

```typescript
import { createClient } from "@/lib/supabase/server";
import { CreateBoardForm } from "@/components/create-board-form";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: templates } = await supabase
    .from("board_templates")
    .select("*")
    .eq("is_built_in", true)
    .order("name");

  return (
    <div className="container max-w-2xl mx-auto py-12 px-4">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-2">FunRetro</h1>
        <p className="text-muted-foreground text-lg">
          Create a retrospective board for your team
        </p>
      </div>
      <CreateBoardForm templates={templates ?? []} />
    </div>
  );
}
```

**Step 5: Create the CreateBoardForm client component**

Create `src/components/create-board-form.tsx`:

```typescript
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { TemplatePicker } from "@/components/template-picker";
import { ColumnEditor, type ColumnConfig } from "@/components/column-editor";
import { createBoard } from "@/app/actions/board";
import type { BoardTemplate } from "@/lib/types/database";

export function CreateBoardForm({ templates }: { templates: BoardTemplate[] }) {
  const [selectedTemplate, setSelectedTemplate] = useState<BoardTemplate | null>(null);
  const [columns, setColumns] = useState<ColumnConfig[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTemplateSelect = (template: BoardTemplate) => {
    setSelectedTemplate(template);
    setColumns(template.columns);
  };

  const handleSubmit = async (formData: FormData) => {
    setIsSubmitting(true);
    formData.set("columns", JSON.stringify(columns));
    try {
      await createBoard(formData);
    } catch {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create a new retrospective</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Board Title</Label>
            <Input
              id="title"
              name="title"
              placeholder="Sprint 42 Retro"
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Choose a template</Label>
            <TemplatePicker
              templates={templates}
              selectedId={selectedTemplate?.id ?? null}
              onSelect={handleTemplateSelect}
            />
          </div>

          {columns.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <Label>Customize columns</Label>
                <ColumnEditor columns={columns} onChange={setColumns} />
              </div>
            </>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={columns.length === 0 || isSubmitting}
          >
            {isSubmitting ? "Creating..." : "Create Board →"}
          </Button>
        </form>

        <Separator className="my-6" />

        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-2">
            Or paste a board link to join
          </p>
          <div className="flex gap-2">
            <Input placeholder="https://funretro.app/board/..." className="flex-1" />
            <Button variant="outline">Go</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
```

**Step 6: Commit**

```bash
git add -A
git commit -m "feat: build landing page with board creation, template picker, and column editor"
```

---

## Phase 3: Board Page — Core Layout & Cards

### Task 8: Create the board page with join flow

**Files:**
- Create: `src/app/board/[slug]/page.tsx`
- Create: `src/components/join-dialog.tsx`
- Create: `src/components/board-provider.tsx`

**Step 1: Create board context provider**

Create `src/components/board-provider.tsx`:

```typescript
"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSessionId, getDisplayName, getAvatar, setDisplayName, setAvatar } from "@/lib/session";
import type { Board, ColumnWithCards, CardWithVotes, ActionItem, BoardSettings } from "@/lib/types/database";
import type { RealtimeChannel } from "@supabase/supabase-js";

interface Participant {
  sessionId: string;
  name: string;
  avatar: string;
}

interface BoardContextType {
  board: Board;
  columns: ColumnWithCards[];
  actionItems: ActionItem[];
  participants: Participant[];
  sessionId: string;
  displayName: string | null;
  avatar: string | null;
  isFacilitator: boolean;
  joinBoard: (name: string, avatar: string) => void;
  addCard: (columnId: string, text: string) => Promise<void>;
  updateCard: (cardId: string, text: string) => Promise<void>;
  deleteCard: (cardId: string) => Promise<void>;
  toggleVote: (cardId: string) => Promise<void>;
  updateBoardSettings: (settings: Partial<BoardSettings>) => Promise<void>;
  updateBoardStatus: (status: Board["status"]) => Promise<void>;
  addActionItem: (text: string, cardId?: string) => Promise<void>;
  updateActionItem: (id: string, updates: Partial<ActionItem>) => Promise<void>;
  deleteActionItem: (id: string) => Promise<void>;
  refreshBoard: () => Promise<void>;
}

const BoardContext = createContext<BoardContextType | null>(null);

export function useBoardContext() {
  const ctx = useContext(BoardContext);
  if (!ctx) throw new Error("useBoardContext must be used within BoardProvider");
  return ctx;
}

interface BoardProviderProps {
  initialBoard: Board;
  initialColumns: ColumnWithCards[];
  initialActionItems: ActionItem[];
  facilitatorToken: string | null;
  children: ReactNode;
}

export function BoardProvider({
  initialBoard,
  initialColumns,
  initialActionItems,
  facilitatorToken,
  children,
}: BoardProviderProps) {
  const [board, setBoard] = useState<Board>(initialBoard);
  const [columns, setColumns] = useState<ColumnWithCards[]>(initialColumns);
  const [actionItems, setActionItems] = useState<ActionItem[]>(initialActionItems);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [displayName, setDisplayNameState] = useState<string | null>(null);
  const [avatarState, setAvatarState] = useState<string | null>(null);

  const sessionId = typeof window !== "undefined" ? getSessionId() : "";
  const isFacilitator = facilitatorToken === board.facilitator_token;
  const supabase = createClient();

  // Initialize session from localStorage
  useEffect(() => {
    setDisplayNameState(getDisplayName());
    setAvatarState(getAvatar());
  }, []);

  const joinBoard = useCallback((name: string, chosenAvatar: string) => {
    setDisplayName(name);
    setAvatar(chosenAvatar);
    setDisplayNameState(name);
    setAvatarState(chosenAvatar);
  }, []);

  // Subscribe to realtime changes
  useEffect(() => {
    if (!displayName) return;

    const channel: RealtimeChannel = supabase
      .channel(`board:${board.id}`, {
        config: { presence: { key: sessionId } },
      })
      .on("presence", { event: "sync" }, () => {
        const presenceState = channel.presenceState();
        const people: Participant[] = [];
        for (const [, presences] of Object.entries(presenceState)) {
          for (const p of presences as { name: string; avatar: string; sessionId: string }[]) {
            people.push({ sessionId: p.sessionId, name: p.name, avatar: p.avatar });
          }
        }
        setParticipants(people);
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cards", filter: `board_id=eq.${board.id}` },
        () => { refreshBoard(); }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "votes" },
        () => { refreshBoard(); }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "boards", filter: `id=eq.${board.id}` },
        (payload) => {
          if (payload.new) setBoard(payload.new as Board);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "action_items", filter: `board_id=eq.${board.id}` },
        () => { refreshBoard(); }
      )
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            sessionId,
            name: displayName,
            avatar: avatarState,
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.id, displayName, avatarState, sessionId]);

  const refreshBoard = useCallback(async () => {
    const [{ data: cols }, { data: cardsData }, { data: votesData }, { data: items }] = await Promise.all([
      supabase.from("columns").select("*").eq("board_id", board.id).order("sort_order"),
      supabase.from("cards").select("*").eq("board_id", board.id).order("sort_order"),
      supabase.from("votes").select("*"),
      supabase.from("action_items").select("*").eq("board_id", board.id).order("created_at"),
    ]);

    if (cols && cardsData) {
      const cards = cardsData as CardWithVotes[];
      const votes = votesData ?? [];

      const columnsWithCards: ColumnWithCards[] = cols.map((col) => ({
        ...col,
        cards: cards
          .filter((c) => c.column_id === col.id)
          .map((c) => ({
            ...c,
            votes: votes.filter((v) => v.card_id === c.id).length,
            hasVoted: votes.some((v) => v.card_id === c.id && v.session_id === sessionId),
          })),
      }));

      setColumns(columnsWithCards);
    }

    if (items) setActionItems(items);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.id, sessionId]);

  const addCard = async (columnId: string, text: string) => {
    if (!displayName || !avatarState) return;
    await supabase.from("cards").insert({
      column_id: columnId,
      board_id: board.id,
      author_name: displayName,
      author_session_id: sessionId,
      author_avatar: avatarState,
      text: text.trim(),
      sort_order: columns.find((c) => c.id === columnId)?.cards.length ?? 0,
    });
  };

  const updateCard = async (cardId: string, text: string) => {
    await supabase.from("cards").update({ text: text.trim() }).eq("id", cardId);
  };

  const deleteCard = async (cardId: string) => {
    await supabase.from("cards").delete().eq("id", cardId);
  };

  const toggleVote = async (cardId: string) => {
    const existing = columns
      .flatMap((c) => c.cards)
      .find((c) => c.id === cardId);

    if (existing?.hasVoted) {
      await supabase.from("votes").delete().eq("card_id", cardId).eq("session_id", sessionId);
    } else {
      // Check vote limit
      const totalVotes = columns
        .flatMap((c) => c.cards)
        .filter((c) => c.hasVoted).length;

      if (totalVotes >= (board.settings.maxVotesPerPerson ?? 5)) return;

      await supabase.from("votes").insert({
        card_id: cardId,
        session_id: sessionId,
      });
    }
  };

  const updateBoardSettings = async (settings: Partial<BoardSettings>) => {
    if (!isFacilitator) return;
    const newSettings = { ...board.settings, ...settings };
    await supabase.from("boards").update({ settings: newSettings }).eq("id", board.id);
  };

  const updateBoardStatus = async (status: Board["status"]) => {
    if (!isFacilitator) return;
    await supabase.from("boards").update({ status }).eq("id", board.id);
  };

  const addActionItem = async (text: string, cardId?: string) => {
    await supabase.from("action_items").insert({
      board_id: board.id,
      card_id: cardId ?? null,
      text: text.trim(),
    });
  };

  const updateActionItem = async (id: string, updates: Partial<ActionItem>) => {
    await supabase.from("action_items").update(updates).eq("id", id);
  };

  const deleteActionItem = async (id: string) => {
    await supabase.from("action_items").delete().eq("id", id);
  };

  return (
    <BoardContext.Provider
      value={{
        board,
        columns,
        actionItems,
        participants,
        sessionId,
        displayName,
        avatar: avatarState,
        isFacilitator,
        joinBoard,
        addCard,
        updateCard,
        deleteCard,
        toggleVote,
        updateBoardSettings,
        updateBoardStatus,
        addActionItem,
        updateActionItem,
        deleteActionItem,
        refreshBoard,
      }}
    >
      {children}
    </BoardContext.Provider>
  );
}
```

**Step 2: Create join dialog**

Create `src/components/join-dialog.tsx`:

```typescript
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { getAvatarSet, getRandomAvatarSet } from "@/lib/avatars";
import { useBoardContext } from "@/components/board-provider";

interface JoinDialogProps {
  boardSlug: string;
}

export function JoinDialog({ boardSlug }: JoinDialogProps) {
  const { displayName, joinBoard } = useBoardContext();
  const [name, setName] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
  const [avatars, setAvatars] = useState(() => getAvatarSet(boardSlug));

  const isOpen = !displayName;

  const handleJoin = () => {
    if (!name.trim() || !selectedAvatar) return;
    joinBoard(name.trim(), selectedAvatar);
  };

  const refreshAvatars = () => {
    setAvatars(getRandomAvatarSet());
    setSelectedAvatar(null);
  };

  return (
    <Dialog open={isOpen}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Join the retro</DialogTitle>
          <DialogDescription>
            Choose a name and avatar to get started
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Display Name</Label>
            <Input
              id="name"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleJoin()}
            />
          </div>

          <div className="space-y-2">
            <Label>Pick your avatar</Label>
            <div className="grid grid-cols-6 gap-2">
              {avatars.map((avatar) => (
                <button
                  key={avatar}
                  type="button"
                  className={cn(
                    "text-2xl p-2 rounded-lg transition-all hover:bg-muted",
                    selectedAvatar === avatar && "bg-primary/20 ring-2 ring-primary"
                  )}
                  onClick={() => setSelectedAvatar(avatar)}
                >
                  {avatar}
                </button>
              ))}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={refreshAvatars}
              className="w-full"
            >
              🔄 More avatars
            </Button>
          </div>

          <Button
            className="w-full"
            size="lg"
            onClick={handleJoin}
            disabled={!name.trim() || !selectedAvatar}
          >
            Join Board →
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

**Step 3: Create the board page**

Create `src/app/board/[slug]/page.tsx`:

```typescript
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { BoardProvider } from "@/components/board-provider";
import { BoardView } from "@/components/board-view";
import { JoinDialog } from "@/components/join-dialog";
import type { CardWithVotes, ColumnWithCards } from "@/lib/types/database";

interface BoardPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ facilitator?: string }>;
}

export default async function BoardPage({ params, searchParams }: BoardPageProps) {
  const { slug } = await params;
  const { facilitator } = await searchParams;
  const supabase = await createClient();

  const { data: board } = await supabase
    .from("boards")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!board) notFound();

  const [{ data: cols }, { data: cardsData }, { data: votesData }, { data: actionItems }] =
    await Promise.all([
      supabase.from("columns").select("*").eq("board_id", board.id).order("sort_order"),
      supabase.from("cards").select("*").eq("board_id", board.id).order("sort_order"),
      supabase.from("votes").select("*"),
      supabase.from("action_items").select("*").eq("board_id", board.id).order("created_at"),
    ]);

  const columns: ColumnWithCards[] = (cols ?? []).map((col) => ({
    ...col,
    cards: (cardsData ?? [])
      .filter((c) => c.column_id === col.id)
      .map((c) => ({
        ...c,
        votes: (votesData ?? []).filter((v) => v.card_id === c.id).length,
        hasVoted: false, // Will be set client-side with session ID
      })) as CardWithVotes[],
  }));

  return (
    <BoardProvider
      initialBoard={board}
      initialColumns={columns}
      initialActionItems={actionItems ?? []}
      facilitatorToken={facilitator ?? null}
    >
      <JoinDialog boardSlug={slug} />
      <BoardView />
    </BoardProvider>
  );
}
```

**Step 4: Create a placeholder BoardView**

Create `src/components/board-view.tsx`:

```typescript
"use client";

import { useBoardContext } from "@/components/board-provider";
import { BoardHeader } from "@/components/board-header";
import { BoardColumns } from "@/components/board-columns";
import { FacilitatorBar } from "@/components/facilitator-bar";

export function BoardView() {
  const { displayName, isFacilitator } = useBoardContext();

  if (!displayName) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      <BoardHeader />
      <div className="flex-1 overflow-hidden">
        <BoardColumns />
      </div>
      {isFacilitator && <FacilitatorBar />}
    </div>
  );
}
```

**Step 5: Commit**

```bash
git add -A
git commit -m "feat: add board page with join dialog, board provider context, and realtime subscriptions"
```

---

### Task 9: Build the board header with presence and timer

**Files:**
- Create: `src/components/board-header.tsx`
- Create: `src/components/timer.tsx`
- Create: `src/components/presence-bar.tsx`

**Step 1: Create presence bar**

Create `src/components/presence-bar.tsx`:

```typescript
"use client";

import { useBoardContext } from "@/components/board-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function PresenceBar() {
  const { participants } = useBoardContext();

  return (
    <TooltipProvider>
      <div className="flex items-center gap-1">
        <span className="text-sm text-muted-foreground mr-1">
          {participants.length} online
        </span>
        <span className="h-2 w-2 rounded-full bg-green-500 mr-2" />
        {participants.slice(0, 8).map((p) => (
          <Tooltip key={p.sessionId}>
            <TooltipTrigger asChild>
              <Avatar className="h-7 w-7 border">
                <AvatarFallback className="text-sm">{p.avatar}</AvatarFallback>
              </Avatar>
            </TooltipTrigger>
            <TooltipContent>{p.name}</TooltipContent>
          </Tooltip>
        ))}
        {participants.length > 8 && (
          <span className="text-xs text-muted-foreground ml-1">
            +{participants.length - 8}
          </span>
        )}
      </div>
    </TooltipProvider>
  );
}
```

**Step 2: Create timer component**

Create `src/components/timer.tsx`:

```typescript
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw } from "lucide-react";
import { useBoardContext } from "@/components/board-provider";

export function Timer() {
  const { board, isFacilitator } = useBoardContext();
  const [timeLeft, setTimeLeft] = useState(board.settings.timerDurationSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((t) => t - 1);
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, timeLeft]);

  const reset = useCallback(() => {
    setTimeLeft(board.settings.timerDurationSeconds);
    setIsRunning(false);
  }, [board.settings.timerDurationSeconds]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const isLow = timeLeft <= 30 && timeLeft > 0;

  return (
    <div className="flex items-center gap-2">
      <span
        className={`font-mono text-lg font-bold tabular-nums ${
          isLow ? "text-red-500 animate-pulse" : ""
        } ${timeLeft === 0 ? "text-red-500" : ""}`}
      >
        {minutes}:{seconds.toString().padStart(2, "0")}
      </span>
      {isFacilitator && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setIsRunning(!isRunning)}
          >
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={reset}
          >
            <RotateCcw className="h-3 w-3" />
          </Button>
        </>
      )}
    </div>
  );
}
```

**Step 3: Create board header**

Create `src/components/board-header.tsx`:

```typescript
"use client";

import { useBoardContext } from "@/components/board-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PresenceBar } from "@/components/presence-bar";
import { Timer } from "@/components/timer";
import { Share2, Settings } from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  collecting: "Collecting",
  voting: "Voting",
  discussing: "Discussing",
  closed: "Closed",
};

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-gray-500",
  collecting: "bg-green-500",
  voting: "bg-blue-500",
  discussing: "bg-purple-500",
  closed: "bg-red-500",
};

export function BoardHeader() {
  const { board } = useBoardContext();

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.origin + `/board/${board.slug}`);
  };

  return (
    <div className="border-b px-4 py-2 flex items-center justify-between gap-4 bg-background">
      <div className="flex items-center gap-3">
        <h1 className="font-semibold text-lg truncate">{board.title}</h1>
        <Badge variant="outline" className="gap-1">
          <span className={`h-2 w-2 rounded-full ${STATUS_COLORS[board.status]}`} />
          {STATUS_LABELS[board.status]}
        </Badge>
      </div>

      <Timer />

      <div className="flex items-center gap-3">
        <PresenceBar />
        <Button variant="ghost" size="icon" onClick={copyLink}>
          <Share2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
```

**Step 4: Commit**

```bash
git add -A
git commit -m "feat: add board header with presence indicators and timer"
```

---

### Task 10: Build the card columns and card components

**Files:**
- Create: `src/components/board-columns.tsx`
- Create: `src/components/retro-card.tsx`
- Create: `src/components/add-card-form.tsx`

**Step 1: Create card component**

Create `src/components/retro-card.tsx`:

```typescript
"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ThumbsUp, Pencil, Trash2, Check, X } from "lucide-react";
import { useBoardContext } from "@/components/board-provider";
import type { CardWithVotes } from "@/lib/types/database";
import { cn } from "@/lib/utils";

interface RetroCardProps {
  card: CardWithVotes;
}

export function RetroCard({ card }: RetroCardProps) {
  const { board, sessionId, toggleVote, updateCard, deleteCard } = useBoardContext();
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(card.text);

  const isOwner = card.author_session_id === sessionId;
  const isBlurred = board.settings.cardsBlurred && !isOwner;
  const isAnonymous = board.settings.anonymous;
  const canVote = board.status === "voting" && !board.settings.votingLocked;

  const handleSave = async () => {
    if (!editText.trim()) return;
    await updateCard(card.id, editText);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    await deleteCard(card.id);
  };

  return (
    <Card className={cn("group transition-all", isBlurred && "blur-sm hover:blur-none")}>
      <CardContent className="p-3">
        {!isAnonymous && (
          <div className="flex items-center gap-1.5 mb-2 text-xs text-muted-foreground">
            <span className="text-sm">{card.author_avatar}</span>
            <span>{card.author_name}</span>
          </div>
        )}

        {isEditing ? (
          <div className="space-y-2">
            <Textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="min-h-[60px] text-sm"
              autoFocus
            />
            <div className="flex gap-1 justify-end">
              <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)}>
                <X className="h-3 w-3" />
              </Button>
              <Button size="sm" onClick={handleSave}>
                <Check className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm whitespace-pre-wrap">{card.text}</p>
        )}

        <div className="flex items-center justify-between mt-2 pt-2 border-t">
          <Button
            variant={card.hasVoted ? "default" : "ghost"}
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={() => toggleVote(card.id)}
            disabled={!canVote && !card.hasVoted}
          >
            <ThumbsUp className="h-3 w-3" />
            {card.votes > 0 && card.votes}
          </Button>

          {isOwner && !isEditing && (
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => {
                  setEditText(card.text);
                  setIsEditing(true);
                }}
              >
                <Pencil className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 text-destructive"
                onClick={handleDelete}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
```

**Step 2: Create add card form**

Create `src/components/add-card-form.tsx`:

```typescript
"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useBoardContext } from "@/components/board-provider";

interface AddCardFormProps {
  columnId: string;
}

export function AddCardForm({ columnId }: AddCardFormProps) {
  const { addCard, board } = useBoardContext();
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");

  const canAdd = board.status === "collecting";

  if (!canAdd) return null;

  if (!isOpen) {
    return (
      <Button
        variant="ghost"
        className="w-full justify-start text-muted-foreground"
        onClick={() => setIsOpen(true)}
      >
        <Plus className="h-4 w-4 mr-1" /> Add card
      </Button>
    );
  }

  const handleSubmit = async () => {
    if (!text.trim()) return;
    await addCard(columnId, text);
    setText("");
  };

  return (
    <div className="space-y-2">
      <Textarea
        placeholder="Type your thought..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-h-[80px]"
        autoFocus
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
          }
        }}
      />
      <div className="flex gap-2 justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setIsOpen(false);
            setText("");
          }}
        >
          Cancel
        </Button>
        <Button size="sm" onClick={handleSubmit} disabled={!text.trim()}>
          Add
        </Button>
      </div>
    </div>
  );
}
```

**Step 3: Create board columns layout**

Create `src/components/board-columns.tsx`:

```typescript
"use client";

import { useBoardContext } from "@/components/board-provider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RetroCard } from "@/components/retro-card";
import { AddCardForm } from "@/components/add-card-form";

export function BoardColumns() {
  const { columns, board } = useBoardContext();

  const sortedCards = (columnId: string) => {
    const col = columns.find((c) => c.id === columnId);
    if (!col) return [];
    if (board.status === "discussing" || board.status === "closed") {
      return [...col.cards].sort((a, b) => b.votes - a.votes);
    }
    return col.cards;
  };

  return (
    <div className="flex gap-4 p-4 h-full overflow-x-auto">
      {columns.map((column) => (
        <div
          key={column.id}
          className="flex-1 min-w-[300px] max-w-[400px] flex flex-col"
        >
          <div className="flex items-center gap-2 mb-3 px-1">
            <span className="text-lg">{column.icon}</span>
            <h2 className="font-semibold" style={{ color: column.color }}>
              {column.title}
            </h2>
            <span className="text-xs text-muted-foreground ml-auto">
              {column.cards.length} cards
            </span>
          </div>

          <ScrollArea className="flex-1">
            <div className="space-y-2 pr-2">
              {sortedCards(column.id).map((card) => (
                <RetroCard key={card.id} card={card} />
              ))}
              <AddCardForm columnId={column.id} />
            </div>
          </ScrollArea>
        </div>
      ))}
    </div>
  );
}
```

**Step 4: Commit**

```bash
git add -A
git commit -m "feat: add board columns, retro cards with voting, and card creation form"
```

---

### Task 11: Build the facilitator bar

**Files:**
- Create: `src/components/facilitator-bar.tsx`

**Step 1: Create facilitator bar**

Create `src/components/facilitator-bar.tsx`:

```typescript
"use client";

import { useBoardContext } from "@/components/board-provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ChevronRight,
  UserX,
  Users,
} from "lucide-react";
import type { BoardStatus } from "@/lib/types/database";

const PHASE_ORDER: BoardStatus[] = ["collecting", "voting", "discussing", "closed"];
const PHASE_LABELS: Record<string, string> = {
  collecting: "Collecting Cards",
  voting: "Voting",
  discussing: "Discussing",
  closed: "Closed",
};

export function FacilitatorBar() {
  const { board, updateBoardSettings, updateBoardStatus } = useBoardContext();

  const currentPhaseIndex = PHASE_ORDER.indexOf(board.status);
  const nextPhase = PHASE_ORDER[currentPhaseIndex + 1];

  return (
    <div className="border-t bg-muted/50 px-4 py-2 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-muted-foreground">
          Facilitator Controls
        </span>

        <div className="flex items-center gap-2">
          <Switch
            checked={board.settings.cardsBlurred}
            onCheckedChange={(blurred) =>
              updateBoardSettings({ cardsBlurred: blurred })
            }
          />
          <Label className="text-xs flex items-center gap-1 cursor-pointer">
            {board.settings.cardsBlurred ? (
              <EyeOff className="h-3 w-3" />
            ) : (
              <Eye className="h-3 w-3" />
            )}
            {board.settings.cardsBlurred ? "Cards Hidden" : "Cards Visible"}
          </Label>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            checked={board.settings.votingLocked}
            onCheckedChange={(locked) =>
              updateBoardSettings({ votingLocked: locked })
            }
          />
          <Label className="text-xs flex items-center gap-1 cursor-pointer">
            {board.settings.votingLocked ? (
              <Lock className="h-3 w-3" />
            ) : (
              <Unlock className="h-3 w-3" />
            )}
            {board.settings.votingLocked ? "Voting Locked" : "Voting Open"}
          </Label>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            checked={board.settings.anonymous}
            onCheckedChange={(anon) =>
              updateBoardSettings({ anonymous: anon })
            }
          />
          <Label className="text-xs flex items-center gap-1 cursor-pointer">
            {board.settings.anonymous ? (
              <UserX className="h-3 w-3" />
            ) : (
              <Users className="h-3 w-3" />
            )}
            {board.settings.anonymous ? "Anonymous" : "Names Visible"}
          </Label>
        </div>
      </div>

      {nextPhase && (
        <Button onClick={() => updateBoardStatus(nextPhase)} className="gap-1">
          Move to {PHASE_LABELS[nextPhase]}
          <ChevronRight className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add -A
git commit -m "feat: add facilitator bar with phase controls, blur toggle, voting lock, and anonymous mode"
```

---

## Phase 4: AI Features

### Task 12: Build AI API routes

**Files:**
- Create: `src/app/api/ai/summarize/route.ts`
- Create: `src/app/api/ai/cluster/route.ts`

**Step 1: Create summarize endpoint**

Create `src/app/api/ai/summarize/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";

const anthropic = new Anthropic();

export async function POST(req: NextRequest) {
  const { boardId } = await req.json();
  if (!boardId) return NextResponse.json({ error: "boardId required" }, { status: 400 });

  const supabase = await createClient();

  const [{ data: board }, { data: columns }, { data: cards }, { data: votes }] =
    await Promise.all([
      supabase.from("boards").select("*").eq("id", boardId).single(),
      supabase.from("columns").select("*").eq("board_id", boardId).order("sort_order"),
      supabase.from("cards").select("*").eq("board_id", boardId),
      supabase.from("votes").select("*"),
    ]);

  if (!board || !columns || !cards) {
    return NextResponse.json({ error: "Board not found" }, { status: 404 });
  }

  // Build a textual representation of the board
  const boardText = columns
    .map((col) => {
      const colCards = cards
        .filter((c) => c.column_id === col.id)
        .map((c) => {
          const voteCount = (votes ?? []).filter((v) => v.card_id === c.id).length;
          return `  - "${c.text}" (${voteCount} votes)`;
        })
        .join("\n");
      return `## ${col.title}\n${colCards || "  (no cards)"}`;
    })
    .join("\n\n");

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are analyzing a team retrospective board titled "${board.title}".

Here are the columns and cards:

${boardText}

Please provide:
1. **Key Themes** (3-5 recurring themes, with the number of related cards)
2. **Sentiment** (overall sentiment as a percentage positive/negative, with a one-line summary)
3. **Suggested Action Items** (3-5 concrete, actionable items based on the feedback)

Respond in JSON format:
{
  "themes": [{ "theme": "string", "count": number, "summary": "string" }],
  "sentiment": { "positive_pct": number, "summary": "string" },
  "actionItems": [{ "text": "string", "priority": "high" | "medium" | "low" }]
}`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "";

  try {
    // Extract JSON from the response (handle markdown code blocks)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ raw: responseText });
  }
}
```

**Step 2: Create cluster endpoint**

Create `src/app/api/ai/cluster/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";

const anthropic = new Anthropic();

export async function POST(req: NextRequest) {
  const { boardId } = await req.json();
  if (!boardId) return NextResponse.json({ error: "boardId required" }, { status: 400 });

  const supabase = await createClient();

  const { data: cards } = await supabase
    .from("cards")
    .select("id, text, column_id")
    .eq("board_id", boardId);

  if (!cards || cards.length === 0) {
    return NextResponse.json({ clusters: [] });
  }

  const cardList = cards.map((c) => `ID:${c.id} — "${c.text}"`).join("\n");

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Group these retrospective cards by similar themes. Cards that express the same idea or concern should be in the same cluster.

Cards:
${cardList}

Respond in JSON format:
{
  "clusters": [
    {
      "theme": "short theme name",
      "cardIds": ["id1", "id2"]
    }
  ]
}

Only group cards that are genuinely similar. Cards with unique topics should be in their own single-card cluster.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

    if (parsed?.clusters) {
      // Update cluster_id on cards in the database
      for (const cluster of parsed.clusters) {
        const clusterId = crypto.randomUUID();
        for (const cardId of cluster.cardIds) {
          await supabase
            .from("cards")
            .update({ cluster_id: clusterId })
            .eq("id", cardId);
        }
      }
    }

    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ raw: responseText });
  }
}
```

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: add AI API routes for board summarization and card clustering"
```

---

### Task 13: Build the AI summary panel

**Files:**
- Create: `src/components/ai-summary-panel.tsx`

**Step 1: Create the summary panel**

Create `src/components/ai-summary-panel.tsx`:

```typescript
"use client";

import { useState } from "react";
import { useBoardContext } from "@/components/board-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Sparkles, Download, Copy, Loader2 } from "lucide-react";

interface AISummary {
  themes: { theme: string; count: number; summary: string }[];
  sentiment: { positive_pct: number; summary: string };
  actionItems: { text: string; priority: string }[];
}

export function AISummaryPanel() {
  const { board, addActionItem } = useBoardContext();
  const [summary, setSummary] = useState<AISummary | null>(null);
  const [loading, setLoading] = useState(false);

  const generateSummary = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId: board.id }),
      });
      const data = await res.json();
      setSummary(data);
    } finally {
      setLoading(false);
    }
  };

  const copyAsMarkdown = () => {
    if (!summary) return;
    const md = `# Retro Summary — ${board.title}

## Key Themes
${summary.themes.map((t) => `- **${t.theme}** (${t.count} cards) — ${t.summary}`).join("\n")}

## Sentiment
${summary.sentiment.positive_pct}% positive — ${summary.sentiment.summary}

## Suggested Action Items
${summary.actionItems.map((a) => `- [ ] [${a.priority.toUpperCase()}] ${a.text}`).join("\n")}
`;
    navigator.clipboard.writeText(md);
  };

  const adoptActionItem = async (text: string) => {
    await addActionItem(text);
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="gap-1">
          <Sparkles className="h-4 w-4" />
          AI Summary
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[450px] sm:w-[540px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Retro Summary
          </SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {!summary && (
            <Button onClick={generateSummary} disabled={loading} className="w-full gap-2">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {loading ? "Analyzing..." : "Generate AI Summary"}
            </Button>
          )}

          {summary && (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Key Themes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {summary.themes.map((t, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Badge variant="secondary" className="shrink-0">
                        {t.count}
                      </Badge>
                      <div>
                        <p className="text-sm font-medium">{t.theme}</p>
                        <p className="text-xs text-muted-foreground">{t.summary}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Sentiment</CardTitle>
                </CardHeader>
                <CardContent>
                  <Progress value={summary.sentiment.positive_pct} className="mb-2" />
                  <p className="text-xs text-muted-foreground">
                    {summary.sentiment.positive_pct}% positive — {summary.sentiment.summary}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Suggested Action Items</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {summary.actionItems.map((a, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Badge
                        variant={
                          a.priority === "high"
                            ? "destructive"
                            : a.priority === "medium"
                            ? "default"
                            : "secondary"
                        }
                        className="text-xs shrink-0"
                      >
                        {a.priority}
                      </Badge>
                      <span className="text-sm flex-1">{a.text}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="shrink-0 text-xs"
                        onClick={() => adoptActionItem(a.text)}
                      >
                        + Add
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={copyAsMarkdown} className="gap-1">
                  <Copy className="h-3 w-3" /> Copy Markdown
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={generateSummary}
                  disabled={loading}
                  className="gap-1"
                >
                  <Sparkles className="h-3 w-3" /> Regenerate
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
```

**Step 2: Add AI summary to board header**

Modify `src/components/board-header.tsx` — add the AISummaryPanel import and render it in the header next to the share button:

```typescript
import { AISummaryPanel } from "@/components/ai-summary-panel";

// Inside the header JSX, before the share button:
<AISummaryPanel />
```

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: add AI summary panel with theme clustering, sentiment analysis, and action item suggestions"
```

---

## Phase 5: Action Items

### Task 14: Build action items panel

**Files:**
- Create: `src/components/action-items-panel.tsx`

**Step 1: Create action items panel**

Create `src/components/action-items-panel.tsx`:

```typescript
"use client";

import { useState } from "react";
import { useBoardContext } from "@/components/board-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckSquare, Plus, Trash2, Calendar } from "lucide-react";
import type { ActionItemStatus } from "@/lib/types/database";

export function ActionItemsPanel() {
  const { actionItems, addActionItem, updateActionItem, deleteActionItem } =
    useBoardContext();
  const [newText, setNewText] = useState("");

  const handleAdd = async () => {
    if (!newText.trim()) return;
    await addActionItem(newText);
    setNewText("");
  };

  const statusColors: Record<ActionItemStatus, string> = {
    open: "bg-yellow-500",
    in_progress: "bg-blue-500",
    done: "bg-green-500",
  };

  const openItems = actionItems.filter((i) => i.status !== "done");
  const doneItems = actionItems.filter((i) => i.status === "done");

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="gap-1">
          <CheckSquare className="h-4 w-4" />
          Actions
          {openItems.length > 0 && (
            <Badge variant="secondary" className="ml-1">
              {openItems.length}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[450px] sm:w-[540px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Action Items</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="New action item..."
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
            <Button size="icon" onClick={handleAdd} disabled={!newText.trim()}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {openItems.length === 0 && doneItems.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No action items yet. Add one above or generate suggestions with AI.
            </p>
          )}

          <div className="space-y-2">
            {openItems.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2 p-2 rounded-lg border"
              >
                <span
                  className={`mt-1 h-2 w-2 rounded-full shrink-0 ${statusColors[item.status]}`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{item.text}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Input
                      placeholder="Assignee"
                      value={item.assignee}
                      onChange={(e) =>
                        updateActionItem(item.id, { assignee: e.target.value })
                      }
                      className="h-6 text-xs max-w-[120px]"
                    />
                    <Input
                      type="date"
                      value={item.due_date ?? ""}
                      onChange={(e) =>
                        updateActionItem(item.id, {
                          due_date: e.target.value || null,
                        })
                      }
                      className="h-6 text-xs max-w-[140px]"
                    />
                  </div>
                </div>
                <Select
                  value={item.status}
                  onValueChange={(v) =>
                    updateActionItem(item.id, { status: v as ActionItemStatus })
                  }
                >
                  <SelectTrigger className="h-7 w-[110px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 text-destructive"
                  onClick={() => deleteActionItem(item.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>

          {doneItems.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2">
                Completed ({doneItems.length})
              </p>
              <div className="space-y-1">
                {doneItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 p-2 rounded-lg text-muted-foreground line-through"
                  >
                    <CheckSquare className="h-3 w-3 shrink-0" />
                    <span className="text-sm flex-1">{item.text}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0"
                      onClick={() => deleteActionItem(item.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
```

**Step 2: Add action items panel to board header**

Modify `src/components/board-header.tsx` — import and render `ActionItemsPanel` next to AISummaryPanel.

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: add action items panel with assignee, due dates, and status tracking"
```

---

## Phase 6: Export & Polish

### Task 15: Build export functionality

**Files:**
- Create: `src/lib/export.ts`

**Step 1: Create export utilities**

Create `src/lib/export.ts`:

```typescript
import type { Board, ColumnWithCards, ActionItem } from "@/lib/types/database";

export function exportAsMarkdown(
  board: Board,
  columns: ColumnWithCards[],
  actionItems: ActionItem[]
): string {
  let md = `# ${board.title}\n\n`;
  md += `*Retrospective — ${new Date(board.created_at).toLocaleDateString()}*\n\n`;

  for (const col of columns) {
    md += `## ${col.icon} ${col.title}\n\n`;
    const sorted = [...col.cards].sort((a, b) => b.votes - a.votes);
    for (const card of sorted) {
      md += `- ${card.text}`;
      if (card.votes > 0) md += ` (${card.votes} votes)`;
      md += `\n`;
    }
    md += `\n`;
  }

  if (actionItems.length > 0) {
    md += `## Action Items\n\n`;
    for (const item of actionItems) {
      const check = item.status === "done" ? "x" : " ";
      md += `- [${check}] ${item.text}`;
      if (item.assignee) md += ` — @${item.assignee}`;
      if (item.due_date) md += ` (due: ${item.due_date})`;
      md += `\n`;
    }
  }

  return md;
}

export function exportAsJson(
  board: Board,
  columns: ColumnWithCards[],
  actionItems: ActionItem[]
): string {
  return JSON.stringify(
    {
      title: board.title,
      date: board.created_at,
      status: board.status,
      columns: columns.map((col) => ({
        title: col.title,
        icon: col.icon,
        cards: col.cards.map((c) => ({
          text: c.text,
          author: c.author_name,
          votes: c.votes,
        })),
      })),
      actionItems: actionItems.map((a) => ({
        text: a.text,
        assignee: a.assignee,
        dueDate: a.due_date,
        status: a.status,
      })),
    },
    null,
    2
  );
}

export function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
```

**Step 2: Add export buttons to the board header**

Add to `src/components/board-header.tsx`:

```typescript
import { exportAsMarkdown, exportAsJson, downloadFile } from "@/lib/export";

// In the header JSX, add a dropdown with export options
```

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: add markdown and JSON export functionality"
```

---

### Task 16: Add drag-and-drop card reordering

**Files:**
- Modify: `src/components/board-columns.tsx`

**Step 1: Wrap columns with DndContext**

Update `src/components/board-columns.tsx` to use `@dnd-kit/core` and `@dnd-kit/sortable`:

- Import `DndContext`, `closestCorners`, `SortableContext`, `verticalListSortingStrategy`
- Wrap cards in each column with `SortableContext`
- Make `RetroCard` a sortable item with `useSortable`
- On `handleDragEnd`, update card's `column_id` and `sort_order` via Supabase

**Step 2: Commit**

```bash
git add -A
git commit -m "feat: add drag-and-drop card reordering with @dnd-kit"
```

---

### Task 17: Final polish — responsive design, animations, error handling

**Files:**
- Modify: `src/app/globals.css` — add custom animations
- Modify: various components — add error boundaries, loading states, responsive breakpoints

**Step 1: Add subtle animations in globals.css**

```css
@keyframes card-enter {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-card-enter {
  animation: card-enter 0.2s ease-out;
}
```

**Step 2: Add Toaster for notifications**

Install and add `sonner` or shadcn toast for feedback on actions (card added, vote cast, etc).

**Step 3: Test responsive layout on mobile/tablet**

Ensure columns stack vertically on small screens and horizontal scroll on medium.

**Step 4: Commit**

```bash
git add -A
git commit -m "feat: add animations, responsive polish, and error handling"
```

---

## Summary

| Phase | Tasks | What it builds |
|-------|-------|----------------|
| 1 | Tasks 1-5 | Project scaffold, DB schema, types, session utils |
| 2 | Tasks 6-7 | Landing page, board creation, templates |
| 3 | Tasks 8-11 | Board page, join flow, cards, voting, facilitator controls |
| 4 | Tasks 12-13 | AI summarization, clustering, sentiment |
| 5 | Task 14 | Action items panel |
| 6 | Tasks 15-17 | Export, drag-and-drop, polish |

**Total: 17 tasks across 6 phases.**

### Prerequisites

Before starting:
1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Run `supabase/schema.sql` in the Supabase SQL editor
3. Copy `.env.local.example` to `.env.local` and fill in Supabase + Anthropic keys
4. Enable Realtime on the Supabase project (Database → Replication → enable for all tables)
