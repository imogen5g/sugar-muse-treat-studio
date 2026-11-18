export const CAKE_LOOP_SECONDS = 5;

export function cakeVideoSegment(duration: number) {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  return { start: Math.max(0, duration - CAKE_LOOP_SECONDS), end: duration };
}