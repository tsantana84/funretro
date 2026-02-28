"use client";

import {
  DndContext,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  useDroppable,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useState } from "react";
import { useBoardContext } from "@/components/board-provider";
import { RetroCard } from "@/components/retro-card";
import { CardGroup } from "@/components/card-group";
import { AddCardForm } from "@/components/add-card-form";
import { createClient } from "@/lib/supabase/client";
import type { ColumnWithCards, CardWithVotes } from "@/lib/types/database";
import { playDragPickup, playDragDrop } from "@/lib/sounds";

function DroppableColumn({
  column,
  children,
}: {
  column: ColumnWithCards;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  return (
    <div
      ref={setNodeRef}
      className={`flex-1 rounded-lg transition-colors duration-150 ${
        isOver ? "bg-black/5 dark:bg-white/5" : ""
      }`}
    >
      {children}
    </div>
  );
}

export function BoardColumns() {
  const { columns, board, setColumnsOptimistic, groupCards } = useBoardContext();
  const supabase = createClient();
  const [activeCard, setActiveCard] = useState<CardWithVotes | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  const sortedCards = (columnId: string) => {
    const col = columns.find((c) => c.id === columnId);
    if (!col) return [];
    if (board.status === "discussing" || board.status === "closed") {
      return [...col.cards].sort((a, b) => b.votes - a.votes);
    }
    return col.cards;
  };

  const handleDragStart = (event: DragStartEvent) => {
    const card = columns
      .flatMap((c) => c.cards)
      .find((c) => c.id === event.active.id);
    setActiveCard(card ?? null);
    if (card) playDragPickup();
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCard(null);
    if (board.status === "closed") return;
    if (!over || active.id === over.id) return;

    playDragDrop();

    const activeId = active.id as string;
    const overId = over.id as string;

    // In discussing phase, any card drop = group merge (reorder is vote-sorted)
    if (board.status === "discussing") {
      const isCardDrop = columns.flatMap((c) => c.cards).some((c) => c.id === overId);
      if (isCardDrop && overId !== activeId) {
        await groupCards(activeId, overId);
      }
      return;
    }

    // In collecting phase, check if drop target is in the same column — if so, group instead of reorder
    if (board.status === "collecting") {
      const sourceCol = columns.find((c) => c.cards.some((card) => card.id === activeId));
      const targetIsCard = columns.flatMap((c) => c.cards).some((c) => c.id === overId);
      const targetCol = targetIsCard
        ? columns.find((c) => c.cards.some((card) => card.id === overId))
        : columns.find((c) => c.id === overId);
      if (sourceCol && targetCol && sourceCol.id !== targetCol.id) {
        // Cross-column: move card (existing behavior below)
      } else if (targetIsCard && overId !== activeId) {
        // Same column, drop onto card: group merge
        await groupCards(activeId, overId);
        return;
      }
    }

    const sourceCol = columns.find((c) =>
      c.cards.some((card) => card.id === activeId)
    );
    let targetCol = columns.find((c) =>
      c.cards.some((card) => card.id === overId)
    );
    if (!targetCol) {
      targetCol = columns.find((c) => c.id === overId);
    }

    if (!sourceCol || !targetCol) return;

    if (sourceCol.id === targetCol.id) {
      const cards = [...sourceCol.cards];
      const oldIndex = cards.findIndex((c) => c.id === activeId);
      const newIndex = cards.findIndex((c) => c.id === overId);
      if (oldIndex === -1 || newIndex === -1) return;

      const [moved] = cards.splice(oldIndex, 1);
      cards.splice(newIndex, 0, moved);

      // Optimistic update — move card immediately in UI
      setColumnsOptimistic((prev) =>
        prev.map((col) => (col.id === sourceCol.id ? { ...col, cards } : col))
      );

      // Persist — optimistic update already applied above so no UI wait
      await Promise.all(
        cards.map((card, i) =>
          supabase.from("cards").update({ sort_order: i }).eq("id", card.id)
        )
      );
    } else {
      const originalCard = sourceCol.cards.find((c) => c.id === activeId)!;
      const movedCard = { ...originalCard, column_id: targetCol.id, cluster_id: null };
      const newSourceCards = sourceCol.cards.filter((c) => c.id !== activeId);

      // If removing this card leaves a solo card in the old cluster, ungroup it
      const orphanIds: string[] = [];
      if (originalCard.cluster_id) {
        const remaining = newSourceCards.filter((c) => c.cluster_id === originalCard.cluster_id);
        if (remaining.length === 1) {
          remaining[0].cluster_id = null;
          orphanIds.push(remaining[0].id);
        }
      }

      const newTargetCards = [...targetCol.cards, movedCard];

      // Optimistic update — move card immediately in UI
      setColumnsOptimistic((prev) =>
        prev.map((col) => {
          if (col.id === sourceCol!.id) return { ...col, cards: newSourceCards };
          if (col.id === targetCol!.id) return { ...col, cards: newTargetCards };
          return col;
        })
      );

      // Persist — optimistic update already applied above so no UI wait
      await supabase
        .from("cards")
        .update({ column_id: targetCol.id, sort_order: targetCol.cards.length, cluster_id: null })
        .eq("id", activeId);

      // Clear orphaned solo clusters
      if (orphanIds.length > 0) {
        await supabase
          .from("cards")
          .update({ cluster_id: null })
          .in("id", orphanIds);
      }
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveCard(null)}
    >
      <div className="flex gap-4 p-4 min-h-full overflow-x-auto touch-pan-x">
        {columns.map((column) => {
          const cards = sortedCards(column.id);
          return (
            <div
              key={column.id}
              className="flex-1 min-w-[280px] sm:min-w-[300px] max-w-[400px] flex flex-col"
            >
              <div className="flex items-center gap-2 mb-3 glass rounded-xl px-3 py-2">
                <span className="text-lg">{column.icon}</span>
                <h2
                  className="font-semibold"
                  style={{ color: column.color }}
                >
                  {column.title}
                </h2>
                <span className="text-xs font-medium ml-auto bg-primary/10 text-primary rounded-full px-2 py-0.5">
                  {column.cards.length} cards
                </span>
              </div>

              <DroppableColumn column={column}>
                <SortableContext
                  items={cards.map((c) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div
                    className="space-y-3 pr-1"
                  >
                    {(board.status === "discussing" || board.status === "collecting")
                      ? (() => {
                          const groupMap = new Map<string, CardWithVotes[]>();
                          const ungrouped: CardWithVotes[] = [];
                          for (const card of cards) {
                            if (card.cluster_id) {
                              const g = groupMap.get(card.cluster_id) ?? [];
                              g.push(card);
                              groupMap.set(card.cluster_id, g);
                            } else {
                              ungrouped.push(card);
                            }
                          }
                          const groups = Array.from(groupMap.values());
                          return (
                            <>
                              {groups.map((groupedCards, i) => (
                                <CardGroup
                                  key={groupedCards[0].cluster_id!}
                                  cards={groupedCards}
                                  groupIndex={i + 1}
                                  column={column}
                                />
                              ))}
                              {ungrouped.map((card) => (
                                <RetroCard key={card.id} card={card} />
                              ))}
                            </>
                          );
                        })()
                      : cards.map((card) => (
                          <RetroCard key={card.id} card={card} />
                        ))}
                    <AddCardForm columnId={column.id} />
                  </div>
                </SortableContext>
              </DroppableColumn>
            </div>
          );
        })}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeCard && <RetroCard card={activeCard} isDragOverlay />}
      </DragOverlay>
    </DndContext>
  );
}
