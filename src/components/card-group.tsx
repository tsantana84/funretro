"use client";

import type { CardWithVotes, Column } from "@/lib/types/database";
import { RetroCard } from "@/components/retro-card";
import { Link2 } from "lucide-react";

interface CardGroupProps {
  cards: CardWithVotes[];
  groupIndex: number;
  column: Column;
}

export function CardGroup({ cards, groupIndex, column }: CardGroupProps) {
  return (
    <div
      className="relative mb-2 rounded-xl overflow-hidden glass-card"
    >
      {/* Group header */}
      <div
        className="flex items-center gap-2 px-3 py-2 text-sm font-semibold backdrop-blur-sm"
        style={{
          backgroundColor: `${column.color}30`,
          color: column.color,
        }}
      >
        <Link2 className="h-4 w-4" />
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
