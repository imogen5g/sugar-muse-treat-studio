import { describe, expect, it } from "vitest";
import { cakeVideoSegment } from "@/lib/cake-video-segment";

describe("Finished cake video loops", () => {
  it("plays only the final five seconds", () => {
    expect(cakeVideoSegment(32)).toEqual({ start: 27, end: 32 });
    expect(cakeVideoSegment(8)).toEqual({ start: 3, end: 8 });
  });
  it("keeps shorter clips inside their available duration", () => {
    expect(cakeVideoSegment(4)).toEqual({ start: 0, end: 4 });
  });
  it("waits for usable video metadata", () => {
    expect(cakeVideoSegment(NaN)).toBeNull();
    expect(cakeVideoSegment(Infinity)).toBeNull();
    expect(cakeVideoSegment(0)).toBeNull();
  });
});