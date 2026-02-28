"use client";

import { useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import { useBoardContext } from "@/components/board-provider";
import { playCelebration } from "@/lib/sounds";
import { toast } from "sonner";

export function RetroCelebration() {
  const { board, columns, actionItems } = useBoardContext();
  const hasFiredRef = useRef(false);
  const prevStatusRef = useRef(board.status);

  useEffect(() => {
    // Fire only on transition TO closed (not on initial load if already closed)
    if (
      board.status === "closed" &&
      prevStatusRef.current !== "closed" &&
      !hasFiredRef.current
    ) {
      hasFiredRef.current = true;

      // Confetti burst from both sides
      const duration = 2500;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.6 },
          colors: ["#6366f1", "#818cf8", "#a78bfa", "#10b981", "#f59e0b"],
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.6 },
          colors: ["#6366f1", "#818cf8", "#a78bfa", "#10b981", "#f59e0b"],
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };

      // Big center burst first
      confetti({
        particleCount: 100,
        spread: 100,
        origin: { y: 0.6 },
        colors: ["#6366f1", "#818cf8", "#a78bfa", "#10b981", "#f59e0b", "#ec4899"],
      });

      requestAnimationFrame(frame);
      playCelebration();

      // Stats toast
      const totalCards = columns.reduce((sum, col) => sum + col.cards.length, 0);
      const totalVotes = columns
        .flatMap((c) => c.cards)
        .reduce((sum, card) => sum + card.votes, 0);
      const totalActions = actionItems.length;

      toast.success("Retro Complete!", {
        description: `${totalCards} cards · ${totalVotes} votes · ${totalActions} action items`,
        duration: 6000,
      });
    }

    prevStatusRef.current = board.status;
  }, [board.status, columns, actionItems]);

  return null;
}
