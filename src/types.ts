export type ActivityType = "view" | "like" | "favorite" | "comment" | "share" | "repost" | "report";
export type Confidence = "recorded" | "derived" | "unknown";
export interface Activity {
  id: string; type: ActivityType; timestamp: string | null; videoUrl: string | null; videoKey: string | null;
  text?: string; sourceFile: string; confidence: Confidence;
}
export interface ImportResult { events: Activity[]; filesRead: number; warnings: string[]; sourceName: string; }
export interface MonthPoint { month: string; views: number; likes: number; comments: number; }
export interface DayPoint { date: string; views: number; }
export interface AnalyticsSummary {
  totalViews: number | null; uniqueVideosViewed: number | null; totalLikes: number | null; totalFavorites: number | null;
  likesNotFavorited: number | null; totalComments: number | null; totalShares: number | null; totalReposts: number | null;
  totalReports: number | null; activeDays: number | null; averageViewsPerActiveDay: number | null;
  mostActiveMonth: string | null; mostActiveWeekday: string | null; bestDay: string | null;
  totalWatchSeconds: number | null; watchTimeStatus: "unavailable" | "estimated" | "recorded";
  monthly: MonthPoint[]; daily: DayPoint[]; weekdayCounts: number[]; hourlyCounts: number[];
  firstActivity: string | null; lastActivity: string | null; totalEvents: number; warnings: string[];
}
export interface PersistedAnalysis { events: Activity[]; analyzedAt: string; sourceName: string; }
