"use server";

import { createClient } from "@/lib/supabase/server";
import { nanoid } from "nanoid";
import { redirect } from "next/navigation";
import { DEFAULT_BOARD_SETTINGS } from "@/lib/types/database";

export async function createBoard(formData: FormData) {
  const supabase = await createClient();
  const title = formData.get("title") as string;
  const columnsJson = formData.get("columns") as string;

  if (!title?.trim()) {
    throw new Error("Board title is required");
  }

  const columns = JSON.parse(columnsJson) as {
    title: string;
    color: string;
    icon: string;
  }[];

  if (columns.length === 0) {
    throw new Error("At least one column is required");
  }

  const slug = nanoid(10);
  const facilitatorToken = nanoid(21);

  const { data: board, error: boardError } = await supabase
    .from("boards")
    .insert({
      slug,
      title: title.trim(),
      facilitator_token: facilitatorToken,
      settings: DEFAULT_BOARD_SETTINGS,
      status: "collecting",
    })
    .select()
    .single();

  if (boardError) throw new Error(boardError.message);

  const columnInserts = columns.map((col, index) => ({
    board_id: board.id,
    title: col.title,
    color: col.color,
    icon: col.icon,
    sort_order: index,
  }));

  const { error: colError } = await supabase
    .from("columns")
    .insert(columnInserts);

  if (colError) throw new Error(colError.message);

  redirect(`/board/${slug}?facilitator=${facilitatorToken}`);
}
