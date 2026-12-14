import { describe, expect, it } from "vitest";
import { Diag, strip } from "../src/diag";

describe("debug report scrubbing", () => {
  it("removes links, signatures, paths and recording names", () => {
    const s = strip("GET http://ha:8123/api/vigie/clip/12?authSig=abc.def failed for /media/reolink/sorted/Garage_00_20261213100000_cour_person.mp4 and Reolink Video Doorbell_00_20261213120000_sonnette.mp4");
    expect(s).not.toMatch(/http|authSig|\/media|Garage|Doorbell_00|\.mp4/);
  });
  it("keeps ordinary text", () => {
    expect(strip("vigie/events 12ms 3400B ok")).toBe("vigie/events 12ms 3400B ok");
  });
  it("the whole report is scrubbed", () => {
    const d = new Diag();
    d.mark("first_events");
    d.call({ type: "vigie/sign", ms: 5, bytes: 120, ok: true });
    d.error("player", new Error("load failed: /api/vigie/clip/3?authSig=x"));
    d.videoEvent("abcd", "error", "code 4 http://ha:8123/api/vigie/clip/3");
    const r = d.report({ backend: "0.1.0", status: { last_error: "Garage_00_20261213100000_cour_person.mp4" } });
    expect(r).toContain("first_events");
    expect(r).toContain("vigie/sign 5ms");
    expect(r).not.toMatch(/http|authSig|\/api\/|Garage_00/);
  });
});
