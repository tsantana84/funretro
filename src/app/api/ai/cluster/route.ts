import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";

const anthropic = new Anthropic();

export async function POST(req: NextRequest) {
  const { boardId } = await req.json();
  if (!boardId)
    return NextResponse.json({ error: "boardId required" }, { status: 400 });

  const supabase = await createClient();

  const { data: cards } = await supabase
    .from("cards")
    .select("id, text, column_id")
    .eq("board_id", boardId);

  if (!cards || cards.length === 0) {
    return NextResponse.json({ clusters: [] });
  }

  const cardList = cards.map((c) => `ID:${c.id} — "${c.text}"`).join("\n");

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Group these retrospective cards by similar themes. Cards that express the same idea or concern should be in the same cluster.

Cards:
${cardList}

Respond in JSON format:
{
  "clusters": [
    {
      "theme": "short theme name",
      "cardIds": ["id1", "id2"]
    }
  ]
}

Only group cards that are genuinely similar. Cards with unique topics should be in their own single-card cluster.`,
      },
    ],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

    if (parsed?.clusters) {
      for (const cluster of parsed.clusters) {
        const clusterId = crypto.randomUUID();
        for (const cardId of cluster.cardIds) {
          await supabase
            .from("cards")
            .update({ cluster_id: clusterId })
            .eq("id", cardId);
        }
      }
    }

    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ raw: responseText });
  }
}
