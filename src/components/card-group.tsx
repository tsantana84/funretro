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
    <div
      className="relative mb-2 rounded-lg overflow-hidden"
      style={{
        backgroundColor: `${column.color}12`,
        border: `2px solid ${column.color}50`,
      }}
    >
      {/* Group header */}
      <div
        className="flex items-center gap-2 px-3 py-2 text-sm font-semibold"
        style={{
          backgroundColor: `${column.color}30`,
          color: column.color,
        }}
      >
        <span className="text-base">🔗</span>
        <span>Group {groupIndex}</span>
        <span className="ml-auto text-xs font-normal opacity-70">
          {cards.length} {cards.length === 1 ? "card" : "cards"}
        </span>
      </div>
      {/* Grouped cards */}
      <div className="space-y-2 p-2">
        {cards.map((card) => (
          <RetroCard key={card.id} card={card} />
        ))}
      </div>
    </div>
  );
}
