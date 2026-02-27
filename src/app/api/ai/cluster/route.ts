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

  const { data: cards } = await supabase
    .from("cards")
    .select("id, text, column_id")
    .eq("board_id", boardId);

  if (!cards || cards.length === 0) {
    return NextResponse.json({ clusters: [] });
  }

  const cardList = cards.map((c) => `ID:${c.id} — "${c.text}"`).join("\n");

  const completion = await getOpenAI().chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: "You group retrospective cards by similar themes and return structured JSON.",
      },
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

  const responseText = completion.choices[0].message.content ?? "";

  try {
    const parsed = JSON.parse(responseText);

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
