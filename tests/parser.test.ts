import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { analyzeTikTokFile, getZipExpandedSize } from "../src/lib/importer";
import { classifyActivity, makeVideoKey, parseTimestamp, toActivity } from "../src/lib/normalize";
describe("TikTok export normalization", () => {
  it("recognizes common activity section names", () => {
    expect(classifyActivity("Video Browsing History")).toBe("view");
    expect(classifyActivity("Like List")).toBe("like");
    expect(classifyActivity("Favorite Videos")).toBe("favorite");
    expect(classifyActivity("Comments")).toBe("comment");
    expect(classifyActivity("Live History")).toBe("live");
    expect(classifyActivity("LIVE Watch History")).toBe("live");
    expect(classifyActivity("TikTok LIVE History.json")).toBe("live");
  });
  it("normalizes timestamps and extracts video IDs", () => {
    expect(parseTimestamp("1700000000")).toBe(new Date(1700000000 * 1000).toISOString());
    expect(parseTimestamp("2026-01-02 12:00:00")).toBe("2026-01-02T12:00:00.000Z");
    expect(makeVideoKey("https://www.tiktok.com/@name/video/123456")).toBe("123456");
  });
  it("extracts creator names and video descriptions from alternate TikTok fields", () => {
    const event = toActivity({ Date: "2026-01-02 12:00:00", Author: "creator_one", Description: "Football highlights", Link: "https://vm.tiktok.com/short/" }, "view", "history.json", 0);
    expect(event?.creatorName).toBe("@creator_one");
    expect(event?.text).toBe("Football highlights");
  });
  it("checks ZIP expanded size before decompression", () => {
    const archive = zipSync({ "watch-history.json": strToU8(JSON.stringify({ "Video Browsing History": [] })) });
    expect(getZipExpandedSize(archive)).toBeGreaterThan(0);
    expect(() => getZipExpandedSize(new Uint8Array([1, 2, 3]))).toThrow();
  });
  it("creates an event from an exported record", () => {
    const event = toActivity({ Date: "2026-01-02 12:00:00", Link: "https://www.tiktok.com/@a/video/123" }, "view", "history.json", 0);
    expect(event?.type).toBe("view");
    expect(event?.videoKey).toBe("123");
    expect(event?.timestamp).not.toBeNull();
  });
  it("imports a large activity list without spreading it into function arguments", async () => {
    const records = Array.from({ length: 130_000 }, (_, index) => ({
      Date: "2026-01-02 12:00:00",
      Link: "https://www.tiktok.com/@user/video/" + (100_000_000 + index)
    }));
    const archive = zipSync({
      "Video Browsing History.json": strToU8(JSON.stringify({ "Video Browsing History": records }))
    });
    const file = new File([archive], "tiktok-export.zip", { type: "application/zip" });
    const result = await analyzeTikTokFile(file);
    expect(result.events).toHaveLength(130_000);
    expect(result.filesRead).toBe(1);
  });
});
