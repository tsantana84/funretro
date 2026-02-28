"use client";

import type { CardWithVotes, Column } from "@/lib/types/database";
import { RetroCard } from "@/components/retro-card";

interface CardGroupProps {
  cards: CardWithVotes[];
  groupIndex: number;
  column: Column;
}

export function CardGroup({ cards, groupIndex, column }: CardGroupProps) {
  return (
    <div className="relative mb-1">
      {/* Group header */}
      <div
        className="flex items-center gap-2 px-3 py-1 rounded-t-sm text-xs font-medium text-muted-foreground"
        style={{
          backgroundColor: `${column.color}18`,
          borderLeft: `3px solid ${column.color}`,
        }}
      >
        <span>🔗</span>
        <span>Group {groupIndex}</span>
        <span className="ml-auto opacity-60">{cards.length} cards</span>
      </div>
      {/* Grouped cards */}
      <div
        className="space-y-2 pl-1 pt-1 pb-1"
        style={{ borderLeft: `3px solid ${column.color}40` }}
      >
        {cards.map((card) => (
          <RetroCard key={card.id} card={card} />
        ))}
      </div>
    </div>
  );
}
