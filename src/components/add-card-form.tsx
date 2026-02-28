"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useBoardContext } from "@/components/board-provider";
import { EmojiPicker } from "@/components/emoji-picker";

interface AddCardFormProps {
  columnId: string;
}

export function AddCardForm({ columnId }: AddCardFormProps) {
  const { addCard, board } = useBoardContext();
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");

  const canAdd = board.status === "collecting";

  if (!canAdd) return null;

  if (!isOpen) {
    return (
      <Button
        variant="ghost"
        className="w-full justify-start text-muted-foreground border-dashed border-2"
        onClick={() => setIsOpen(true)}
      >
        <Plus className="h-4 w-4 mr-1" /> Add card
      </Button>
    );
  }

  const handleSubmit = async () => {
    if (!text.trim()) return;
    await addCard(columnId, text);
    setText("");
  };

  return (
    <div className="glass-card p-3 space-y-2">
      <Textarea
        placeholder="Type your thought..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-h-[80px]"
        autoFocus
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
          }
        }}
      />
      <div className="flex items-center justify-between">
        <EmojiPicker onSelect={(emoji) => setText((prev) => prev + emoji)} />
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsOpen(false);
              setText("");
            }}
          >
            Cancel
          </Button>
          <Button size="sm" onClick={handleSubmit} disabled={!text.trim()}>
            Add
          </Button>
        </div>
      </div>
    </div>
  );
}
