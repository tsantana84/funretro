"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { TemplatePicker } from "@/components/template-picker";
import { ColumnEditor, type ColumnConfig } from "@/components/column-editor";
import { createBoard } from "@/app/actions/board";
import type { BoardTemplate } from "@/lib/types/database";

export function CreateBoardForm({ templates }: { templates: BoardTemplate[] }) {
  const [selectedTemplate, setSelectedTemplate] = useState<BoardTemplate | null>(null);
  const [columns, setColumns] = useState<ColumnConfig[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTemplateSelect = (template: BoardTemplate) => {
    setSelectedTemplate(template);
    setColumns(template.columns);
  };

  const handleSubmit = async (formData: FormData) => {
    setIsSubmitting(true);
    formData.set("columns", JSON.stringify(columns));
    try {
      await createBoard(formData);
    } catch {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle>Create a new retrospective</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Board Title</Label>
            <Input
              id="title"
              name="title"
              placeholder="Sprint 42 Retro"
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Choose a template</Label>
            <TemplatePicker
              templates={templates}
              selectedId={selectedTemplate?.id ?? null}
              onSelect={handleTemplateSelect}
            />
          </div>

          {columns.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <Label>Customize columns</Label>
                <ColumnEditor columns={columns} onChange={setColumns} />
              </div>
            </>
          )}

          <Button
            type="submit"
            className="w-full gradient-btn"
            size="lg"
            disabled={columns.length === 0 || isSubmitting}
          >
            {isSubmitting ? "Creating..." : "Create Board \u2192"}
          </Button>
        </form>

        <Separator className="my-6" />

        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-2">
            Or paste a board link to join
          </p>
          <div className="flex gap-2">
            <Input placeholder="https://funretro.app/board/..." className="flex-1" />
            <Button variant="outline">Go</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
