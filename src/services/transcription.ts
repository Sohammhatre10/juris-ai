export function wordIsFlagged(word: string, flags: string[]): boolean {
  const bare = word.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
  return flags.some((flag) => flag.toLowerCase() === bare);
}
