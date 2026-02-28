"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSessionId, getDisplayName, getAvatar, setDisplayName, setAvatar } from "@/lib/session";
import type { Board, ColumnWithCards, CardWithVotes, ActionItem, BoardSettings } from "@/lib/types/database";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { toast } from "sonner";
import {
  playCardAdded,
  playCardDeleted,
  playVoteCast,
  playVoteRemoved,
  playPhaseChange,
} from "@/lib/sounds";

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
  setColumnsOptimistic: React.Dispatch<React.SetStateAction<ColumnWithCards[]>>;
  groupCards: (sourceCardId: string, targetCardId: string) => Promise<void>;
  resetGroups: () => Promise<void>;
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

  const refreshBoard = useCallback(async () => {
    const [{ data: cols }, { data: cardsData }, { data: votesData }, { data: items }] = await Promise.all([
      supabase.from("columns").select("*").eq("board_id", board.id).order("sort_order"),
      supabase.from("cards").select("*").eq("board_id", board.id).order("sort_order"),
      supabase.from("votes").select("*"),
      supabase.from("action_items").select("*").eq("board_id", board.id).order("created_at"),
    ]);

    if (cols && cardsData) {
      const cards = cardsData;
      const votes = votesData ?? [];

      const columnsWithCards: ColumnWithCards[] = cols.map((col) => ({
        ...col,
        cards: cards
          .filter((c: CardWithVotes) => c.column_id === col.id)
          .map((c: CardWithVotes) => ({
            ...c,
            votes: votes.filter((v: { card_id: string }) => v.card_id === c.id).length,
            hasVoted: votes.some((v: { card_id: string; session_id: string }) => v.card_id === c.id && v.session_id === sessionId),
          })),
      }));

      setColumns(columnsWithCards);
    }

    if (items) setActionItems(items);
  }, [board.id, sessionId, supabase]);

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
          for (const p of presences as unknown as Participant[]) {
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

  const addCard = async (columnId: string, text: string) => {
    if (!displayName || !avatarState) return;
    try {
      const { error } = await supabase.from("cards").insert({
        column_id: columnId,
        board_id: board.id,
        author_name: displayName,
        author_session_id: sessionId,
        author_avatar: avatarState,
        text: text.trim(),
        sort_order: columns.find((c) => c.id === columnId)?.cards.length ?? 0,
      });
      if (error) throw error;
      toast.success("Card added");
      playCardAdded();
    } catch {
      toast.error("Failed to add card");
    }
  };

  const updateCard = async (cardId: string, text: string) => {
    try {
      const { error } = await supabase.from("cards").update({ text: text.trim() }).eq("id", cardId);
      if (error) throw error;
    } catch {
      toast.error("Failed to update card");
    }
  };

  const deleteCard = async (cardId: string) => {
    try {
      const { error } = await supabase.from("cards").delete().eq("id", cardId);
      if (error) throw error;
      // Optimistic: remove immediately — realtime DELETE events require REPLICA IDENTITY FULL to filter
      setColumns((prev) =>
        prev.map((col) => ({ ...col, cards: col.cards.filter((c) => c.id !== cardId) }))
      );
      toast.success("Card deleted");
      playCardDeleted();
    } catch {
      toast.error("Failed to delete card");
    }
  };

  const groupCards = async (sourceCardId: string, targetCardId: string) => {
    const allCards = columns.flatMap((c) => c.cards);
    const sourceCard = allCards.find((c) => c.id === sourceCardId);
    const targetCard = allCards.find((c) => c.id === targetCardId);
    if (!sourceCard || !targetCard) return;
    if (sourceCardId === targetCardId) return;
    if (sourceCard.cluster_id !== null && sourceCard.cluster_id === targetCard.cluster_id) return;

    const newClusterId =
      targetCard.cluster_id ?? sourceCard.cluster_id ?? crypto.randomUUID();

    const idSet = new Set(
      allCards
        .filter(
          (c) =>
            c.id === sourceCardId ||
            (sourceCard.cluster_id && c.cluster_id === sourceCard.cluster_id)
        )
        .map((c) => c.id)
    );
    if (!targetCard.cluster_id) idSet.add(targetCardId);

    const prevColumns = columns;
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        cards: col.cards.map((c) =>
          idSet.has(c.id) ? { ...c, cluster_id: newClusterId } : c
        ),
      }))
    );

    try {
      const { error } = await supabase
        .from("cards")
        .update({ cluster_id: newClusterId })
        .in("id", Array.from(idSet));
      if (error) throw error;
    } catch {
      setColumns(prevColumns);
      toast.error("Failed to group cards");
    }
  };

  const resetGroups = async () => {
    if (!isFacilitator) return;
    const prevColumns = columns;
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        cards: col.cards.map((c) => ({ ...c, cluster_id: null })),
      }))
    );
    try {
      const { error } = await supabase
        .from("cards")
        .update({ cluster_id: null })
        .eq("board_id", board.id);
      if (error) throw error;
    } catch {
      setColumns(prevColumns);
      toast.error("Failed to reset groups");
    }
  };

  const toggleVote = async (cardId: string) => {
    try {
      const existing = columns
        .flatMap((c) => c.cards)
        .find((c) => c.id === cardId);

      if (existing?.hasVoted) {
        const { error } = await supabase.from("votes").delete().eq("card_id", cardId).eq("session_id", sessionId);
        if (error) throw error;
        playVoteRemoved();
      } else {
        const totalVotes = columns
          .flatMap((c) => c.cards)
          .filter((c) => c.hasVoted).length;

        if (totalVotes >= (board.settings.maxVotesPerPerson ?? 5)) return;

        const { error } = await supabase.from("votes").insert({
          card_id: cardId,
          session_id: sessionId,
        });
        if (error) throw error;
        playVoteCast();
      }
    } catch {
      toast.error("Failed to toggle vote");
    }
  };

  const updateBoardSettings = async (settings: Partial<BoardSettings>) => {
    if (!isFacilitator) return;
    try {
      const newSettings = { ...board.settings, ...settings };
      const { error } = await supabase.from("boards").update({ settings: newSettings }).eq("id", board.id);
      if (error) throw error;
    } catch {
      toast.error("Failed to update board settings");
    }
  };

  const updateBoardStatus = async (status: Board["status"]) => {
    if (!isFacilitator) return;
    try {
      const { error } = await supabase.from("boards").update({ status }).eq("id", board.id);
      if (error) throw error;
      toast.success(`Moved to ${status} phase`);
      playPhaseChange();
    } catch {
      toast.error("Failed to update board status");
    }
  };

  const addActionItem = async (text: string, cardId?: string) => {
    try {
      const { error } = await supabase.from("action_items").insert({
        board_id: board.id,
        card_id: cardId ?? null,
        text: text.trim(),
      });
      if (error) throw error;
    } catch {
      toast.error("Failed to add action item");
    }
  };

  const updateActionItem = async (id: string, updates: Partial<ActionItem>) => {
    try {
      const { error } = await supabase.from("action_items").update(updates).eq("id", id);
      if (error) throw error;
      setActionItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
      );
    } catch {
      toast.error("Failed to update action item");
    }
  };

  const deleteActionItem = async (id: string) => {
    try {
      const { error } = await supabase.from("action_items").delete().eq("id", id);
      if (error) throw error;
      setActionItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      toast.error("Failed to delete action item");
    }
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
        setColumnsOptimistic: setColumns,
        groupCards,
        resetGroups,
      }}
    >
      {children}
    </BoardContext.Provider>
  );
}
