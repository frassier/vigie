import { describe, expect, it } from "vitest";
import "../src/vigie-card";

const make = () => document.createElement("vigie-card") as HTMLElement & {
  setConfig(c: unknown): void; getCardSize(): number; getGridOptions(): Record<string, unknown>;
};

describe("Lovelace API", () => {
  it("registers itself in the card picker", () => {
    const cards = (window as unknown as { customCards: { type: string }[] }).customCards;
    expect(cards.some((c) => c.type === "vigie-card")).toBe(true);
  });
  it("validates the config", () => {
    const c = make();
    expect(() => c.setConfig({ type: "custom:vigie-card" })).not.toThrow();
    expect(() => c.setConfig({ type: "custom:vigie-card", types: ["dragon"] })).toThrow(/Unknown type/);
    expect(() => c.setConfig({ type: "custom:vigie-card", theme: "pink" })).toThrow(/theme/);
    expect(() => c.setConfig({ type: "custom:vigie-card", page_size: 5 })).toThrow(/page_size/);
  });
  it("copies the report without the Clipboard API (plain-http dashboards)", async () => {
    const c = make() as any;
    c.setConfig({ type: "custom:vigie-card" });
    document.body.appendChild(c);
    await c.updateComplete;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    let copied = "";
    (document as any).execCommand = (cmd: string) => {
      if (cmd === "copy") copied = (c.renderRoot.querySelector("textarea") as HTMLTextAreaElement).value;
      return true;
    };
    await c.copyReport();
    expect(copied).toContain("Vigie debug report");
    expect(c.renderRoot.querySelector("textarea")).toBeNull(); // cleaned up
    c.remove();
  });
  it("asks for the full width", () => {
    const c = make();
    expect(c.getGridOptions().columns).toBe("full");
    expect(c.getCardSize()).toBeGreaterThan(5);
  });
});
