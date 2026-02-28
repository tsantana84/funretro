# Card Grouping — Design Doc

**Date:** 2026-02-27

---

## Goal

Allow cards to be grouped by theme in the discussing phase — both manually (drag one card onto another) and via AI (facilitator triggers `/api/ai/cluster`). Groups render as labeled blocks within each column. Only a full reset is available to ungroup.

---

## When Available

Discussing phase only (`board.status === "discussing"`).

---

## Visual Rendering

Cards with the same `cluster_id` are rendered as a `CardGroup` component inside their column. Ungrouped cards (`cluster_id === null`) render as normal.

### CardGroup layout
```
┌─────────────────────────────────┐
│ 🔗 Group 1                       │  ← group header strip (subtle bg, left accent)
├─────────────────────────────────┤
│  [sticky note card]              │
│  [sticky note card]              │
│  [sticky note card]              │
└─────────────────────────────────┘
```

- Header: small label "Group N" (N = sequential number within column), subtle muted background, left colored border matching column color
- Cards inside group: same sticky note style, slight left indent, a thin left border to visually connect them
- Groups sorted to the top of the column (or in sort_order), ungrouped cards below

---

## Manual Grouping — Drag onto Card

### Detection
Use a separate `useDroppable` zone per card (id: `merge:${card.id}`) overlaid on the center of the card. This is distinct from the `SortableContext` items used for reorder.

When `over.id` starts with `"merge:"` in `handleDragEnd`, it's a group merge intent. When `over.id` is a plain card ID, it's a reorder.

### Merge logic
- If neither card is in a group → create new `cluster_id = crypto.randomUUID()`, assign to both
- If target card is in a group, source is not → add source to target's group (`cluster_id`)
- If source card is in a group, target is not → add target to source's group
- If both are in different groups → merge: assign all cards in source group to target's `cluster_id`
- If both are in the same group → no-op

### Mutation
New `groupCards(sourceCardId: string, targetCardId: string)` in `board-provider`.

---

## AI Grouping

- Button "✨ Group" in board header (facilitator only, discussing phase only)
- Calls `POST /api/ai/cluster` with `{ boardId }`
- Shows loading state on button while pending
- On success: calls `refreshBoard()` to pick up new `cluster_id` values
- Existing groups are overwritten (AI assigns fresh cluster IDs to all cards)

---

## Reset Groups

- Button "Reset groups" in board header (facilitator only, discussing phase only)
- New `resetGroups()` mutation in `board-provider`
- Batch update: `UPDATE cards SET cluster_id = null WHERE board_id = ?`
- Optimistic: immediately sets all `cluster_id` to null in local state

---

## Data Model

No schema changes. `cluster_id uuid` already exists on the `cards` table.

---

## Files to Change

| File | Change |
|------|--------|
| `src/components/board-provider.tsx` | Add `groupCards()`, `resetGroups()` mutations |
| `src/components/board-columns.tsx` | Group cards by `cluster_id`, render `CardGroup` + merge droppable zones |
| `src/components/retro-card.tsx` | Add merge droppable zone overlay |
| `src/components/board-header.tsx` | Add "✨ Group" + "Reset groups" buttons (facilitator, discussing) |
| Create `src/components/card-group.tsx` | New component: group header + grouped cards |

---

## Out of Scope

- Per-group custom theme labels (AI writes cluster_id only, no theme name stored)
- Individual card ungrouping
- Cross-column groups
- Group reordering
