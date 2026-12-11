import { useEffect, useMemo, useState } from "react";
import { Activity, Bookmark, CalendarDays, ChartNoAxesCombined, Clock3, Download, Flag, Heart, Languages, LockKeyhole, Menu, MessageCircle, Repeat2, Share2, ShieldCheck, Sparkles, Star, Trash2, Video, X, ArrowUpRight, Users, Radio, Moon, Sun, Tags } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import ImportPanel from "./components/ImportPanel";
import { MonthlyChart, WeekdayChart } from "./components/Charts";
import { calculateAnalytics, filterSinceJanuary } from "./lib/analytics";
import { clearAnalysis, loadAnalysis, saveAnalysis } from "./lib/db";
import { formatDate, formatMonth, formatNumber, formatWeekday } from "./lib/format";
import { t, type Language, type MessageKey } from "./lib/i18n";
import type { Activity as ActivityEvent, AnalyticsSummary, ImportResult, PersistedAnalysis } from "./types";

type Tab = "overview" | "viewing" | "creators" | "lives" | "interactions" | "wrapped";
const navKeys: { id: Tab; key: MessageKey; icon: LucideIcon }[] = [
  { id: "overview", key: "navOverview", icon: ChartNoAxesCombined },
  { id: "viewing", key: "navViewing", icon: Video },
  { id: "creators", key: "navCreators", icon: Users },
  { id: "lives", key: "navLives", icon: Radio },
  { id: "interactions", key: "navInteractions", icon: Heart },
  { id: "wrapped", key: "navWrapped", icon: Sparkles }
];
function StatCard({ label, value, icon: Icon, note }: { label: string; value: string; icon: LucideIcon; note?: string }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={17}/></span></div><strong>{value}</strong>{note && <small>{note}</small>}</article>;
}
export default function App() {
  const [language, setLanguage] = useState<Language>(() => (localStorage.getItem("mytikstats-language") as Language) || "fr");
  const [theme, setTheme] = useState<"light" | "dark">(() => (localStorage.getItem("mytikstats-theme") as "light" | "dark") || "light");
  const [tab, setTab] = useState<Tab>("overview");
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [sourceName, setSourceName] = useState("");
  const [analyzedAt, setAnalyzedAt] = useState("");
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const locale = language === "fr" ? "fr-FR" : "en-US";
  const stats: AnalyticsSummary | null = useMemo(() => events.length ? calculateAnalytics(events) : null, [events]);
  useEffect(() => {
    void loadAnalysis().then((saved: PersistedAnalysis | null) => {
      if (saved) { setEvents(saved.events); setSourceName(saved.sourceName); setAnalyzedAt(saved.analyzedAt); }
    }).catch(() => setNotice("Local storage could not be opened on this device.")).finally(() => setLoading(false));
  }, []);
  function changeLanguage(next: Language) { setLanguage(next); localStorage.setItem("mytikstats-language", next); }
  function changeTheme(next: "light" | "dark") { setTheme(next); localStorage.setItem("mytikstats-theme", next); }
  async function onImported(result: ImportResult) {
    const saved = { events: result.events, sourceName: result.sourceName, analyzedAt: new Date().toISOString() };
    await saveAnalysis(saved);
    setEvents(result.events); setSourceName(result.sourceName); setAnalyzedAt(saved.analyzedAt); setImportWarnings(result.warnings);
    setTab("overview"); setNotice(result.events.length.toLocaleString(locale) + " " + t(language, "events"));
  }
  async function deleteData() {
    if (!window.confirm(t(language, "confirmDelete"))) return;
    await clearAnalysis(); setEvents([]); setSourceName(""); setAnalyzedAt(""); setImportWarnings([]); setNotice(""); setTab("overview");
  }
  function exportReport() {
    if (!stats) return;
    const blob = new Blob([JSON.stringify({ product: "MyTikStats", exportedAt: new Date().toISOString(), sourceName, summary: stats }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "mytikstats-report.json"; anchor.click(); URL.revokeObjectURL(url);
  }
  async function shareWrapped() {
    if (!stats) return;
    const message = ["MyTikStats · " + new Date().getFullYear(), t(language, "totalViews") + ": " + formatNumber(stats.totalViews, locale), t(language, "likes") + ": " + formatNumber(stats.totalLikes, locale), t(language, "comments") + ": " + formatNumber(stats.totalComments, locale), t(language, "activeDays") + ": " + formatNumber(stats.activeDays, locale)].join("\n");
    if (navigator.share) await navigator.share({ title: "MyTikStats Wrapped", text: message });
    else if (navigator.clipboard) { await navigator.clipboard.writeText(message); setNotice(language === "fr" ? "Bilan copié." : "Recap copied."); }
  }
  const sinceJanuary = stats ? calculateAnalytics(filterSinceJanuary(events)) : null;
  const activeTabTitle = t(language, navKeys.find((item) => item.id === tab)!.key);
  return <div className={"app-shell theme-" + theme}>
    <aside className={"sidebar " + (mobileMenu ? "open" : "")}>
      <div className="brand"><div className="brand-mark">M</div><div><strong>MyTikStats</strong><span>PERSONAL ANALYTICS</span></div><button className="mobile-close icon-button" onClick={() => setMobileMenu(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="sidebar-label">{language === "fr" ? "ESPACE PERSONNEL" : "WORKSPACE"}</div>
      <nav className="side-nav">{navKeys.map((item) => { const Icon = item.icon; return <button key={item.id} className={tab === item.id ? "nav-item active" : "nav-item"} onClick={() => { setTab(item.id); setMobileMenu(false); }}><Icon size={18}/><span>{t(language, item.key)}</span>{tab === item.id && <span className="nav-dot"/>}</button>; })}</nav>
      <div className="sidebar-bottom"><div className="privacy-card"><div className="privacy-shield"><ShieldCheck size={17}/></div><strong>{language === "fr" ? "Privé par conception" : "Private by design"}</strong><p>{language === "fr" ? "Tes archives sont analysées sur ton appareil." : "Your archive is analyzed on your device."}</p><span><LockKeyhole size={12}/> LOCAL-FIRST</span></div><div className="sidebar-foot"><span className="status-dot"/> {language === "fr" ? "Stockage local" : "Local storage"} <span>· v0.1</span></div></div>
    </aside>
    {mobileMenu && <button className="mobile-scrim" onClick={() => setMobileMenu(false)} aria-label="Close navigation"/>}
    <main className="main-content">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-button" onClick={() => setMobileMenu(true)} aria-label="Open menu"><Menu size={19}/></button><div className="breadcrumb">{language === "fr" ? "Mon espace" : "My workspace"} <span>/</span> {activeTabTitle}</div></div><div className="topbar-actions"><div className="local-badge"><span className="status-dot"/> {language === "fr" ? "100 % local" : "100% local"}</div><button className="language-button theme-toggle" onClick={() => changeTheme(theme === "light" ? "dark" : "light")} aria-label={theme === "light" ? "Dark mode" : "Light mode"}>{theme === "light" ? <Moon size={16}/> : <Sun size={16}/>}</button><button className="language-button" onClick={() => changeLanguage(language === "fr" ? "en" : "fr")}><Languages size={16}/>{language.toUpperCase()}</button></div></header>
      <div className="page-wrap">
        <div className="page-heading"><div><div className="eyebrow">{language === "fr" ? "TON TABLEAU DE BORD" : "YOUR DASHBOARD"}</div><h1>{tab === "overview" ? t(language, "dashboard") : activeTabTitle}</h1><p>{t(language, "subtitle")}</p></div>{stats && <button className="button button-quiet export-button" onClick={exportReport}><Download size={16}/>{t(language, "export")}</button>}</div>
        {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={14}/></button></div>}
        {!stats && !loading && <><div className="welcome-grid"><div className="welcome-card"><div className="welcome-kicker"><span className="gold-dot"/> PRIVATE TIKTOK ANALYTICS</div><h2>{language === "fr" ? "Découvre ce que tes habitudes racontent." : "See what your habits reveal."}</h2><p>{t(language, "noData")}</p><div className="welcome-points"><span><ShieldCheck size={15}/> {language === "fr" ? "Analyse sur l'appareil" : "On-device analysis"}</span><span><Activity size={15}/> {language === "fr" ? "Données réelles" : "Real data"}</span></div></div><div className="welcome-side"><div className="orb orb-one"/><div className="orb orb-two"/><div className="welcome-side-content"><Sparkles size={23}/><strong>MyTikStats</strong><span>YOUR TIKTOK, UNDERSTOOD.</span><div className="mini-bars">{Array.from({ length: 12 }, (_, index) => <i key={index}/>)}</div></div></div></div><ImportPanel language={language} onImported={onImported}/></>}
        {loading && <div className="loading-state"><div className="loader"/>{language === "fr" ? "Chargement de tes données locales…" : "Loading your local data…"}</div>}
        {stats && <>
          {tab === "overview" && <>
            <div className="section-line"><span>{t(language, "allTime")}</span><span>{t(language, "recentActivity")}: {formatDate(stats.firstActivity, locale)} – {formatDate(stats.lastActivity, locale)}</span></div>
            <div className="stats-grid"><StatCard label={t(language, "totalViews")} value={formatNumber(stats.totalViews, locale)} icon={Video} note={formatNumber(stats.uniqueVideosViewed, locale) + " " + t(language, "uniqueViews").toLowerCase()}/><StatCard label={t(language, "activeDays")} value={formatNumber(stats.activeDays, locale)} icon={CalendarDays}/><StatCard label={t(language, "avgViews")} value={formatNumber(stats.averageViewsPerActiveDay, locale)} icon={ChartNoAxesCombined}/><StatCard label={t(language, "watchTime")} value="—" icon={Clock3} note={t(language, "unavailable")}/></div>
            <div className="charts-grid"><MonthlyChart data={stats.monthly} language={language}/><WeekdayChart data={stats.weekdayCounts} language={language}/></div>
            <div className="record-grid"><div className="record-card"><span className="record-icon"><CalendarDays size={17}/></span><div><small>{t(language, "monthRecord")}</small><strong>{formatMonth(stats.mostActiveMonth, locale)}</strong></div><ArrowUpRight size={16}/></div><div className="record-card"><span className="record-icon"><Activity size={17}/></span><div><small>{t(language, "weekdayRecord")}</small><strong>{formatWeekday(stats.mostActiveWeekday, locale)}</strong></div><ArrowUpRight size={16}/></div><div className="record-card"><span className="record-icon"><Star size={17}/></span><div><small>{t(language, "bestDay")}</small><strong>{formatDate(stats.bestDay, locale)}</strong></div><ArrowUpRight size={16}/></div></div>
            <div className="import-footer"><div><strong>{t(language, "imported")}</strong><span>{sourceName} · {formatDate(analyzedAt, locale)}</span></div><ImportPanel language={language} onImported={onImported} compact/></div>
          </>}
          {tab === "viewing" && <><div className="stats-grid"><StatCard label={t(language, "totalViews")} value={formatNumber(stats.totalViews, locale)} icon={Video}/><StatCard label={t(language, "uniqueViews")} value={formatNumber(stats.uniqueVideosViewed, locale)} icon={Activity}/><StatCard label={t(language, "activeDays")} value={formatNumber(stats.activeDays, locale)} icon={CalendarDays}/><StatCard label={t(language, "avgViews")} value={formatNumber(stats.averageViewsPerActiveDay, locale)} icon={ChartNoAxesCombined}/></div><div className="charts-grid"><MonthlyChart data={stats.monthly} language={language}/><WeekdayChart data={stats.weekdayCounts} language={language}/></div><div className="chart-card"><div className="section-heading"><div><span className="eyebrow">DAILY LOG</span><h3>{language === "fr" ? "Historique quotidien" : "Daily history"}</h3></div></div><div className="daily-list">{stats.daily.slice(-14).reverse().map((day) => <div className="daily-row" key={day.date}><span>{formatDate(day.date, locale)}</span><div className="daily-bar"><i style={{ width: Math.max(2, day.views / Math.max(1, ...stats.daily.map((item) => item.views)) * 100) + "%" }}/></div><strong>{formatNumber(day.views, locale)}</strong></div>)}</div></div></>}
          {tab === "creators" && <><div className="insight-intro"><div><span className="eyebrow">CREATOR DISCOVERY</span><h2>{language === "fr" ? "TikTokeurs les plus consultés" : "Most viewed creators"}</h2><p>{language === "fr" ? "Classement établi à partir des liens de vidéos identifiables dans ton historique." : "Ranked from identifiable video links in your watch history."}</p></div><span className="provenance recorded"><ShieldCheck size={13}/>{language === "fr" ? "Donnée de l’archive" : "Archive data"}</span></div>{stats.topCreators.length ? <div className="insight-list">{stats.topCreators.map((creator,index)=><div className="insight-row" key={creator.name}><span className="rank">{index+1}</span><div className="insight-name"><strong>{creator.name}</strong><span>{creator.share}% des créateurs identifiés</span></div><div className="insight-meter"><i style={{width:creator.share+"%"}}/></div><b>{formatNumber(creator.count,locale)}</b></div>)}</div> : <div className="empty-insight"><Users size={25}/><p>{language === "fr" ? "Aucun créateur identifiable dans les liens de cette archive." : "No identifiable creators found in this archive."}</p></div>}</>}
          {tab === "lives" && <><div className="insight-intro"><div><span className="eyebrow">LIVE ACTIVITY</span><h2>{language === "fr" ? "Tes liveurs les plus regardés" : "Most watched LIVE creators"}</h2><p>{language === "fr" ? "Cette rubrique dépend de la présence d’un historique LIVE dans l’archive." : "This section depends on LIVE history being present in the archive."}</p></div><span className="provenance">{stats.liveSessions ? (language === "fr" ? "Enregistré" : "Recorded") : (language === "fr" ? "Indisponible" : "Unavailable")}</span></div>{stats.liveSessions ? <><div className="stats-grid"><StatCard label={language === "fr" ? "Sessions LIVE détectées" : "LIVE sessions detected"} value={formatNumber(stats.liveSessions,locale)} icon={Radio}/></div>{stats.liveCreators.length ? <div className="insight-list">{stats.liveCreators.map((creator,index)=><div className="insight-row" key={creator.name}><span className="rank">{index+1}</span><div className="insight-name"><strong>{creator.name}</strong></div><div className="insight-meter"><i style={{width:creator.share+"%"}}/></div><b>{creator.count}</b></div>)}</div> : <div className="empty-insight"><p>{language === "fr" ? "Sessions détectées, mais aucun identifiant de liveur disponible." : "Sessions detected, but no streamer identifier is available."}</p></div>}</> : <div className="empty-insight"><Radio size={25}/><p>{language === "fr" ? "Aucun historique LIVE exploitable détecté dans cette archive." : "No usable LIVE history was found in this archive."}</p><small>{language === "fr" ? "Aucun classement n’est inventé si TikTok ne fournit pas ces données." : "No ranking is fabricated when TikTok does not provide this data."}</small></div>}</>}
          {tab === "viewing" && <div className="category-insights"><div className="insight-intro"><div><span className="eyebrow">CONTENT PROFILE</span><h2>{language === "fr" ? "Types de vidéos regardées" : "Video categories"}</h2><p>{language === "fr" ? "Estimation fondée sur les mots-clés des descriptions disponibles." : "Estimated from keywords in available descriptions."}</p></div><span className="provenance estimated"><Tags size={13}/>{language === "fr" ? "Estimé" : "Estimated"}</span></div>{stats.categories.length ? <div className="insight-list">{stats.categories.map((category,index)=><div className="insight-row" key={category.name}><span className="rank">{index+1}</span><div className="insight-name"><strong>{category.name}</strong><span>{category.share}% des descriptions classées</span></div><div className="insight-meter"><i style={{width:category.share+"%"}}/></div><b>{category.count}</b></div>)}</div> : <div className="empty-insight"><Tags size={25}/><p>{language === "fr" ? "Les descriptions nécessaires à cette estimation ne sont pas présentes dans l’archive." : "The descriptions needed for this estimate are not present in the archive."}</p></div>}</div>}
          {tab === "interactions" && <><div className="stats-grid interaction-grid"><StatCard label={t(language, "likes")} value={formatNumber(stats.totalLikes, locale)} icon={Heart}/><StatCard label={t(language, "favorites")} value={formatNumber(stats.totalFavorites, locale)} icon={Bookmark}/><StatCard label={t(language, "likesNotSaved")} value={formatNumber(stats.likesNotFavorited, locale)} icon={Star} note={language === "fr" ? "Vidéos avec lien identifiable" : "Videos with identifiable links"}/><StatCard label={t(language, "comments")} value={formatNumber(stats.totalComments, locale)} icon={MessageCircle}/><StatCard label={t(language, "shares")} value={formatNumber(stats.totalShares, locale)} icon={Share2}/><StatCard label={t(language, "reposts")} value={formatNumber(stats.totalReposts, locale)} icon={Repeat2}/><StatCard label={t(language, "reports")} value={formatNumber(stats.totalReports, locale)} icon={Flag} note={language === "fr" ? "Si présents dans l'archive" : "If present in archive"}/></div><div className="info-panel"><ShieldCheck size={19}/><div><strong>{language === "fr" ? "Des chiffres fondés sur l'archive" : "Numbers grounded in your archive"}</strong><p>{language === "fr" ? "Un zéro signifie qu'aucun événement de cette catégorie n'a été détecté dans les fichiers analysés. Un tiret signifie que la catégorie n'a pas été détectée. Certaines catégories peuvent ne pas être incluses dans l'export TikTok." : "Zero means no event was detected. A dash means the category was not detected. Some categories may not be included in your TikTok export."}</p></div></div></>}
          {tab === "wrapped" && <><div className="wrapped-card"><div className="wrapped-top"><div className="brand-mark">M</div><span>MYTIKSTATS WRAPPED · {new Date().getFullYear()}</span></div><div className="wrapped-main"><span className="eyebrow">{language === "fr" ? "TON ANNÉE SUR TIKTOK" : "YOUR YEAR ON TIKTOK"}</span><h2>{t(language, "wrappedTitle")}</h2><strong className="wrapped-number">{formatNumber(sinceJanuary?.totalViews ?? 0, locale)}</strong><p>{t(language, "totalViews")}</p><div className="wrapped-stats"><div><strong>{formatNumber(sinceJanuary?.activeDays ?? 0, locale)}</strong><span>{t(language, "activeDays")}</span></div><div><strong>{formatNumber(sinceJanuary?.totalLikes ?? 0, locale)}</strong><span>{t(language, "likes")}</span></div><div><strong>{formatNumber(sinceJanuary?.totalComments ?? 0, locale)}</strong><span>{t(language, "comments")}</span></div></div><div className="wrapped-records"><span>{t(language, "monthRecord")}: <b>{formatMonth(sinceJanuary?.mostActiveMonth ?? null, locale)}</b></span><span>{t(language, "weekdayRecord")}: <b>{formatWeekday(sinceJanuary?.mostActiveWeekday ?? null, locale)}</b></span></div></div><div className="wrapped-bottom"><span>YOUR TIKTOK, UNDERSTOOD.</span><button className="button button-primary" onClick={() => void shareWrapped()}><Share2 size={16}/>{t(language, "share")}</button></div></div><p className="wrapped-disclaimer">{t(language, "wrappedText")} {language === "fr" ? "Les chiffres couvrent les données disponibles de l'année en cours, pas nécessairement toute ton année." : "Figures cover available data for the current year, not necessarily your entire year."}</p></>}
          <ImportPanel language={language} onImported={onImported} compact/>
          <div className="data-management"><div><strong>{language === "fr" ? "Tes données" : "Your data"}</strong><span>{t(language, "privacy")}</span></div><button className="button button-danger-quiet" onClick={() => void deleteData()}><Trash2 size={15}/>{t(language, "delete")}</button></div>
          <div className="warnings"><strong>{t(language, "warnings")}</strong>{[...stats.warnings, ...importWarnings].map((warning, index) => <p key={index}>{warning}</p>)}</div>
        </>}
        <footer className="page-footer"><span>© {new Date().getFullYear()} MyTikStats</span><span><ShieldCheck size={13}/>{t(language, "privacy")}</span><span>{t(language, "footer")}</span></footer>
      </div>
    </main>
    <nav className="mobile-tabbar" aria-label={language === "fr" ? "Navigation principale" : "Main navigation"}>{(["overview","viewing","creators","lives","wrapped"] as Tab[]).map((id)=>{const item=navKeys.find((entry)=>entry.id===id)!;const Icon=item.icon;return <button key={id} className={tab===id?"mobile-tab active":"mobile-tab"} onClick={()=>setTab(id)} aria-current={tab===id?"page":undefined}><Icon size={18}/><span>{t(language,item.key)}</span></button>;})}</nav>
  </div>;
}
