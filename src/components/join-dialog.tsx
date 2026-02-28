"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { getAvatarSet, getRandomAvatarSet } from "@/lib/avatars";
import { useBoardContext } from "@/components/board-provider";

interface JoinDialogProps {
  boardSlug: string;
}

export function JoinDialog({ boardSlug }: JoinDialogProps) {
  const { displayName, joinBoard } = useBoardContext();
  const [name, setName] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
  const [avatars, setAvatars] = useState(() => getAvatarSet(boardSlug));

  const isOpen = !displayName;

  const handleJoin = () => {
    if (!name.trim() || !selectedAvatar) return;
    joinBoard(name.trim(), selectedAvatar);
  };

  const refreshAvatars = () => {
    setAvatars(getRandomAvatarSet());
    setSelectedAvatar(null);
  };

  return (
    <Dialog open={isOpen}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Join the retro</DialogTitle>
          <DialogDescription>
            Choose a name and avatar to get started
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Display Name</Label>
            <Input
              id="name"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleJoin()}
            />
          </div>

          <div className="space-y-2">
            <Label>Pick your avatar</Label>
            <div className="grid grid-cols-6 gap-2">
              {avatars.map((avatar) => (
                <button
                  key={avatar}
                  type="button"
                  className={cn(
                    "h-12 w-12 text-2xl rounded-lg transition-all hover:glass-card hover:scale-105",
                    selectedAvatar === avatar && "bg-primary/20 ring-2 ring-primary glow-sm"
                  )}
                  onClick={() => setSelectedAvatar(avatar)}
                >
                  {avatar}
                </button>
              ))}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={refreshAvatars}
              className="w-full"
            >
              🔄 More avatars
            </Button>
          </div>

          <Button
            className="w-full gradient-btn"
            size="lg"
            onClick={handleJoin}
            disabled={!name.trim() || !selectedAvatar}
          >
            Join Board →
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
