"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Smile } from "lucide-react";

const EMOJI_CATEGORIES: { name: string; emojis: string[] }[] = [
  {
    name: "Smileys",
    emojis: [
      "😀", "😃", "😄", "😁", "😅", "😂", "🤣", "😊",
      "😇", "🙂", "😉", "😍", "🥰", "😘", "😎", "🤩",
      "🤔", "🤨", "😐", "😑", "😶", "🙄", "😏", "😬",
      "😮", "😯", "😲", "😳", "🥺", "😢", "😭", "😤",
    ],
  },
  {
    name: "Hands",
    emojis: [
      "👍", "👎", "👏", "🙌", "🤝", "🙏", "💪", "✌️",
      "🤞", "🤟", "🤘", "👌", "🤌", "👈", "👉", "👆",
      "👇", "☝️", "✋", "🤚", "🖐️", "🖖", "👋", "🤙",
    ],
  },
  {
    name: "Hearts",
    emojis: [
      "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍",
      "💔", "❤️‍🔥", "💕", "💞", "💓", "💗", "💖", "💝",
    ],
  },
  {
    name: "Objects",
    emojis: [
      "🔥", "⭐", "🌟", "✨", "💡", "🎯", "🚀", "🎉",
      "🎊", "🏆", "🥇", "🏅", "💎", "🔔", "📌", "📍",
      "🚩", "🏁", "💬", "💭", "🗣️", "⚡", "🌈", "☀️",
    ],
  },
  {
    name: "Symbols",
    emojis: [
      "✅", "❌", "⚠️", "❓", "❗", "💯", "🔴", "🟢",
      "🔵", "🟡", "⬆️", "⬇️", "➡️", "⬅️", "🔄", "➕",
    ],
  },
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

export function EmojiPicker({ onSelect }: EmojiPickerProps) {
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(0);

  const handleSelect = (emoji: string) => {
    onSelect(emoji);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-foreground cursor-pointer"
          type="button"
        >
          <Smile className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[280px] p-0"
        side="top"
        align="start"
        sideOffset={8}
      >
        {/* Category tabs */}
        <div className="flex border-b px-1 pt-1">
          {EMOJI_CATEGORIES.map((cat, i) => (
            <button
              key={cat.name}
              className={`flex-1 px-1 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                activeCategory === i
                  ? "text-primary border-b-2 border-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setActiveCategory(i)}
              type="button"
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Emoji grid */}
        <div className="grid grid-cols-8 gap-0.5 p-2 max-h-[200px] overflow-y-auto">
          {EMOJI_CATEGORIES[activeCategory].emojis.map((emoji) => (
            <button
              key={emoji}
              className="h-8 w-8 flex items-center justify-center rounded-md text-lg hover:bg-muted transition-colors cursor-pointer"
              onClick={() => handleSelect(emoji)}
              type="button"
            >
              {emoji}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
