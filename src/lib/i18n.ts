export type Language = "fr" | "en";

const messages = {
  fr: {
    navOverview: "Accueil", navViewing: "Vidéos", navCreators: "Créateurs", navLives: "LIVE", navInteractions: "Interactions", navWrapped: "Mon Wrapped",
    privacy: "Vos données restent sur cet appareil", importTitle: "Importez vos données TikTok",
    importDescription: "Analysez votre archive officielle ZIP ou un fichier JSON. Aucun mot de passe TikTok n'est demandé.",
    importButton: "Importer mon archive", importing: "Analyse en cours…", replace: "Remplacer l'analyse",
    totalViews: "Vidéos regardées", uniqueViews: "Vidéos uniques", activeDays: "Jours actifs", avgViews: "Vues / jour actif",
    likes: "J'aime", favorites: "Favoris", likesNotSaved: "Aimées, non favorites", comments: "Commentaires",
    shares: "Partages", reposts: "Republications", reports: "Signalements", watchTime: "Temps de visionnage",
    unavailable: "Non fourni par l'archive TikTok", monthlyActivity: "Activité mensuelle", weekdayActivity: "Jours les plus actifs",
    recentActivity: "Période analysée", noData: "Importez vos données pour découvrir vos statistiques.",
    dashboard: "Ton activité, en clair.", subtitle: "Toutes tes statistiques TikTok. Rien ne quitte ton appareil.",
    monthRecord: "Mois le plus actif", weekdayRecord: "Jour le plus actif", bestDay: "Journée record",
    export: "Exporter le rapport", delete: "Supprimer mes données", language: "Langue", french: "Français", english: "English",
    imported: "Archive analysée", events: "événements enregistrés", source: "Fichier source", warnings: "À savoir",
    importError: "Impossible d'analyser ce fichier", allTime: "Toute la période disponible", wrappedTitle: "Ton année TikTok",
    wrappedText: "Voici le résumé de ton activité TikTok à partir des données disponibles.", share: "Partager mon bilan",
    noYearData: "Aucune activité de visionnage datée pour cette année.", confirmDelete: "Supprimer toutes les données locales ? Cette action est définitive.",
    footer: "MyTikStats n'est pas affilié à TikTok."
  },
  en: {
    navOverview: "Home", navViewing: "Videos", navCreators: "Creators", navLives: "LIVE", navInteractions: "Interactions", navWrapped: "My Wrapped",
    privacy: "Your data stays on this device", importTitle: "Import your TikTok data",
    importDescription: "Analyze your official ZIP archive or a JSON file. We never ask for your TikTok password.",
    importButton: "Import my archive", importing: "Analyzing…", replace: "Replace analysis",
    totalViews: "Videos watched", uniqueViews: "Unique videos", activeDays: "Active days", avgViews: "Views / active day",
    likes: "Likes", favorites: "Favorites", likesNotSaved: "Liked, not favorited", comments: "Comments",
    shares: "Shares", reposts: "Reposts", reports: "Reports", watchTime: "Watch time",
    unavailable: "Not provided by the TikTok archive", monthlyActivity: "Monthly activity", weekdayActivity: "Most active weekdays",
    recentActivity: "Analyzed period", noData: "Import your data to discover your statistics.",
    dashboard: "Your activity, made clear.", subtitle: "Your TikTok statistics. Nothing leaves your device.",
    monthRecord: "Most active month", weekdayRecord: "Most active weekday", bestDay: "Record day",
    export: "Export report", delete: "Delete my data", language: "Language", french: "Français", english: "English",
    imported: "Archive analyzed", events: "events recorded", source: "Source file", warnings: "Good to know",
    importError: "Could not analyze this file", allTime: "All available history", wrappedTitle: "Your TikTok year",
    wrappedText: "Here is your TikTok activity recap based on the available data.", share: "Share my recap",
    noYearData: "No dated watch activity found for this year.", confirmDelete: "Delete all local data? This action cannot be undone.",
    footer: "MyTikStats is not affiliated with TikTok."
  }
} as const;

export type MessageKey = keyof typeof messages.fr;
export function t(language: Language, key: MessageKey): string {
  return messages[language][key] ?? messages.fr[key];
}
