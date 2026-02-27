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
