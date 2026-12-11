import { describe, expect, it } from "vitest";
import { classifyActivity, makeVideoKey, parseTimestamp, toActivity } from "../src/lib/normalize";
describe("TikTok export normalization", () => {
  it("recognizes common activity section names", () => {
    expect(classifyActivity("Video Browsing History")).toBe("view");
    expect(classifyActivity("Like List")).toBe("like");
    expect(classifyActivity("Favorite Videos")).toBe("favorite");
    expect(classifyActivity("Comments")).toBe("comment");
  });
  it("normalizes timestamps and extracts video IDs", () => {
    expect(parseTimestamp("1700000000")).toBe(new Date(1700000000 * 1000).toISOString());
    expect(parseTimestamp("2026-01-02 12:00:00")).toBe("2026-01-02T12:00:00.000Z");
    expect(makeVideoKey("https://www.tiktok.com/@name/video/123456")).toBe("123456");
  });
  it("creates an event from an exported record", () => {
    const event = toActivity({ Date: "2026-01-02 12:00:00", Link: "https://www.tiktok.com/@a/video/123" }, "view", "history.json", 0);
    expect(event?.type).toBe("view");
    expect(event?.videoKey).toBe("123");
    expect(event?.timestamp).not.toBeNull();
  });
});