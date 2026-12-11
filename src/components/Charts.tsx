import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from "recharts";
import type { AnalyticsSummary } from "../types";
import type { Language } from "../lib/i18n";
import { t } from "../lib/i18n";
export function MonthlyChart({ data, language }: { data: AnalyticsSummary["monthly"]; language: Language }) {
  const locale = language === "fr" ? "fr-FR" : "en-US";
  const monthLabel = (value: string) => new Intl.DateTimeFormat(locale, { month: "short" }).format(new Date(value + "-01T00:00:00Z"));
  return <div className="chart-card"><div className="section-heading"><div><span className="eyebrow">OVERVIEW</span><h3>{t(language, "monthlyActivity")}</h3></div><span className="chart-legend"><i/> Views</span></div>
    {data.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data}>
      <defs><linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e4c45b" stopOpacity={0.25}/><stop offset="100%" stopColor="#e4c45b" stopOpacity={0}/></linearGradient></defs>
      <CartesianGrid stroke="#292b26" vertical={false}/><XAxis dataKey="month" tick={{ fill: "#85877f", fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={monthLabel}/><YAxis tick={{ fill: "#85877f", fontSize: 11 }} tickLine={false} axisLine={false} width={38}/><Tooltip labelFormatter={(value) => monthLabel(String(value))} contentStyle={{ background: "#1b1d19", border: "1px solid #34372e", borderRadius: 12, color: "#f6f4eb" }}/><Area type="monotone" dataKey="views" stroke="#e4c45b" strokeWidth={2.5} fill="url(#viewsGradient)"/>
    </AreaChart></ResponsiveContainer></div> : <div className="chart-empty">No activity data</div>}
  </div>;
}
export function WeekdayChart({ data, language }: { data: number[]; language: Language }) {
  const days = language === "fr" ? ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return <div className="chart-card"><div className="section-heading"><div><span className="eyebrow">PATTERNS</span><h3>{t(language, "weekdayActivity")}</h3></div></div>
    <div className="chart-wrap short"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.map((views, index) => ({ day: days[index], views }))}><CartesianGrid stroke="#292b26" vertical={false}/><XAxis dataKey="day" tick={{ fill: "#85877f", fontSize: 11 }} tickLine={false} axisLine={false}/><YAxis hide/><Tooltip contentStyle={{ background: "#1b1d19", border: "1px solid #34372e", borderRadius: 12, color: "#f6f4eb" }}/><Bar dataKey="views" fill="#d8bd61" radius={[5, 5, 0, 0]}/></BarChart></ResponsiveContainer></div>
  </div>;
}