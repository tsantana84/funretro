"use client";

import { useState } from "react";
import { useBoardContext } from "@/components/board-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Sparkles, Copy, Loader2 } from "lucide-react";

interface AISummary {
  themes: { theme: string; count: number; summary: string }[];
  sentiment: { positive_pct: number; summary: string };
  actionItems: { text: string; priority: string }[];
}

export function AISummaryPanel() {
  const { board, addActionItem } = useBoardContext();
  const [summary, setSummary] = useState<AISummary | null>(null);
  const [loading, setLoading] = useState(false);

  const generateSummary = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId: board.id }),
      });
      const data = await res.json();
      setSummary(data);
    } finally {
      setLoading(false);
    }
  };

  const copyAsMarkdown = () => {
    if (!summary) return;
    const md = `# Retro Summary — ${board.title}\n\n## Key Themes\n${summary.themes.map((t) => `- **${t.theme}** (${t.count} cards) — ${t.summary}`).join("\n")}\n\n## Sentiment\n${summary.sentiment.positive_pct}% positive — ${summary.sentiment.summary}\n\n## Suggested Action Items\n${summary.actionItems.map((a) => `- [ ] [${a.priority.toUpperCase()}] ${a.text}`).join("\n")}\n`;
    navigator.clipboard.writeText(md);
  };

  const adoptActionItem = async (text: string) => {
    await addActionItem(text);
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="gap-1">
          <Sparkles className="h-4 w-4" />
          AI Summary
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[450px] sm:w-[540px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Retro Summary
          </SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {!summary && (
            <Button onClick={generateSummary} disabled={loading} className="w-full gap-2">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {loading ? "Analyzing..." : "Generate AI Summary"}
            </Button>
          )}

          {summary && (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Key Themes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {summary.themes.map((t, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Badge variant="secondary" className="shrink-0">
                        {t.count}
                      </Badge>
                      <div>
                        <p className="text-sm font-medium">{t.theme}</p>
                        <p className="text-xs text-muted-foreground">{t.summary}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Sentiment</CardTitle>
                </CardHeader>
                <CardContent>
                  <Progress value={summary.sentiment.positive_pct} className="mb-2" />
                  <p className="text-xs text-muted-foreground">
                    {summary.sentiment.positive_pct}% positive — {summary.sentiment.summary}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Suggested Action Items</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {summary.actionItems.map((a, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Badge
                        variant={
                          a.priority === "high"
                            ? "destructive"
                            : a.priority === "medium"
                            ? "default"
                            : "secondary"
                        }
                        className="text-xs shrink-0"
                      >
                        {a.priority}
                      </Badge>
                      <span className="text-sm flex-1">{a.text}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="shrink-0 text-xs"
                        onClick={() => adoptActionItem(a.text)}
                      >
                        + Add
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={copyAsMarkdown} className="gap-1">
                  <Copy className="h-3 w-3" /> Copy Markdown
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={generateSummary}
                  disabled={loading}
                  className="gap-1"
                >
                  <Sparkles className="h-3 w-3" /> Regenerate
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
