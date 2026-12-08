export const CAKE_LOOP_SECONDS = 5;

export const SELECTIVE_CAKE_LOOPS = ["Mango & Vanilla Cream", "Coconut & Lime", "Orange", "Banana", "Mango", "Passion Fruit & Coconut", "Lemon Drizzle", "Chocolate Fudge"] as const;

export function cakeVideoSegment(duration: number, name?: string) {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  const seconds = SELECTIVE_CAKE_LOOPS.some(cake => cake === name) ? 4.5 : CAKE_LOOP_SECONDS;
  return { start: Math.max(0, duration - seconds), end: duration };
}