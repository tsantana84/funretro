"use client";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { BoardTemplate } from "@/lib/types/database";

interface TemplatePickerProps {
  templates: BoardTemplate[];
  selectedId: string | null;
  onSelect: (template: BoardTemplate) => void;
}

export function TemplatePicker({ templates, selectedId, onSelect }: TemplatePickerProps) {
  return (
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
        </CardContent>
      </Card>
    </div>
  );
}
