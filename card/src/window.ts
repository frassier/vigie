// Windowing with known row heights (SPEC §6.1 "small custom virtualizer").
// Collapsed rows have fixed CSS heights, so offsets are exact: no estimation, no ResizeObserver
// per row. Only the one expanded row is measured. Profile notes in docs/perf/PERF.md (P2).

export const H_DAY = 72; // .dayhead: 26 + 28 + 18
export const H_EVENT = 162; // .ev: head 48 + thumbs 14 + 82 + padding 18
export const H_EVENT_BARE = 66; // .ev without thumbnails: head 48 + padding 18
export const H_DESC = 46; // .desc on a closed row: 6 + two lines of 20
export const OVERSCAN = 400; // px rendered above and below the viewport

/** offsets[i] = top of row i; offsets[n] = total height. */
export function buildOffsets(heights: ArrayLike<number>): Float64Array {
  const out = new Float64Array(heights.length + 1);
  for (let i = 0; i < heights.length; i++) out[i + 1] = out[i] + heights[i];
  return out;
}

/** Index of the row containing y (clamped to [0, n-1]); O(log n). */
export function indexAt(offsets: Float64Array, y: number): number {
  const n = offsets.length - 1;
  if (n <= 0) return 0;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (offsets[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** Rows to render for a viewport [top, top + height], with overscan. */
export function visibleRange(offsets: Float64Array, top: number, height: number, overscan = OVERSCAN) {
  const n = offsets.length - 1;
  if (n <= 0) return { first: 0, last: -1 };
  return {
    first: indexAt(offsets, Math.max(0, top - overscan)),
    last: indexAt(offsets, top + height + overscan),
  };
}
