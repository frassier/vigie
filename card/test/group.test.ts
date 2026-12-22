import { describe, expect, it } from "vitest";
import { clipForThumb, clipMember, groupEvents, membersOf } from "../src/group";
import type { TypeKey, VgEvent } from "../src/types";

let n = 0;
const ev = (ts: number, location: string, types: TypeKey[], o: Partial<VgEvent> = {}): VgEvent => ({
  key: `k${++n}`, ts, day: "2026-12-15", time: "", camera: location, location, types,
  has_clip: true, duration: 20, square: false, codec: "h264",
  thumbs: [{ id: n, kind: "poster", src: `/p${n}` }], thumbs_exp: 1000 + ts, flags: [], ...o,
});
const newestFirst = (xs: VgEvent[]) => [...xs].sort((a, b) => b.ts - a.ts);

describe("moments across cameras (user, 2026-12-15)", () => {
  it("folds events that start together, whatever the camera", () => {
    const garage = ev(1000, "garage", ["person"]);
    const door = ev(1012, "entree", ["motion"], { has_clip: false, duration: null });
    const later = ev(1200, "garage", ["car"]);
    const rows = groupEvents(newestFirst([garage, door, later]));
    expect(rows.map((r) => membersOf(r).length)).toEqual([1, 2]);
    const m = rows[1];
    expect(m.key).toBe(garage.key); // the first event's key: stable while others join
    expect(m.locations).toEqual(["garage", "entree"]);
    expect(m.types).toEqual(["person"]); // "Mouvement" adds nothing next to a person
    expect(m.thumbs.map((t) => t.src)).toEqual([garage.thumbs[0].src, door.thumbs[0].src]);
    expect(rows[0]).toBe(later); // alone: the server's event, untouched
  });

  it("anchors on the first event: a busy hour doesn't melt into one row", () => {
    const xs = [0, 25, 50, 75, 100].map((s) => ev(2000 + s, s % 50 ? "a" : "b", ["motion"], { duration: 10 }));
    const rows = groupEvents(newestFirst(xs));
    // 0+25 | 50+75 | 100: each moment's window is 30 s from its own first event
    expect(rows.map((r) => membersOf(r).length)).toEqual([1, 2, 2]);
  });

  it("a long first clip keeps its window; other days never join", () => {
    const long = ev(3000, "a", ["person"], { duration: 120 });
    const inside = ev(3100, "b", ["cat"]);
    const otherDay = ev(3110, "c", ["cat"], { day: "2026-12-16" });
    const rows = groupEvents(newestFirst([long, inside, otherDay]));
    expect(rows.length).toBe(2);
    expect(rows[1].types).toEqual(["person", "cat"]);
  });

  it("plays the picked camera's clip, else the first clip", () => {
    const a = ev(4000, "a", ["person"], { has_clip: false, duration: null });
    const b = ev(4005, "b", ["person"]);
    const c = ev(4010, "c", ["person"]);
    const [row] = groupEvents(newestFirst([a, b, c]));
    expect(row.has_clip).toBe(true);
    expect(clipMember(row).key).toBe(b.key);
    expect(clipMember(row, c.key).key).toBe(c.key);
    expect(clipMember(row, a.key).key).toBe(b.key); // no clip there: fall back
  });

  it("a thumbnail plays its own video, else its camera's, else the moment's", () => {
    const a = ev(5000, "a", ["person"]);
    const b = ev(5005, "b", ["person"]);
    const aStill = ev(5010, "a", ["person"], { has_clip: false, duration: null });
    const c = ev(5015, "c", ["person"], { has_clip: false, duration: null });
    const [row] = groupEvents(newestFirst([a, b, aStill, c]));
    const clips = row.thumbs.map((th) => clipForThumb(row, th)?.key);
    expect(clips).toEqual([a.key, b.key, a.key, a.key]); // c has only a picture: the moment's first clip
    expect(clipForThumb(b, b.thumbs[0])).toBe(b); // a row of one event
    expect(clipForThumb(c, c.thumbs[0])).toBeUndefined(); // no video at all
  });
});
