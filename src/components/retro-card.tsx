"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ThumbsUp, Pencil, Trash2, Check, X } from "lucide-react";
import { useBoardContext } from "@/components/board-provider";
import type { CardWithVotes } from "@/lib/types/database";
import { cn } from "@/lib/utils";

interface RetroCardProps {
  card: CardWithVotes;
}

export function RetroCard({ card }: RetroCardProps) {
  const { board, sessionId, toggleVote, updateCard, deleteCard } = useBoardContext();
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(card.text);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isOwner = card.author_session_id === sessionId;
  const isBlurred = board.settings.cardsBlurred && !isOwner;
  const isAnonymous = board.settings.anonymous;
  const canVote = board.status === "voting" && !board.settings.votingLocked;

  const handleSave = async () => {
    if (!editText.trim()) return;
    await updateCard(card.id, editText);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    await deleteCard(card.id);
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card
        className={cn(
          "group transition-all animate-card-enter",
          isBlurred && "blur-sm hover:blur-none",
          isDragging && "shadow-lg"
        )}
      >
        <CardContent className="p-3">
          {!isAnonymous && (
            <div className="flex items-center gap-1.5 mb-2 text-xs text-muted-foreground">
              <span className="text-sm">{card.author_avatar}</span>
              <span>{card.author_name}</span>
            </div>
          )}

          {isEditing ? (
            <div className="space-y-2">
              <Textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="min-h-[60px] text-sm"
                autoFocus
              />
              <div className="flex gap-1 justify-end">
                <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)}>
                  <X className="h-3 w-3" />
                </Button>
                <Button size="sm" onClick={handleSave}>
                  <Check className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm whitespace-pre-wrap">{card.text}</p>
          )}

          <div className="flex items-center justify-between mt-2 pt-2 border-t">
            <Button
              variant={card.hasVoted ? "default" : "ghost"}
              size="sm"
              className="h-7 gap-1 text-xs"
              onClick={() => toggleVote(card.id)}
              disabled={!canVote && !card.hasVoted}
            >
              <ThumbsUp className="h-3 w-3" />
              {card.votes > 0 && card.votes}
            </Button>

            {isOwner && !isEditing && (
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0"
                  onClick={() => {
                    setEditText(card.text);
                    setIsEditing(true);
                  }}
                >
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 text-destructive"
                  onClick={handleDelete}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
