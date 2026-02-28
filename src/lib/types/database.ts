export type BoardStatus = "draft" | "collecting" | "voting" | "discussing" | "closed";
export type ActionItemStatus = "open" | "in_progress" | "done";

export interface BoardSettings {
  anonymous: boolean;
  maxVotesPerPerson: number;
  timerDurationSeconds: number;
  cardsBlurred: boolean;
  votingLocked: boolean;
  timerStartedAt: string | null;
  timerRunning: boolean;
}

export const DEFAULT_BOARD_SETTINGS: BoardSettings = {
  anonymous: false,
  maxVotesPerPerson: 5,
  timerDurationSeconds: 300,
  cardsBlurred: false,
  votingLocked: false,
  timerStartedAt: null,
  timerRunning: false,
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

export interface CardWithVotes extends Card {
  votes: number;
  hasVoted: boolean;
}

export interface ColumnWithCards extends Column {
  cards: CardWithVotes[];
}
