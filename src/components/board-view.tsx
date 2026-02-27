"use client";

import { useBoardContext } from "@/components/board-provider";

export function BoardView() {
  const { displayName, board, columns } = useBoardContext();

  if (!displayName) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      <div className="border-b px-4 py-2 flex items-center justify-between">
        <h1 className="font-semibold text-lg">{board.title}</h1>
        <span className="text-sm text-muted-foreground">
          {columns.reduce((sum, col) => sum + col.cards.length, 0)} cards
        </span>
      </div>
      <div className="flex-1 flex gap-4 p-4 overflow-x-auto">
        {columns.map((column) => (
          <div key={column.id} className="flex-1 min-w-[300px]">
            <h2 className="font-semibold mb-2" style={{ color: column.color }}>
              {column.icon} {column.title}
            </h2>
            <div className="space-y-2">
              {column.cards.map((card) => (
                <div key={card.id} className="p-3 rounded-lg border bg-card text-card-foreground">
                  <p className="text-sm">{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
