"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw } from "lucide-react";
import { useBoardContext } from "@/components/board-provider";
import { playTimerEnd } from "@/lib/sounds";

export function Timer() {
  const { board, isFacilitator } = useBoardContext();
  const [timeLeft, setTimeLeft] = useState(board.settings.timerDurationSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const didPlayEndRef = useRef(false);

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((t) => t - 1);
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && isRunning) {
      if (!didPlayEndRef.current) {
        didPlayEndRef.current = true;
        playTimerEnd();
      }
      setIsRunning(false);
    }
    if (timeLeft > 0) {
      didPlayEndRef.current = false;
    }
  }, [timeLeft, isRunning]);

  const reset = useCallback(() => {
    setTimeLeft(board.settings.timerDurationSeconds);
    setIsRunning(false);
  }, [board.settings.timerDurationSeconds]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const isLow = timeLeft <= 30 && timeLeft > 0;

  return (
    <div className="flex items-center gap-2">
      <span
        className={`font-mono text-lg font-bold tabular-nums ${
          isLow ? "text-red-500 animate-pulse" : ""
        } ${timeLeft === 0 ? "text-red-500" : ""}`}
      >
        {minutes}:{seconds.toString().padStart(2, "0")}
      </span>
      {isFacilitator && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setIsRunning(!isRunning)}
          >
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={reset}
          >
            <RotateCcw className="h-3 w-3" />
          </Button>
        </>
      )}
    </div>
  );
}
