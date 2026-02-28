"use client";

import { useState } from "react";
import { useBoardContext } from "@/components/board-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PresenceBar } from "@/components/presence-bar";
import { Timer } from "@/components/timer";
import { AISummaryPanel } from "@/components/ai-summary-panel";
import { ActionItemsPanel } from "@/components/action-items-panel";
import { Share2, Download, Volume2, VolumeX, Layers, RotateCcw, ThumbsUp } from "lucide-react";
import { exportAsMarkdown, exportAsJson, downloadFile } from "@/lib/export";
import { useSoundEnabled } from "@/lib/sounds";
import { toast } from "sonner";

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

function VotesRemainingBadge() {
  const { board, columns } = useBoardContext();
  const totalVotes = columns.flatMap((c) => c.cards).filter((c) => c.hasVoted).length;
  const maxVotes = board.settings.maxVotesPerPerson ?? 5;
  const remaining = maxVotes - totalVotes;

  return (
    <Badge variant="outline" className="gap-1 text-xs">
      <ThumbsUp className="h-3 w-3" />
      {remaining}/{maxVotes} votes left
    </Badge>
  );
}

export function BoardHeader() {
  const { board, columns, actionItems, isFacilitator, refreshBoard, resetGroups } = useBoardContext();
  const [soundEnabled, toggleSound] = useSoundEnabled();
  const [isGrouping, setIsGrouping] = useState(false);

  const handleAiGroup = async () => {
    setIsGrouping(true);
    try {
      const res = await fetch("/api/ai/cluster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId: board.id }),
      });
      if (!res.ok) throw new Error(`AI grouping failed: ${res.status}`);
      await refreshBoard();
    } catch {
      toast.error("Failed to group cards");
    } finally {
      setIsGrouping(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.origin + `/board/${board.slug}`);
  };

  const handleExportMarkdown = () => {
    const md = exportAsMarkdown(board, columns, actionItems);
    const filename = `${board.slug}-retro.md`;
    downloadFile(md, filename, "text/markdown");
  };

  const handleExportJson = () => {
    const json = exportAsJson(board, columns, actionItems);
    const filename = `${board.slug}-retro.json`;
    downloadFile(json, filename, "application/json");
  };

  return (
    <div className="glass border-b px-4 py-2 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <h1 className="font-semibold text-lg truncate gradient-text">{board.title}</h1>
        <Badge variant="outline" className="gap-1">
          <span className={`h-2 w-2 rounded-full ${STATUS_COLORS[board.status]}`} />
          {STATUS_LABELS[board.status]}
        </Badge>
      </div>

      <Timer />
      {board.status === "voting" && <VotesRemainingBadge />}

      <div className="flex items-center gap-3">
        <PresenceBar />
        <AISummaryPanel />
        <ActionItemsPanel />
        {(board.status === "discussing" || board.status === "collecting") && isFacilitator && (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs h-8"
              onClick={handleAiGroup}
              disabled={isGrouping}
            >
              <Layers className="h-3 w-3" />
              {isGrouping ? "Grouping…" : "✨ Group"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs h-8"
              onClick={resetGroups}
            >
              <RotateCcw className="h-3 w-3" />
              Reset groups
            </Button>
          </>
        )}
        <Button variant="ghost" size="icon" onClick={toggleSound} title={soundEnabled ? "Mute sounds" : "Unmute sounds"}>
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <Download className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleExportMarkdown}>
              Export as Markdown
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportJson}>
              Export as JSON
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="icon" onClick={copyLink}>
          <Share2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
