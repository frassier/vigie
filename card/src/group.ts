// One moment seen by several cameras is one row (user, 2026-12-15): the server keeps one event
// per camera clip; the card folds events that start together into a "moment".
import { TYPE_KEYS, type Thumb, type TypeKey, type VgEvent } from "./types";

/** Seconds after a moment starts during which other events join it (or the first clip's length,
 *  if longer). */
export const GROUP_GAP = 30;

/** The events behind a row (one, or the members of a moment, oldest first). */
export function membersOf(ev: VgEvent): VgEvent[] {
  return ev.members ?? [ev];
}

/** The member whose clip plays: the picked one, else the first with a clip. */
export function clipMember(ev: VgEvent, picked?: string): VgEvent {
  const m = membersOf(ev);
  return m.find((x) => x.key === picked && x.has_clip) ?? m.find((x) => x.has_clip) ?? m[0];
}

/** The clip a thumbnail plays: its own event's, else its camera's in the same moment, else the
 *  moment's. None: the whole row has no video, there's only the picture. */
export function clipForThumb(ev: VgEvent, th: Thumb): VgEvent | undefined {
  const m = membersOf(ev);
  const own = m.find((x) => x.thumbs.some((y) => y.id === th.id && y.kind === th.kind));
  if (own?.has_clip) return own;
  return m.find((x) => x.has_clip && x.camera === own?.camera) ?? m.find((x) => x.has_clip);
}

/**
 * Newest-first events -> newest-first rows. Walking from the oldest, an event starts a moment and
 * later events of the same day join while they start inside its window. The window is anchored on
 * the first event (no chaining), so a busy day never melts into one row. The row keeps the first
 * event's key, so it's stable while newer events join it.
 */
export function groupEvents(raw: VgEvent[], gap = GROUP_GAP): VgEvent[] {
  const out: VgEvent[] = [];
  let cur: VgEvent[] = [];
  let end = 0;
  for (let i = raw.length - 1; i >= 0; i--) {
    const e = raw[i];
    if (cur.length && e.day === cur[0].day && e.ts <= end) {
      cur.push(e);
      continue;
    }
    if (cur.length) out.push(merge(cur));
    cur = [e];
    end = e.ts + Math.max(gap, Math.round(e.duration ?? 0));
  }
  if (cur.length) out.push(merge(cur));
  return out.reverse();
}

function merge(m: VgEvent[]): VgEvent {
  if (m.length === 1) return m[0];
  const a = m[0];
  const seen = new Set<TypeKey>();
  for (const e of m) for (const t of e.types) seen.add(t);
  // "Mouvement" adds nothing next to a real detection from another camera
  if (seen.size > 1) seen.delete("motion");
  const clip = m.find((e) => e.has_clip);
  return {
    ...a,
    types: TYPE_KEYS.filter((k) => seen.has(k)),
    locations: [...new Set(m.map((e) => e.location))],
    members: m,
    has_clip: !!clip,
    duration: clip?.duration ?? null,
    codec: clip?.codec ?? null,
    square: clip?.square ?? a.square,
    thumbs: m.flatMap((e) => e.thumbs),
    thumbs_exp: Math.min(...m.map((e) => e.thumbs_exp)),
    flags: [...new Set(m.flatMap((e) => e.flags))],
    description: m.find((e) => e.description)?.description,
  };
}
