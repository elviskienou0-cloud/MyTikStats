import type { Activity, AnalyticsSummary, MonthPoint, DayPoint } from "../types";
const weekdayNames = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const monthNames = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export function calculateAnalytics(events: Activity[]): AnalyticsSummary {
  const dated = events.filter((event) => event.timestamp && !Number.isNaN(Date.parse(event.timestamp)));
  const views = dated.filter((event) => event.type === "view");
  const likes = events.filter((event) => event.type === "like");
  const favorites = events.filter((event) => event.type === "favorite");
  const comments = events.filter((event) => event.type === "comment");
  const shares = events.filter((event) => event.type === "share");
  const reposts = events.filter((event) => event.type === "repost");
  const reports = events.filter((event) => event.type === "report");
  const favoriteKeys = new Set(favorites.map((event) => event.videoKey).filter((key): key is string => Boolean(key)));
  const likedKeys = new Set(likes.map((event) => event.videoKey).filter((key): key is string => Boolean(key)));
  const dailyMap = new Map<string, number>();
  const monthlyMap = new Map<string, MonthPoint>();
  const weekdayCounts = Array(7).fill(0) as number[];
  const hourlyCounts = Array(24).fill(0) as number[];
  for (const event of dated) {
    const date = new Date(event.timestamp as string);
    const dayKey = date.toISOString().slice(0, 10);
    const monthKey = dayKey.slice(0, 7);
    const point = monthlyMap.get(monthKey) ?? { month: monthNames[date.getUTCMonth()] + " " + date.getUTCFullYear(), views: 0, likes: 0, comments: 0 };
    if (event.type === "view") { dailyMap.set(dayKey, (dailyMap.get(dayKey) ?? 0) + 1); point.views++; weekdayCounts[date.getUTCDay()]++; hourlyCounts[date.getUTCHours()]++; }
    if (event.type === "like") point.likes++;
    if (event.type === "comment") point.comments++;
    monthlyMap.set(monthKey, point);
  }
  const daily: DayPoint[] = [...dailyMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, views]) => ({ date, views }));
  const monthly = [...monthlyMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value);
  const monthIndex = monthly.reduce((best, point, index, array) => point.views > (array[best]?.views ?? -1) ? index : best, -1);
  const weekdayIndex = weekdayCounts.reduce((best, count, index) => count > (weekdayCounts[best] ?? -1) ? index : best, -1);
  const bestDay = daily.reduce((best, point) => point.views > (best?.views ?? -1) ? point : best, undefined as DayPoint | undefined);
  const activeDays = daily.length;
  const totalViews = views.length;
  const timestamps = dated.map((event) => event.timestamp as string).sort();
  return {
    totalViews, uniqueVideosViewed: new Set(views.map((event) => event.videoKey).filter(Boolean)).size,
    totalLikes: likes.length, totalFavorites: favorites.length,
    likesNotFavorited: likedKeys.size ? [...likedKeys].filter((key) => !favoriteKeys.has(key)).length : 0,
    totalComments: comments.length, totalShares: shares.length || null, totalReposts: reposts.length || null, totalReports: reports.length || null,
    activeDays, averageViewsPerActiveDay: activeDays ? Math.round((totalViews / activeDays) * 10) / 10 : 0,
    mostActiveMonth: monthIndex >= 0 && monthly[monthIndex].views > 0 ? monthly[monthIndex].month : null,
    mostActiveWeekday: weekdayIndex >= 0 && weekdayCounts[weekdayIndex] > 0 ? weekdayNames[weekdayIndex] : null,
    bestDay: bestDay && bestDay.views > 0 ? bestDay.date : null,
    totalWatchSeconds: null, watchTimeStatus: "unavailable", monthly, daily, weekdayCounts, hourlyCounts,
    firstActivity: timestamps[0] ?? null, lastActivity: timestamps[timestamps.length - 1] ?? null, totalEvents: events.length,
    warnings: [
      "Actual watch duration is not present in standard TikTok watch-history records; total watch time is not calculated.",
      "Liked-but-not-favorited counts compare distinct video keys only. Records without identifiable video links are excluded.",
      "A dash for shares, reposts or reports means no matching event was detected in this export; it does not prove the account has never performed that action."
    ]
  };
}
export function filterSinceJanuary(events: Activity[], year = new Date().getFullYear()): Activity[] {
  return events.filter((event) => event.timestamp && new Date(event.timestamp).getUTCFullYear() === year);
}