export const AVATAR_SETS: string[][] = [
  ["🤖", "🐱", "🦊", "🐸", "🦄", "🐼", "🦁", "🐙", "🦋", "🎃", "🐲", "🦉"],
  ["🐶", "🐯", "🦈", "🐧", "🦩", "🐨", "🦝", "🐳", "🦜", "👻", "🦖", "🐝"],
  ["🐰", "🐻", "🦀", "🐢", "🦚", "🐮", "🦥", "🐬", "🦎", "🎭", "🦕", "🐞"],
];

export function getAvatarSet(seed: string): string[] {
  // Use the board slug as seed to get a consistent set per board
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  const index = Math.abs(hash) % AVATAR_SETS.length;
  return AVATAR_SETS[index];
}

export function getRandomAvatarSet(): string[] {
  // Flatten all sets and pick 12 random
  const all = AVATAR_SETS.flat();
  const shuffled = [...all].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 12);
}
