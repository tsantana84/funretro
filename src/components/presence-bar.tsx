"use client";

import { useBoardContext } from "@/components/board-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function PresenceBar() {
  const { participants } = useBoardContext();

  return (
    <div className="flex items-center gap-1">
      <span className="text-sm text-muted-foreground mr-1">
        {participants.length} online
      </span>
      <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_6px_#22c55e] mr-2" />
      {participants.slice(0, 8).map((p) => (
        <Tooltip key={p.sessionId}>
          <TooltipTrigger asChild>
            <Avatar className="h-8 w-8 border transition-transform hover:scale-110">
              <AvatarFallback className="text-sm">{p.avatar}</AvatarFallback>
            </Avatar>
          </TooltipTrigger>
          <TooltipContent>{p.name}</TooltipContent>
        </Tooltip>
      ))}
      {participants.length > 8 && (
        <span className="text-xs text-muted-foreground ml-1">
          +{participants.length - 8}
        </span>
      )}
    </div>
  );
}
