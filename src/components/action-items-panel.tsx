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
import { CheckSquare, Plus, Trash2, Circle, CheckCircle2, Clock } from "lucide-react";
import type { ActionItem, ActionItemStatus } from "@/lib/types/database";

function ActionItemRow({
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
  const cycleStatus = () => {
    const next: Record<ActionItemStatus, ActionItemStatus> = {
      open: "in_progress",
      in_progress: "done",
      done: "open",
    };
    onUpdate(item.id, { status: next[item.status] });
  };

  const StatusIcon = item.status === "done"
    ? CheckCircle2
    : item.status === "in_progress"
      ? Clock
      : Circle;

  const statusColor = item.status === "done"
    ? "text-green-500"
    : item.status === "in_progress"
      ? "text-blue-500"
      : "text-muted-foreground/50";

  return (
    <div className="group">
      {/* Main row: icon + text */}
      <div className="flex items-start gap-3 py-2 px-1">
        <button
          onClick={cycleStatus}
          className={`mt-0.5 shrink-0 transition-colors hover:text-primary ${statusColor}`}
          title={`Status: ${item.status.replace("_", " ")}`}
        >
          <StatusIcon className="h-[18px] w-[18px]" />
        </button>
        <div className="flex-1 min-w-0">
          <p className={`text-sm leading-relaxed ${item.status === "done" ? "line-through text-muted-foreground" : ""}`}>
            {item.text}
          </p>
          {/* Metadata row — always visible but subtle */}
          <div className="flex items-center gap-3 mt-1.5">
            <Select
              value={item.assignee || "unassigned"}
              onValueChange={(v) =>
                onUpdate(item.id, { assignee: v === "unassigned" ? "" : v })
              }
            >
              <SelectTrigger className="h-auto w-auto gap-1 border-0 p-0 text-xs text-muted-foreground shadow-none hover:text-foreground focus:ring-0">
                <span>{item.assignee ? `${participants.find(p => p.name === item.assignee)?.avatar ?? "👤"} ${item.assignee}` : "Unassigned"}</span>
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

            <label className="relative text-xs text-muted-foreground hover:text-foreground cursor-pointer">
              <span>{item.due_date ?? "No date"}</span>
              <input
                type="date"
                value={item.due_date ?? ""}
                onChange={(e) =>
                  onUpdate(item.id, { due_date: e.target.value || null })
                }
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>

            <button
              className="ml-auto opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
              onClick={() => onDelete(item.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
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
      <SheetContent className="w-[420px] sm:w-[480px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            Action Items
            {actionItems.length > 0 && (
              <span className="text-sm font-normal text-muted-foreground">
                {openItems.length} open
              </span>
            )}
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6">
          {/* Add new — clean inline input */}
          <div className="flex items-center gap-2 mb-6">
            <div className="shrink-0 text-muted-foreground/30">
              <Circle className="h-[18px] w-[18px]" />
            </div>
            <Input
              placeholder="Add an action item..."
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              className="border-0 shadow-none px-0 text-sm placeholder:text-muted-foreground/50 focus-visible:ring-0"
            />
            {newText.trim() && (
              <Button size="sm" variant="ghost" onClick={handleAdd} className="shrink-0 h-7 px-2">
                <Plus className="h-4 w-4" />
              </Button>
            )}
          </div>

          {openItems.length === 0 && doneItems.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              No action items yet.
            </p>
          )}

          {/* Open items */}
          {openItems.length > 0 && (
            <div className="divide-y">
              {openItems.map((item) => (
                <ActionItemRow
                  key={item.id}
                  item={item}
                  participants={participants}
                  onUpdate={updateActionItem}
                  onDelete={deleteActionItem}
                />
              ))}
            </div>
          )}

          {/* Completed items */}
          {doneItems.length > 0 && (
            <div className="mt-6 pt-4 border-t">
              <div className="flex items-center justify-between mb-2 px-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Done ({doneItems.length})
                </p>
                <button
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                  onClick={() => doneItems.forEach((item) => deleteActionItem(item.id))}
                >
                  Clear all
                </button>
              </div>
              <div className="divide-y">
                {doneItems.map((item) => (
                  <ActionItemRow
                    key={item.id}
                    item={item}
                    participants={participants}
                    onUpdate={updateActionItem}
                    onDelete={deleteActionItem}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
