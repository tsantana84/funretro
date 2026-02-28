"use client";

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
import { Share2, Download, Volume2, VolumeX } from "lucide-react";
import { exportAsMarkdown, exportAsJson, downloadFile } from "@/lib/export";
import { useSoundEnabled } from "@/lib/sounds";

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
  const { board, columns, actionItems } = useBoardContext();
  const [soundEnabled, toggleSound] = useSoundEnabled();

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
