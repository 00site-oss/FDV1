/** Level shown next to names in chat, from lifetime earned points. 0 pts = 1, 500 = 4, 5,000 = 11, 50,000 = 32. */
export function levelFor(earned: number): number {
  return Math.floor(Math.sqrt(Math.max(0, earned) / 50)) + 1;
}
