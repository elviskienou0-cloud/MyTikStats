export function formatNumber(value: number | null, locale: string): string {
  return value == null ? "—" : new Intl.NumberFormat(locale).format(value);
}

export function formatDate(value: string | null, locale: string): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

export function shortMonth(value: string, locale: string): string {
  const date = new Date(value + "-01T00:00:00Z");
  return new Intl.DateTimeFormat(locale, { month: "short" }).format(date);
}
