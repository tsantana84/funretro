"use client";

import { useBoardContext } from "@/components/board-provider";
import { BoardHeader } from "@/components/board-header";
import { BoardColumns } from "@/components/board-columns";
import { FacilitatorBar } from "@/components/facilitator-bar";
import { RetroCelebration } from "@/components/retro-celebration";

export function BoardView() {
  const { displayName, isFacilitator } = useBoardContext();

  if (!displayName) return null;

  return (
    <div className="flex flex-col min-h-[calc(100vh-3.5rem)]">
      <BoardHeader />
      <div className="flex-1">
        <BoardColumns />
      </div>
      {isFacilitator && <FacilitatorBar />}
      <RetroCelebration />
    </div>
  );
}
