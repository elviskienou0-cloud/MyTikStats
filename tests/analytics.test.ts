import { describe, expect, it } from "vitest";
import { calculateAnalytics } from "../src/lib/analytics";
import type { Activity } from "../src/types";
const event = (id: string, type: Activity["type"], timestamp: string, videoKey: string): Activity => ({
  id, type, timestamp, videoUrl: "https://www.tiktok.com/@demo/video/" + videoKey, videoKey, sourceFile: "test.json", confidence: "recorded"
});
describe("calculateAnalytics", () => {
  it("counts views, unique videos, active days and monthly activity", () => {
    const result = calculateAnalytics([
      event("1", "view", "2026-01-01T10:00:00.000Z", "100"),
      event("2", "view", "2026-01-01T11:00:00.000Z", "100"),
      event("3", "view", "2026-01-02T11:00:00.000Z", "200"),
      event("4", "like", "2026-01-02T11:10:00.000Z", "200")
    ]);
    expect(result.totalViews).toBe(3);
    expect(result.uniqueVideosViewed).toBe(2);
    expect(result.activeDays).toBe(2);
    expect(result.monthly[0].views).toBe(3);
    expect(result.totalWatchSeconds).toBeNull();
  });
  it("compares liked and favorited videos by video key", () => {
    const result = calculateAnalytics([
      event("1", "like", "2026-02-01T10:00:00.000Z", "a"),
      event("2", "like", "2026-02-01T10:01:00.000Z", "b"),
      event("3", "favorite", "2026-02-01T10:02:00.000Z", "a")
    ]);
    expect(result.likesNotFavorited).toBe(1);
  });
  it("ranks creators and estimates categories from available descriptions", () => {
    const first = { ...event("1", "view", "2026-03-01T10:00:00.000Z", "1"), text: "Nouveau clip de musique rap" };
    const second = { ...event("2", "view", "2026-03-01T11:00:00.000Z", "2"), videoUrl: "https://www.tiktok.com/@other/video/2", text: "Football highlights" };
    const result = calculateAnalytics([first, second]);
    expect(result.topCreators.map((creator) => creator.name)).toEqual(["@demo", "@other"]);
    expect(result.categories.map((category) => category.name)).toEqual(["Musique", "Sport & football"]);
    expect(result.categories[0].confidence).toBe("estimated");
  });
  it("ranks creators when TikTok provides the creator name outside the URL", () => {
    const first = { ...event("1", "view", "2026-03-01T10:00:00.000Z", "1"), videoUrl: "https://vm.tiktok.com/short/", creatorName: "@host_one" };
    const second = { ...event("2", "view", "2026-03-01T11:00:00.000Z", "2"), videoUrl: null, creatorName: "host_two" };
    expect(calculateAnalytics([first, second]).topCreators.map((item) => item.name)).toEqual(["@host_one", "@host_two"]);
  });
  it("ranks LIVE creators from exported host metadata", () => {
    const live = { ...event("1", "live", "2026-03-01T10:00:00.000Z", "live-1"), creatorName: "@live_host" };
    const result = calculateAnalytics([live]);
    expect(result.liveSessions).toBe(1);
    expect(result.liveCreators[0].name).toBe("@live_host");
  });
  it("keeps LIVE rankings unavailable when no LIVE events exist", () => {
    const result = calculateAnalytics([event("1", "view", "2026-03-01T10:00:00.000Z", "1")]);
    expect(result.liveSessions).toBeNull();
    expect(result.liveCreators).toEqual([]);
  });
  it("does not invent watch time from timestamps", () => {
    const result = calculateAnalytics([event("1", "view", "2026-02-01T10:00:00.000Z", "a")]);
    expect(result.totalWatchSeconds).toBeNull();
    expect(result.watchTimeStatus).toBe("unavailable");
  });
});