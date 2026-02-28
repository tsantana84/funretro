"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ThumbsUp, Pencil, Trash2, Check, X, ClipboardList } from "lucide-react";
import { useBoardContext } from "@/components/board-provider";
import type { CardWithVotes } from "@/lib/types/database";
import { cn } from "@/lib/utils";
import { getUserColor, getCardRotation } from "@/lib/card-style";
import { EmojiPicker } from "@/components/emoji-picker";

interface RetroCardProps {
  card: CardWithVotes;
  isDragOverlay?: boolean;
}

export function RetroCard({ card, isDragOverlay = false }: RetroCardProps) {
  const { board, sessionId, toggleVote, updateCard, deleteCard, addActionItem } =
    useBoardContext();
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(card.text);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isOwner = card.author_session_id === sessionId;
  const isBlurred = board.settings.cardsBlurred && !isOwner;
  const isAnonymous = board.settings.anonymous;
  const canVote = board.status === "voting" && !board.settings.votingLocked;

  const bgColor = getUserColor(card.author_session_id);
  const rotation = isDragging || isDragOverlay ? 0 : getCardRotation(card.id);

  const handleSave = async () => {
    if (!editText.trim()) return;
    await updateCard(card.id, editText);
    setIsEditing(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={cn(isDragging && "opacity-0")}
    >
      <div
        className={cn(
          "sticky-note group rounded-xl",
          isBlurred && "blur-sm hover:blur-none",
          isDragOverlay && "sticky-note-dragging"
        )}
        style={{
          backgroundColor: bgColor,
          transform: `rotate(${rotation}deg)`,
          transition: isDragOverlay
            ? "none"
            : "transform 0.2s ease, box-shadow 0.2s ease",
        }}
      >
        {/* Adhesive strip — NOT a drag handle */}
        <div className="sticky-note-strip rounded-t-xl" style={{ backgroundColor: bgColor }}>
          <div className="flex items-center gap-1.5 px-3 py-1.5">
            <span className="text-sm">{isAnonymous ? "🙈" : card.author_avatar}</span>
            <span className={`text-xs font-medium truncate ${isAnonymous ? "text-gray-500" : "text-gray-700"}`}>
              {isAnonymous ? "Anonymous" : card.author_name}
            </span>
          </div>
        </div>

        {/* Card body — drag handle */}
        <div
          className={cn(
            "px-3 pt-2 pb-1 transition-shadow hover:shadow-lg",
            !isEditing && "cursor-grab active:cursor-grabbing"
          )}
          {...(!isEditing ? listeners : {})}
        >
          {isEditing ? (
            <div className="space-y-1">
              <Textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="min-h-[60px] text-sm bg-transparent border-gray-400/60 resize-none focus-visible:ring-0"
                autoFocus
              />
              <EmojiPicker onSelect={(emoji) => setEditText((prev) => prev + emoji)} />
            </div>
          ) : (
            <p className="text-sm text-gray-900 whitespace-pre-wrap min-h-[40px] leading-relaxed select-none">
              {card.text}
            </p>
          )}
        </div>

        {/* Footer — NOT a drag handle */}
        <div className="flex items-center justify-between px-3 pb-2 pt-1">
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-7 gap-1 text-xs rounded-full",
              card.hasVoted
                ? "bg-gray-800/20 text-gray-800 hover:bg-gray-800/30"
                : "text-gray-600 hover:bg-gray-800/10"
            )}
            onClick={() => toggleVote(card.id)}
            disabled={!canVote && !card.hasVoted}
          >
            <ThumbsUp className="h-3 w-3" />
            {card.votes > 0 && (board.status === "discussing" || board.status === "closed") && card.votes}
          </Button>

          {(board.status === "discussing" || board.status === "closed") && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-gray-600 hover:text-gray-900 hover:bg-gray-800/10"
              onClick={() => addActionItem(card.text, card.id)}
              title="Create action item"
            >
              <ClipboardList className="h-3 w-3" />
            </Button>
          )}

          {isOwner && !isEditing && board.status !== "closed" && (
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 text-gray-600 hover:text-gray-900 hover:bg-gray-800/10"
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
                className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-500/10"
                onClick={() => deleteCard(card.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          )}

          {isOwner && isEditing && (
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => setIsEditing(false)}
              >
                <X className="h-3 w-3" />
              </Button>
              <Button size="sm" className="h-7 px-2" onClick={handleSave}>
                <Check className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>


      </div>
    </div>
  );
}
