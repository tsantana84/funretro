"use client";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { BoardTemplate } from "@/lib/types/database";

const TEMPLATE_DESCRIPTIONS: Record<string, string> = {
  "Went Well / To Improve / Action Items": "Classic format for sprint retrospectives",
  "Start / Stop / Continue": "Identify new practices, bad habits, and good routines",
  "Mad / Sad / Glad": "Focus on team emotions and morale",
  "4Ls (Liked, Learned, Lacked, Longed For)": "Comprehensive reflection on the iteration",
  "Sailboat": "Visual metaphor for what drives and hinders the team",
  "DAKI (Drop, Add, Keep, Improve)": "Action-oriented framework for continuous improvement",
};

interface TemplatePickerProps {
  templates: BoardTemplate[];
  selectedId: string | null;
  onSelect: (template: BoardTemplate) => void;
}

export function TemplatePicker({ templates, selectedId, onSelect }: TemplatePickerProps) {
  const selectedTemplate =
    selectedId && selectedId !== "custom"
      ? templates.find((t) => t.id === selectedId)
      : null;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {templates.map((template) => (
          <Card
            key={template.id}
            className={cn(
              "cursor-pointer transition-all hover:ring-2 hover:ring-primary/50",
              selectedId === template.id && "ring-2 ring-primary"
            )}
            onClick={() => onSelect(template)}
          >
            <CardContent className="p-4">
              <div className="flex gap-1 mb-2 text-xl">
                {template.columns.slice(0, 4).map((col, i) => (
                  <span key={i}>{col.icon}</span>
                ))}
              </div>
              <p className="text-sm font-medium leading-tight">{template.name}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {TEMPLATE_DESCRIPTIONS[template.name] ?? ""}
              </p>
            </CardContent>
          </Card>
        ))}
        <Card
          className={cn(
            "cursor-pointer transition-all hover:ring-2 hover:ring-primary/50 border-dashed",
            selectedId === "custom" && "ring-2 ring-primary"
          )}
          onClick={() =>
            onSelect({
              id: "custom",
              name: "Custom",
              columns: [
                { title: "Column 1", color: "#22c55e", icon: "\u{1F4AC}" },
                { title: "Column 2", color: "#ef4444", icon: "\u{1F4AC}" },
                { title: "Column 3", color: "#3b82f6", icon: "\u{1F4AC}" },
              ],
              is_built_in: false,
            })
          }
        >
          <CardContent className="p-4">
            <div className="text-xl mb-2">{"\u270F\uFE0F"}</div>
            <p className="text-sm font-medium">Custom</p>
            <p className="text-xs text-muted-foreground mt-1">Build your own layout</p>
          </CardContent>
        </Card>
      </div>

      {/* Column preview for selected template */}
      {selectedTemplate && (
        <div className="flex gap-2 p-3 rounded-lg bg-muted/50 border">
          {selectedTemplate.columns.map((col, i) => (
            <div
              key={i}
              className="flex-1 flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium"
              style={{ backgroundColor: `${col.color}20`, color: col.color }}
            >
              <span>{col.icon}</span>
              <span className="truncate">{col.title}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
