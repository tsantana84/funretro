"use client";

import { useBoardContext } from "@/components/board-provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ChevronRight,
  UserX,
  Users,
} from "lucide-react";
import type { BoardStatus } from "@/lib/types/database";

const PHASE_ORDER: BoardStatus[] = ["collecting", "voting", "discussing", "closed"];
const PHASE_LABELS: Record<string, string> = {
  collecting: "Collecting Cards",
  voting: "Voting",
  discussing: "Discussing",
  closed: "Closed",
};

export function FacilitatorBar() {
  const { board, updateBoardSettings, updateBoardStatus } = useBoardContext();

  const currentPhaseIndex = PHASE_ORDER.indexOf(board.status);
  const nextPhase = PHASE_ORDER[currentPhaseIndex + 1];

  return (
    <div className="glass border-t px-4 py-2 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-muted-foreground">
          Facilitator Controls
        </span>

        <div className="flex items-center gap-2">
          <Switch
            checked={board.settings.cardsBlurred}
            onCheckedChange={(blurred) =>
              updateBoardSettings({ cardsBlurred: blurred })
            }
          />
          <Label className="text-xs flex items-center gap-1 cursor-pointer">
            {board.settings.cardsBlurred ? (
              <EyeOff className="h-3 w-3" />
            ) : (
              <Eye className="h-3 w-3" />
            )}
            {board.settings.cardsBlurred ? "Cards Hidden" : "Cards Visible"}
          </Label>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            checked={board.settings.votingLocked}
            onCheckedChange={(locked) =>
              updateBoardSettings({ votingLocked: locked })
            }
          />
          <Label className="text-xs flex items-center gap-1 cursor-pointer">
            {board.settings.votingLocked ? (
              <Lock className="h-3 w-3" />
            ) : (
              <Unlock className="h-3 w-3" />
            )}
            {board.settings.votingLocked ? "Voting Locked" : "Voting Open"}
          </Label>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            checked={board.settings.anonymous}
            onCheckedChange={(anon) =>
              updateBoardSettings({ anonymous: anon })
            }
          />
          <Label className="text-xs flex items-center gap-1 cursor-pointer">
            {board.settings.anonymous ? (
              <UserX className="h-3 w-3" />
            ) : (
              <Users className="h-3 w-3" />
            )}
            {board.settings.anonymous ? "Anonymous" : "Names Visible"}
          </Label>
        </div>
      </div>

      {nextPhase && (
        <Button onClick={() => updateBoardStatus(nextPhase)} className="gradient-btn gap-1">
          Move to {PHASE_LABELS[nextPhase]}
          <ChevronRight className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
