"use client";

import { useState, useEffect, useRef } from "react";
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

function computeTimeLeft(settings: {
  timerDurationSeconds: number;
  timerStartedAt: string | null;
  timerRunning: boolean;
}): number {
  if (!settings.timerRunning || !settings.timerStartedAt) {
    // Not running — if startedAt exists, show frozen time; otherwise full duration
    if (settings.timerStartedAt) {
      const elapsed = Math.floor(
        (Date.now() - new Date(settings.timerStartedAt).getTime()) / 1000
      );
      return Math.max(0, settings.timerDurationSeconds - elapsed);
    }
    return settings.timerDurationSeconds;
  }
  const elapsed = Math.floor(
    (Date.now() - new Date(settings.timerStartedAt).getTime()) / 1000
  );
  return Math.max(0, settings.timerDurationSeconds - elapsed);
}

export function Timer() {
  const { board, isFacilitator, updateBoardSettings } = useBoardContext();
  const totalDuration = board.settings.timerDurationSeconds;
  const isRunning = board.settings.timerRunning;

  const [timeLeft, setTimeLeft] = useState(() => computeTimeLeft(board.settings));
  const didPlayEndRef = useRef(false);
  const didPlayWarningRef = useRef(false);

  // Recompute when board settings change (realtime updates)
  useEffect(() => {
    setTimeLeft(computeTimeLeft(board.settings));
  }, [board.settings.timerStartedAt, board.settings.timerRunning, board.settings.timerDurationSeconds]);

  // Tick every second when running
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setTimeLeft(computeTimeLeft(board.settings));
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning, board.settings]);

  // Sound effects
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
      // Auto-stop when timer hits 0
      if (isFacilitator) {
        updateBoardSettings({ timerRunning: false });
      }
    }
    if (timeLeft > 30) didPlayWarningRef.current = false;
    if (timeLeft > 0) didPlayEndRef.current = false;
  }, [timeLeft, isRunning, isFacilitator, updateBoardSettings]);

  const handlePlayPause = () => {
    if (isRunning) {
      // Pause — freeze the elapsed time by updating startedAt to reflect remaining time
      updateBoardSettings({
        timerRunning: false,
        timerStartedAt: new Date(Date.now() - (totalDuration - timeLeft) * 1000).toISOString(),
      });
    } else {
      // Play — set startedAt so remaining time = current timeLeft
      updateBoardSettings({
        timerRunning: true,
        timerStartedAt: new Date(Date.now() - (totalDuration - timeLeft) * 1000).toISOString(),
      });
    }
  };

  const handleReset = () => {
    updateBoardSettings({
      timerRunning: false,
      timerStartedAt: null,
    });
  };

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
            onClick={handlePlayPause}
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
            onClick={handleReset}
          >
            <RotateCcw className="h-3 w-3" />
          </Button>
          <Select
            value={String(totalDuration)}
            onValueChange={(v) =>
              updateBoardSettings({
                timerDurationSeconds: Number(v),
                timerRunning: false,
                timerStartedAt: null,
              })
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
