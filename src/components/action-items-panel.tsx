"use client";

import { useState } from "react";
import { useBoardContext } from "@/components/board-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckSquare, Plus, Trash2, Calendar, User } from "lucide-react";
import type { ActionItem, ActionItemStatus } from "@/lib/types/database";

const STATUS_CONFIG: Record<ActionItemStatus, { label: string; color: string; bg: string }> = {
  open: { label: "Open", color: "text-yellow-600", bg: "bg-yellow-500" },
  in_progress: { label: "In Progress", color: "text-blue-600", bg: "bg-blue-500" },
  done: { label: "Done", color: "text-green-600", bg: "bg-green-500" },
};

function ActionItemCard({
  item,
  participants,
  onUpdate,
  onDelete,
}: {
  item: ActionItem;
  participants: { sessionId: string; name: string; avatar: string }[];
  onUpdate: (id: string, updates: Partial<ActionItem>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const status = STATUS_CONFIG[item.status];

  return (
    <div className="rounded-lg border bg-card p-3 space-y-2.5">
      {/* Top row: status badge + delete */}
      <div className="flex items-center justify-between">
        <Select
          value={item.status}
          onValueChange={(v) => onUpdate(item.id, { status: v as ActionItemStatus })}
        >
          <SelectTrigger className="h-6 w-auto gap-1.5 border-0 px-2 text-xs font-medium shadow-none">
            <span className={`h-1.5 w-1.5 rounded-full ${status.bg}`} />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="done">Done</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-muted-foreground hover:text-destructive"
          onClick={() => onDelete(item.id)}
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>

      {/* Action text */}
      <p className="text-sm leading-relaxed">{item.text}</p>

      {/* Bottom row: assignee + due date */}
      <div className="flex items-center gap-2">
        <Select
          value={item.assignee || "unassigned"}
          onValueChange={(v) =>
            onUpdate(item.id, { assignee: v === "unassigned" ? "" : v })
          }
        >
          <SelectTrigger className="h-7 flex-1 text-xs gap-1.5">
            <User className="h-3 w-3 text-muted-foreground shrink-0" />
            <SelectValue placeholder="Assign..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unassigned">Unassigned</SelectItem>
            {participants.map((p) => (
              <SelectItem key={p.sessionId} value={p.name}>
                {p.avatar} {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative flex-1">
          <Calendar className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground pointer-events-none" />
          <Input
            type="date"
            value={item.due_date ?? ""}
            onChange={(e) =>
              onUpdate(item.id, { due_date: e.target.value || null })
            }
            className="h-7 text-xs pl-7"
          />
        </div>
      </div>
    </div>
  );
}

export function ActionItemsPanel() {
  const { actionItems, addActionItem, updateActionItem, deleteActionItem, participants } =
    useBoardContext();
  const [newText, setNewText] = useState("");

  const handleAdd = async () => {
    if (!newText.trim()) return;
    await addActionItem(newText);
    setNewText("");
  };

  const openItems = actionItems.filter((i) => i.status !== "done");
  const doneItems = actionItems.filter((i) => i.status === "done");

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="gap-1">
          <CheckSquare className="h-4 w-4" />
          Actions
          {openItems.length > 0 && (
            <Badge variant="secondary" className="ml-1">
              {openItems.length}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[450px] sm:w-[540px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Action Items</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {/* Add new */}
          <div className="flex gap-2">
            <Input
              placeholder="New action item..."
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
            <Button size="icon" onClick={handleAdd} disabled={!newText.trim()}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {openItems.length === 0 && doneItems.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No action items yet. Add one above or generate suggestions with AI.
            </p>
          )}

          {/* Open items */}
          <div className="space-y-3">
            {openItems.map((item) => (
              <ActionItemCard
                key={item.id}
                item={item}
                participants={participants}
                onUpdate={updateActionItem}
                onDelete={deleteActionItem}
              />
            ))}
          </div>

          {/* Completed items */}
          {doneItems.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-foreground">
                  Completed ({doneItems.length})
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-muted-foreground"
                  onClick={() => doneItems.forEach((item) => deleteActionItem(item.id))}
                >
                  Clear all
                </Button>
              </div>
              <div className="space-y-1">
                {doneItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 p-2 rounded-lg text-muted-foreground"
                  >
                    <CheckSquare className="h-3.5 w-3.5 shrink-0 text-green-500" />
                    <span className="text-sm flex-1 line-through">{item.text}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0"
                      onClick={() => deleteActionItem(item.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
