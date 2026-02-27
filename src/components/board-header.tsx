"use client";

import { useBoardContext } from "@/components/board-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PresenceBar } from "@/components/presence-bar";
import { Timer } from "@/components/timer";
import { AISummaryPanel } from "@/components/ai-summary-panel";
import { ActionItemsPanel } from "@/components/action-items-panel";
import { Share2 } from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  collecting: "Collecting",
  voting: "Voting",
  discussing: "Discussing",
  closed: "Closed",
};

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-gray-500",
  collecting: "bg-green-500",
  voting: "bg-blue-500",
  discussing: "bg-purple-500",
  closed: "bg-red-500",
};

export function BoardHeader() {
  const { board } = useBoardContext();

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.origin + `/board/${board.slug}`);
  };

  return (
    <div className="border-b px-4 py-2 flex items-center justify-between gap-4 bg-background">
      <div className="flex items-center gap-3">
        <h1 className="font-semibold text-lg truncate">{board.title}</h1>
        <Badge variant="outline" className="gap-1">
          <span className={`h-2 w-2 rounded-full ${STATUS_COLORS[board.status]}`} />
          {STATUS_LABELS[board.status]}
        </Badge>
      </div>

      <Timer />

      <div className="flex items-center gap-3">
        <PresenceBar />
        <AISummaryPanel />
        <ActionItemsPanel />
        <Button variant="ghost" size="icon" onClick={copyLink}>
          <Share2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
