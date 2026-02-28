"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Play, Pause, RotateCcw } from "lucide-react";
import { useBoardContext } from "@/components/board-provider";
import { playTimerEnd, playTimerWarning } from "@/lib/sounds";

const DURATION_OPTIONS = [
  { label: "3 min", value: 180 },
  { label: "5 min", value: 300 },
  { label: "10 min", value: 600 },
  { label: "15 min", value: 900 },
];

const RING_SIZE = 36;
const RING_STROKE = 3;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function Timer() {
  const { board, isFacilitator, updateBoardSettings } = useBoardContext();
  const totalDuration = board.settings.timerDurationSeconds;
  const [timeLeft, setTimeLeft] = useState(totalDuration);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const didPlayEndRef = useRef(false);
  const didPlayWarningRef = useRef(false);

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
    if (timeLeft === 30 && isRunning && !didPlayWarningRef.current) {
      didPlayWarningRef.current = true;
      playTimerWarning();
    }
    if (timeLeft === 0 && isRunning) {
      if (!didPlayEndRef.current) {
        didPlayEndRef.current = true;
        playTimerEnd();
      }
      setIsRunning(false);
    }
    if (timeLeft > 30) {
      didPlayWarningRef.current = false;
    }
    if (timeLeft > 0) {
      didPlayEndRef.current = false;
    }
  }, [timeLeft, isRunning]);

  const reset = useCallback(() => {
    setTimeLeft(totalDuration);
    setIsRunning(false);
  }, [totalDuration]);

  // Reset timer when duration setting changes
  useEffect(() => {
    setTimeLeft(totalDuration);
    setIsRunning(false);
  }, [totalDuration]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = totalDuration > 0 ? timeLeft / totalDuration : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);
  const ringColor =
    timeLeft <= 30 ? "#ef4444" : timeLeft <= 60 ? "#eab308" : "#22c55e";

  return (
    <div className="flex items-center gap-2">
      {/* SVG countdown ring */}
      <div className="relative" style={{ width: RING_SIZE, height: RING_SIZE }}>
        <svg width={RING_SIZE} height={RING_SIZE} className="-rotate-90">
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth={RING_STROKE}
            className="text-muted-foreground/20"
          />
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            stroke={ringColor}
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s ease" }}
          />
        </svg>
      </div>

      <span
        className={`font-mono text-lg font-bold tabular-nums ${
          timeLeft <= 30 && timeLeft > 0 ? "text-red-500 animate-pulse" : ""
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
            {isRunning ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={reset}
          >
            <RotateCcw className="h-3 w-3" />
          </Button>
          <Select
            value={String(totalDuration)}
            onValueChange={(v) =>
              updateBoardSettings({ timerDurationSeconds: Number(v) })
            }
          >
            <SelectTrigger className="h-7 w-[70px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DURATION_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={String(opt.value)}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      )}
    </div>
  );
}
