import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";

function getOpenAI() {
  return new OpenAI();
}

export async function POST(req: NextRequest) {
  const { boardId } = await req.json();
  if (!boardId)
    return NextResponse.json({ error: "boardId required" }, { status: 400 });

  const supabase = await createClient();

  const [{ data: board }, { data: columns }, { data: cards }, { data: votes }] =
    await Promise.all([
      supabase.from("boards").select("*").eq("id", boardId).single(),
      supabase
        .from("columns")
        .select("*")
        .eq("board_id", boardId)
        .order("sort_order"),
      supabase.from("cards").select("*").eq("board_id", boardId),
      supabase.from("votes").select("*"),
    ]);

  if (!board || !columns || !cards) {
    return NextResponse.json({ error: "Board not found" }, { status: 404 });
  }

  const boardText = columns
    .map((col) => {
      const colCards = cards
        .filter((c: { column_id: string }) => c.column_id === col.id)
        .map((c: { text: string; id: string }) => {
          const voteCount = (votes ?? []).filter(
            (v: { card_id: string }) => v.card_id === c.id
          ).length;
          return `  - "${c.text}" (${voteCount} votes)`;
        })
        .join("\n");
      return `## ${col.title}\n${colCards || "  (no cards)"}`;
    })
    .join("\n\n");

  const completion = await getOpenAI().chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: "You analyze team retrospective boards and return structured JSON.",
      },
      {
        role: "user",
        content: `Analyze this retrospective board titled "${board.title}".

Here are the columns and cards:

${boardText}

Please provide:
1. **Key Themes** (3-5 recurring themes, with the number of related cards)
2. **Sentiment** (overall sentiment as a percentage positive/negative, with a one-line summary)
3. **Suggested Action Items** (3-5 concrete, actionable items based on the feedback)

Respond in JSON format:
{
  "themes": [{ "theme": "string", "count": number, "summary": "string" }],
  "sentiment": { "positive_pct": number, "summary": "string" },
  "actionItems": [{ "text": "string", "priority": "high" | "medium" | "low" }]
}`,
      },
    ],
  });

  const responseText = completion.choices[0].message.content ?? "";

  try {
    const parsed = JSON.parse(responseText);
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ raw: responseText });
  }
}
