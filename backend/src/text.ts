const TOKEN_REGEX = /[^\p{L}\p{N}\s]/gu;

export function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(TOKEN_REGEX, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

export function countTerms(tokens: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return counts;
}
