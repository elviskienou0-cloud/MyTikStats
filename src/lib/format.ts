export function formatNumber(value: number | null, locale: string): string {
  return value == null ? "—" : new Intl.NumberFormat(locale).format(value);
}
export function formatDate(value: string | null, locale: string): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}
export function formatMonth(value: string | null, locale: string): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(new Date(value + "-01T00:00:00Z"));
}
export function formatWeekday(value: number | null, locale: string): string {
  if (value == null) return "—";
  return new Intl.DateTimeFormat(locale, { weekday: "long" }).format(new Date(Date.UTC(2024, 0, 7 + value)));
}