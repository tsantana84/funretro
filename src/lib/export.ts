import type { Board, ColumnWithCards, ActionItem } from "@/lib/types/database";

export function exportAsMarkdown(
  board: Board,
  columns: ColumnWithCards[],
  actionItems: ActionItem[]
): string {
  let md = `# ${board.title}\n\n`;
  md += `*Retrospective — ${new Date(board.created_at).toLocaleDateString()}*\n\n`;

  for (const col of columns) {
    md += `## ${col.icon} ${col.title}\n\n`;
    const sorted = [...col.cards].sort((a, b) => b.votes - a.votes);
    for (const card of sorted) {
      md += `- ${card.text}`;
      if (card.votes > 0) md += ` (${card.votes} votes)`;
      md += `\n`;
    }
    md += `\n`;
  }

  if (actionItems.length > 0) {
    md += `## Action Items\n\n`;
    for (const item of actionItems) {
      const check = item.status === "done" ? "x" : " ";
      md += `- [${check}] ${item.text}`;
      if (item.assignee) md += ` — @${item.assignee}`;
      if (item.due_date) md += ` (due: ${item.due_date})`;
      md += `\n`;
    }
  }

  return md;
}

export function exportAsJson(
  board: Board,
  columns: ColumnWithCards[],
  actionItems: ActionItem[]
): string {
  return JSON.stringify(
    {
      title: board.title,
      date: board.created_at,
      status: board.status,
      columns: columns.map((col) => ({
        title: col.title,
        icon: col.icon,
        cards: col.cards.map((c) => ({
          text: c.text,
          author: c.author_name,
          votes: c.votes,
        })),
      })),
      actionItems: actionItems.map((a) => ({
        text: a.text,
        assignee: a.assignee,
        dueDate: a.due_date,
        status: a.status,
      })),
    },
    null,
    2
  );
}

export function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
