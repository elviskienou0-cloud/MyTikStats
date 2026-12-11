import { useRef, useState } from "react";
import { FileArchive, ShieldCheck, UploadCloud, LoaderCircle } from "lucide-react";
import { analyzeTikTokFile } from "../lib/importer";
import type { ImportResult } from "../types";
import type { Language } from "../lib/i18n";
import { t } from "../lib/i18n";

interface Props { language: Language; onImported: (result: ImportResult) => Promise<void>; compact?: boolean; }

export default function ImportPanel({ language, onImported, compact = false }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  async function handleFile(file?: File) {
    if (!file) return;
    setBusy(true); setError(""); setProgress(t(language, "importing"));
    try { await onImported(await analyzeTikTokFile(file)); setProgress(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : t(language, "importError")); setProgress(""); }
    finally { setBusy(false); if (inputRef.current) inputRef.current.value = ""; }
  }
  return <section className={compact ? "import-panel compact" : "import-panel"}>
    <div className="import-icon"><FileArchive size={22} /></div>
    <div className="import-copy">
      <h2>{t(language, "importTitle")}</h2><p>{t(language, "importDescription")}</p>
      <div className="privacy-note"><ShieldCheck size={15} /> {t(language, "privacy")}</div>
      {error && <div className="error-message" role="alert">{error}</div>}
      {progress && <div className="progress-message">{progress}</div>}
    </div>
    <input ref={inputRef} type="file" accept=".zip,.json,.txt,application/zip,application/json,text/plain" className="visually-hidden" onChange={(event) => void handleFile(event.target.files?.[0])} />
    <button className="button button-primary import-button" disabled={busy} onClick={() => inputRef.current?.click()}>
      {busy ? <LoaderCircle className="spin" size={17} /> : <UploadCloud size={17} />}
      {busy ? t(language, "importing") : t(language, "importButton")}
    </button>
  </section>;
}