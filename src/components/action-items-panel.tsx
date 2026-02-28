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
import {
  CheckSquare,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  CalendarDays,
  UserCircle,
} from "lucide-react";
import type { ActionItem, ActionItemStatus } from "@/lib/types/database";

const STATUS_CONFIG: Record<
  ActionItemStatus,
  { label: string; gradient: string; text: string; bg: string; ring: string }
> = {
  open: {
    label: "To Do",
    gradient: "from-amber-400 to-orange-500",
    text: "text-amber-700 dark:text-amber-300",
    bg: "bg-amber-50 dark:bg-amber-950/30",
    ring: "ring-amber-200 dark:ring-amber-800",
  },
  in_progress: {
    label: "Doing",
    gradient: "from-blue-400 to-indigo-500",
    text: "text-blue-700 dark:text-blue-300",
    bg: "bg-blue-50 dark:bg-blue-950/30",
    ring: "ring-blue-200 dark:ring-blue-800",
  },
  done: {
    label: "Done",
    gradient: "from-emerald-400 to-green-500",
    text: "text-emerald-700 dark:text-emerald-300",
    bg: "bg-emerald-50 dark:bg-emerald-950/30",
    ring: "ring-emerald-200 dark:ring-emerald-800",
  },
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
  const assigneeData = participants.find((p) => p.name === item.assignee);

  return (
    <div
      className={`group relative rounded-xl ${status.bg} ring-1 ${status.ring} p-3.5 transition-all duration-200 hover:ring-2 cursor-default`}
    >
      {/* Gradient accent bar */}
      <div
        className={`absolute top-0 left-4 right-4 h-[2px] rounded-full bg-gradient-to-r ${status.gradient} opacity-60`}
      />

      {/* Top: status pill + delete */}
      <div className="flex items-center justify-between mb-2.5">
        <Select
          value={item.status}
          onValueChange={(v) =>
            onUpdate(item.id, { status: v as ActionItemStatus })
          }
        >
          <SelectTrigger
            className={`h-6 w-auto gap-1.5 border-0 rounded-full px-2.5 text-[11px] font-semibold uppercase tracking-wide shadow-none ${status.bg} ${status.text} cursor-pointer`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full bg-gradient-to-r ${status.gradient}`}
            />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.entries(STATUS_CONFIG) as [ActionItemStatus, typeof status][]).map(
              ([key, cfg]) => (
                <SelectItem key={key} value={key}>
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full bg-gradient-to-r ${cfg.gradient}`}
                    />
                    {cfg.label}
                  </span>
                </SelectItem>
              )
            )}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground/50 hover:text-destructive transition-all duration-150 cursor-pointer"
          onClick={() => onDelete(item.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Text */}
      <p
        className={`text-[13px] leading-relaxed font-medium ${
          item.status === "done"
            ? "line-through text-muted-foreground/60"
            : "text-foreground"
        }`}
      >
        {item.text}
      </p>

      {/* Bottom: assignee + date chips */}
      <div className="flex items-center gap-2 mt-3">
        <Select
          value={item.assignee || "unassigned"}
          onValueChange={(v) =>
            onUpdate(item.id, { assignee: v === "unassigned" ? "" : v })
          }
        >
          <SelectTrigger className="h-7 w-auto max-w-[160px] gap-1.5 rounded-full border border-border/50 bg-background/60 px-2.5 text-xs shadow-none cursor-pointer">
            {assigneeData ? (
              <>
                <span className="text-sm leading-none">{assigneeData.avatar}</span>
                <span className="truncate">{assigneeData.name}</span>
              </>
            ) : (
              <>
                <UserCircle className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Assign</span>
              </>
            )}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unassigned">
              <span className="flex items-center gap-1.5">
                <UserCircle className="h-3.5 w-3.5" />
                Unassigned
              </span>
            </SelectItem>
            {participants.map((p) => (
              <SelectItem key={p.sessionId} value={p.name}>
                <span className="flex items-center gap-1.5">
                  <span className="text-sm">{p.avatar}</span>
                  {p.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <label className="relative flex items-center gap-1.5 h-7 rounded-full border border-border/50 bg-background/60 px-2.5 text-xs cursor-pointer hover:border-border transition-colors">
          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className={item.due_date ? "text-foreground" : "text-muted-foreground"}>
            {item.due_date
              ? new Date(item.due_date + "T00:00:00").toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })
              : "Date"}
          </span>
          <input
            type="date"
            value={item.due_date ?? ""}
            onChange={(e) =>
              onUpdate(item.id, { due_date: e.target.value || null })
            }
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}

export function ActionItemsPanel() {
  const {
    actionItems,
    addActionItem,
    updateActionItem,
    deleteActionItem,
    participants,
  } = useBoardContext();
  const [newText, setNewText] = useState("");

  const handleAdd = async () => {
    if (!newText.trim()) return;
    await addActionItem(newText);
    setNewText("");
  };

  const openItems = actionItems.filter((i) => i.status !== "done");
  const inProgressItems = actionItems.filter((i) => i.status === "in_progress");
  const doneItems = actionItems.filter((i) => i.status === "done");
  const totalItems = actionItems.length;
  const donePercent = totalItems > 0 ? Math.round((doneItems.length / totalItems) * 100) : 0;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="gap-1.5 cursor-pointer">
          <CheckSquare className="h-4 w-4" />
          Actions
          {openItems.length > 0 && (
            <Badge
              variant="secondary"
              className="ml-0.5 h-5 min-w-5 px-1.5 text-[10px] font-bold"
            >
              {openItems.length}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[440px] sm:w-[500px] overflow-y-auto p-0">
        {/* Header with gradient */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-6 pt-6 pb-4">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              Action Items
            </SheetTitle>
          </SheetHeader>

          {/* Progress bar */}
          {totalItems > 0 && (
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-semibold tabular-nums">{donePercent}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-500 transition-all duration-500 ease-out"
                  style={{ width: `${donePercent}%` }}
                />
              </div>
              <div className="flex items-center gap-3 mt-2 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500" />
                  {openItems.length - inProgressItems.length} to do
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-blue-400 to-indigo-500" />
                  {inProgressItems.length} doing
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-green-500" />
                  {doneItems.length} done
                </span>
              </div>
            </div>
          )}

          {/* Add new */}
          <div className="flex items-center gap-2 rounded-xl border bg-muted/30 px-3 py-2">
            <Plus className="h-4 w-4 text-muted-foreground shrink-0" />
            <Input
              placeholder="Add an action item..."
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              className="border-0 shadow-none p-0 h-auto text-sm bg-transparent placeholder:text-muted-foreground/50 focus-visible:ring-0"
            />
            {newText.trim() && (
              <Button
                size="sm"
                onClick={handleAdd}
                className="shrink-0 h-7 rounded-lg gap-1 text-xs cursor-pointer"
              >
                Add
                <ArrowRight className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-4">
          {totalItems === 0 && (
            <div className="text-center py-12">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
                <CheckSquare className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium">No action items yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Add one above or generate suggestions with AI
              </p>
            </div>
          )}

          {/* Open items */}
          {openItems.length > 0 && (
            <div className="space-y-2.5">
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
          )}

          {/* Done items — collapsible feel */}
          {doneItems.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Completed ({doneItems.length})
                </p>
                <button
                  className="text-[11px] text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                  onClick={() =>
                    doneItems.forEach((item) => deleteActionItem(item.id))
                  }
                >
                  Clear all
                </button>
              </div>
              <div className="space-y-2">
                {doneItems.map((item) => (
                  <ActionItemCard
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
