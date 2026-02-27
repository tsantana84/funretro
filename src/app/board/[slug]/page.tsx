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
      .filter((c: { column_id: string }) => c.column_id === col.id)
      .map((c: CardWithVotes) => ({
        ...c,
        votes: (votesData ?? []).filter((v: { card_id: string }) => v.card_id === c.id).length,
        hasVoted: false,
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
