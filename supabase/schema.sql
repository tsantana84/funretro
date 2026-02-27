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

-- Public read/write access (link-based access model, no auth)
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
