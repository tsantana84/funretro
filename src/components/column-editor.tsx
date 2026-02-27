"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, X, GripVertical } from "lucide-react";

const COLOR_PALETTE = [
  "#22c55e", "#ef4444", "#3b82f6", "#f59e0b", "#6366f1",
  "#ec4899", "#14b8a6", "#f97316", "#8b5cf6", "#06b6d4",
];

const EMOJI_OPTIONS = [
  "\u{1F4AC}", "\u{1F60A}", "\u{1F61F}", "\u{1F3AF}", "\u25B6\uFE0F", "\u23F9\uFE0F", "\u{1F504}", "\u{1F621}", "\u{1F622}", "\u{1F44D}",
  "\u{1F4DA}", "\u274C", "\u{1F4AD}", "\u{1F4A8}", "\u2693", "\u{1FAA8}", "\u{1F3DD}\uFE0F", "\u{1F5D1}\uFE0F", "\u2795", "\u2705", "\u{1F4C8}",
];

export interface ColumnConfig {
  title: string;
  color: string;
  icon: string;
}

interface ColumnEditorProps {
  columns: ColumnConfig[];
  onChange: (columns: ColumnConfig[]) => void;
}

export function ColumnEditor({ columns, onChange }: ColumnEditorProps) {
  const [editingEmoji, setEditingEmoji] = useState<number | null>(null);

  const updateColumn = (index: number, updates: Partial<ColumnConfig>) => {
    const updated = columns.map((col, i) =>
      i === index ? { ...col, ...updates } : col
    );
    onChange(updated);
  };

  const addColumn = () => {
    if (columns.length >= 6) return;
    onChange([
      ...columns,
      {
        title: `Column ${columns.length + 1}`,
        color: COLOR_PALETTE[columns.length % COLOR_PALETTE.length],
        icon: "\u{1F4AC}",
      },
    ]);
  };

  const removeColumn = (index: number) => {
    if (columns.length <= 1) return;
    onChange(columns.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {columns.map((col, index) => (
        <div key={index} className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />

          <div className="relative">
            <button
              type="button"
              className="text-xl p-1 hover:bg-muted rounded"
              onClick={() =>
                setEditingEmoji(editingEmoji === index ? null : index)
              }
            >
              {col.icon}
            </button>
            {editingEmoji === index && (
              <div className="absolute top-full left-0 z-50 mt-1 p-2 bg-popover border rounded-lg shadow-lg grid grid-cols-7 gap-1">
                {EMOJI_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="text-lg p-1 hover:bg-muted rounded"
                    onClick={() => {
                      updateColumn(index, { icon: emoji });
                      setEditingEmoji(null);
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Input
            value={col.title}
            onChange={(e) => updateColumn(index, { title: e.target.value })}
            className="flex-1"
            placeholder="Column name"
          />

          <div className="flex gap-1 shrink-0">
            {COLOR_PALETTE.slice(0, 5).map((color) => (
              <button
                key={color}
                type="button"
                className={`w-6 h-6 rounded-full border-2 transition-all ${
                  col.color === color ? "border-foreground scale-110" : "border-transparent"
                }`}
                style={{ backgroundColor: color }}
                onClick={() => updateColumn(index, { color })}
              />
            ))}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => removeColumn(index)}
            disabled={columns.length <= 1}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}

      {columns.length < 6 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addColumn}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-1" /> Add Column
        </Button>
      )}
    </div>
  );
}
