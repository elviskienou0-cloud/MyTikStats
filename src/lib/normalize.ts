import type { Activity, ActivityType } from "../types";
const normalizeKey = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const firstString = (record: Record<string, unknown>, keys: string[]) => {
  const entries = Object.entries(record);
  for (const wanted of keys) {
    const found = entries.find(([key, value]) => normalizeKey(key) === normalizeKey(wanted) && value != null && value !== "");
    if (found) return String(found[1]);
  }
  return null;
};
export function parseTimestamp(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d{10,13}$/.test(trimmed)) {
    const numeric = Number(trimmed);
    const date = new Date(trimmed.length === 10 ? numeric * 1000 : numeric);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  // TikTok exports often omit a timezone. Preserve their displayed calendar date deterministically.
  const timezoneFree = /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?$/.test(trimmed);
  const normalized = timezoneFree ? trimmed.replace(" ", "T") + "Z" : trimmed;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
export function classifyActivity(context: string): ActivityType | null {
  const key = normalizeKey(context);
  if (/^(?:live|liveactivity|livewatch|livehistory|watchedlive|watchedlives)$/.test(key) || /live(?:stream|watch|view|playback)?history|watchedlive|liveviewinghistory|livewatchhistory|livestreamhistory/.test(key) || /live(?:stream|watch|view|playback).*(?:record|activity)|(?:record|activity).*(?:live|livestream)/.test(key)) return "live";
  if (/watchhistory|videobrowsinghistory|viewhistory|watchedvideos|browsinghistory/.test(key)) return "view";
  if (/likelist|likedvideos|likes|likehistory/.test(key)) return "like";
  if (/favorite|favourites|savedvideos|collection/.test(key)) return "favorite";
  if (/comment/.test(key)) return "comment";
  if (/repost|reposted/.test(key)) return "repost";
  if (/report|reportedvideos/.test(key)) return "report";
  if (/share|shared/.test(key)) return "share";
  return null;
}
export function makeVideoKey(url: string | null): string | null {
  if (!url) return null;
  const id = url.match(/\/video\/(\d+)/i)?.[1] ?? url.match(/[?&](?:item_id|video_id)=(\d+)/i)?.[1];
  if (id) return id;
  try { const parsed = new URL(url); return parsed.hostname + parsed.pathname.replace(/\/+$/, ""); }
  catch { return url.trim().toLowerCase(); }
}
export function toActivity(record: Record<string, unknown>, type: ActivityType, sourceFile: string, index: number): Activity | null {
  const timestamp = parseTimestamp(firstString(record, ["Date", "date", "Time", "time", "Create Time", "createTime", "Activity Time", "timestamp", "Timestamp"]));
  const videoUrl = firstString(record, ["Link", "link", "Video Link", "Video URL", "videoUrl", "URL", "url", "shareUrl"]);
  const text = firstString(record, ["Video Description", "Description", "Video Title", "Title", "Comment", "Text", "Content", "caption", "desc"]);
  const creatorName = firstString(record, ["Creator", "Creator Name", "Author", "Author Name", "Nickname", "Host", "Streamer", "Username", "User Name", "Account"]);
  if (!timestamp && !videoUrl && !text) return null;
  const videoKey = makeVideoKey(videoUrl);
  const seed = [type, timestamp ?? "", videoKey ?? "", text ?? "", sourceFile, index].join("|");
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  return { id: (hash >>> 0).toString(16), type, timestamp, videoUrl, videoKey, ...(text ? { text } : {}), ...(creatorName ? { creatorName: creatorName.startsWith("@") ? creatorName : "@" + creatorName } : {}), sourceFile, confidence: timestamp ? "recorded" : "unknown" };
}
export function deduplicateEvents(events: Activity[]): Activity[] {
  const seen = new Set<string>();
  return events.filter((event) => {
    const key = [event.type, event.timestamp ?? "", event.videoKey ?? "", event.text ?? ""].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}