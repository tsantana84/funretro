const PASTEL_COLORS = [
  '#fef08a', // yellow
  '#fbcfe8', // pink
  '#bbf7d0', // green
  '#bfdbfe', // blue
  '#fed7aa', // orange
  '#e9d5ff', // lavender
  '#a7f3d0', // mint
  '#fecaca', // peach
];

function hashString(str: string): number {
  let hash = 0;
  for (const char of str) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash;
}

export function getUserColor(sessionId: string): string {
  return PASTEL_COLORS[hashString(sessionId) % PASTEL_COLORS.length];
}

export function getCardRotation(cardId: string): number {
  return (hashString(cardId) % 5) - 2; // -2 to +2 degrees
}
