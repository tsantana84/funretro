"use client";

import {
  DndContext,
  closestCorners,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useBoardContext } from "@/components/board-provider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RetroCard } from "@/components/retro-card";
import { AddCardForm } from "@/components/add-card-form";
import { createClient } from "@/lib/supabase/client";

export function BoardColumns() {
  const { columns, board, refreshBoard } = useBoardContext();
  const supabase = createClient();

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

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Find which columns the cards belong to
    const sourceCol = columns.find((c) =>
      c.cards.some((card) => card.id === activeId)
    );
    let targetCol = columns.find((c) =>
      c.cards.some((card) => card.id === overId)
    );

    // If over is a column ID (not a card), handle dropping on empty column
    if (!targetCol) {
      targetCol = columns.find((c) => c.id === overId);
    }

    if (!sourceCol || !targetCol) return;

    if (sourceCol.id === targetCol.id) {
      // Reorder within same column
      const cards = [...sourceCol.cards];
      const oldIndex = cards.findIndex((c) => c.id === activeId);
      const newIndex = cards.findIndex((c) => c.id === overId);
      if (oldIndex === -1 || newIndex === -1) return;

      const [moved] = cards.splice(oldIndex, 1);
      cards.splice(newIndex, 0, moved);

      // Update sort orders
      for (let i = 0; i < cards.length; i++) {
        await supabase
          .from("cards")
          .update({ sort_order: i })
          .eq("id", cards[i].id);
      }
    } else {
      // Move between columns
      await supabase
        .from("cards")
        .update({
          column_id: targetCol.id,
          sort_order: targetCol.cards.length,
        })
        .eq("id", activeId);
    }

    await refreshBoard();
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 p-4 h-full overflow-x-auto touch-pan-x">
        {columns.map((column) => {
          const cards = sortedCards(column.id);
          return (
            <div
              key={column.id}
              className="flex-1 min-w-[280px] sm:min-w-[300px] max-w-[400px] flex flex-col"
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
                <SortableContext
                  items={cards.map((c) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-2 pr-2">
                    {cards.map((card) => (
                      <RetroCard key={card.id} card={card} />
                    ))}
                    <AddCardForm columnId={column.id} />
                  </div>
                </SortableContext>
              </ScrollArea>
            </div>
          );
        })}
      </div>
    </DndContext>
  );
}
