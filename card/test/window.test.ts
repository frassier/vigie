import { describe, expect, it } from "vitest";
import { buildOffsets, indexAt, visibleRange } from "../src/window";

describe("windowing", () => {
  const offs = buildOffsets([72, 162, 162, 66, 72, 162]); // tops: 0 72 234 396 462 534, total 696
  it("prefix sums", () => {
    expect([...offs]).toEqual([0, 72, 234, 396, 462, 534, 696]);
  });
  it("finds the row under y", () => {
    expect(indexAt(offs, 0)).toBe(0);
    expect(indexAt(offs, 71.9)).toBe(0);
    expect(indexAt(offs, 72)).toBe(1);
    expect(indexAt(offs, 500)).toBe(4);
    expect(indexAt(offs, 10_000)).toBe(5);
    expect(indexAt(offs, -5)).toBe(0);
  });
  it("visible range includes overscan and clamps", () => {
    expect(visibleRange(offs, 240, 100, 0)).toEqual({ first: 2, last: 2 }); // 240..340 is inside row 2
    expect(visibleRange(offs, 240, 200, 0)).toEqual({ first: 2, last: 3 });
    expect(visibleRange(offs, 240, 100, 1000)).toEqual({ first: 0, last: 5 });
    expect(visibleRange(buildOffsets([]), 0, 500)).toEqual({ first: 0, last: -1 });
  });
  it("is fast on 60,000 rows", () => {
    const big = buildOffsets(Array.from({ length: 60_000 }, (_, i) => (i % 30 ? 162 : 72)));
    const t = performance.now();
    for (let i = 0; i < 10_000; i++) indexAt(big, Math.random() * big[60_000]);
    expect(performance.now() - t).toBeLessThan(50);
  });
});
