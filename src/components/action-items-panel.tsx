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
import { CheckSquare, Plus, Trash2 } from "lucide-react";
import type { ActionItemStatus } from "@/lib/types/database";

export function ActionItemsPanel() {
  const { actionItems, addActionItem, updateActionItem, deleteActionItem, participants } =
    useBoardContext();
  const [newText, setNewText] = useState("");

  const handleAdd = async () => {
    if (!newText.trim()) return;
    await addActionItem(newText);
    setNewText("");
  };

  const statusColors: Record<ActionItemStatus, string> = {
    open: "bg-yellow-500",
    in_progress: "bg-blue-500",
    done: "bg-green-500",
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

          <div className="space-y-2">
            {openItems.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2 p-2 rounded-lg border"
              >
                <span
                  className={`mt-1 h-2 w-2 rounded-full shrink-0 ${statusColors[item.status]}`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm">{item.text}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Select
                      value={item.assignee || "unassigned"}
                      onValueChange={(v) =>
                        updateActionItem(item.id, { assignee: v === "unassigned" ? "" : v })
                      }
                    >
                      <SelectTrigger className="h-6 text-xs max-w-[130px]">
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
                    <Input
                      type="date"
                      value={item.due_date ?? ""}
                      onChange={(e) =>
                        updateActionItem(item.id, {
                          due_date: e.target.value || null,
                        })
                      }
                      className="h-6 text-xs max-w-[140px]"
                    />
                  </div>
                </div>
                <Select
                  value={item.status}
                  onValueChange={(v) =>
                    updateActionItem(item.id, { status: v as ActionItemStatus })
                  }
                >
                  <SelectTrigger className="h-7 w-[110px] text-xs">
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
                  className="h-7 w-7 shrink-0 text-destructive"
                  onClick={() => deleteActionItem(item.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>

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
                    className="flex items-center gap-2 p-2 rounded-lg text-muted-foreground line-through"
                  >
                    <CheckSquare className="h-3 w-3 shrink-0" />
                    <span className="text-sm flex-1">{item.text}</span>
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
