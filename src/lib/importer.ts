import { unzipSync, strFromU8 } from "fflate";
import type { Activity, ActivityType, ImportResult } from "../types";
import { classifyActivity, deduplicateEvents, toActivity } from "./normalize";
type JsonRecord = Record<string, unknown>;
const MAX_ARCHIVE_BYTES = 100 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 300 * 1024 * 1024;
const isObject = (value: unknown): value is JsonRecord => typeof value === "object" && value !== null && !Array.isArray(value);

function collectRecords(value: unknown, context: string, sourceFile: string, output: Activity[], warnings: string[]) {
  if (Array.isArray(value)) {
    const type = classifyActivity(context);
    value.forEach((item, index) => {
      if (isObject(item) && type) {
        const event = toActivity(item, type, sourceFile, index);
        if (event) output.push(event);
        else warnings.push("Une ligne de " + sourceFile + " ne contenait pas de date, de lien ou de texte exploitable.");
      } else collectRecords(item, context, sourceFile, output, warnings);
    });
    return;
  }
  if (!isObject(value)) return;
  for (const [key, child] of Object.entries(value)) {
    const nextContext = context ? context + " " + key : key;
    if (Array.isArray(child) && classifyActivity(nextContext)) collectRecords(child, nextContext, sourceFile, output, warnings);
    else if (isObject(child) || Array.isArray(child)) collectRecords(child, nextContext, sourceFile, output, warnings);
  }
}
function parseJson(text: string, fileName: string, warnings: string[]): Activity[] {
  let parsed: unknown;
  try { parsed = JSON.parse(text); }
  catch { warnings.push("JSON illisible ignoré : " + fileName); return []; }
  const output: Activity[] = [];
  collectRecords(parsed, fileName, fileName, output, warnings);
  if (!output.length) warnings.push("Aucune activité reconnue dans : " + fileName);
  return output;
}
function parseText(text: string, fileName: string, warnings: string[]): Activity[] {
  const type = classifyActivity(fileName);
  if (!type) { warnings.push("Format texte non reconnu : " + fileName); return []; }
  const output: Activity[] = [];
  text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).forEach((line, index) => {
    const dateMatch = line.match(/\d{4}-\d{2}-\d{2}[T ][^\s,]+|\d{4}-\d{2}-\d{2}/);
    const urlMatch = line.match(/https?:\/\/\S+/);
    const record: JsonRecord = { Date: dateMatch?.[0] ?? null, Link: urlMatch?.[0]?.replace(/[),]+$/, "") ?? null, Text: line };
    const event = toActivity(record, type, fileName, index);
    if (event) output.push(event);
  });
  return output;
}
export async function analyzeTikTokFile(file: File): Promise<ImportResult> {
  if (file.size > MAX_ARCHIVE_BYTES) throw new Error("Fichier trop volumineux. La limite actuelle est de 100 Mo.");
  const warnings: string[] = [];
  const events: Activity[] = [];
  let filesRead = 0;
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".zip")) {
    let archive: Record<string, Uint8Array>;
    try { archive = unzipSync(new Uint8Array(await file.arrayBuffer())); }
    catch { throw new Error("Impossible de lire cette archive ZIP. Vérifiez qu'elle provient bien de TikTok."); }
    const entries = Object.entries(archive).filter(([name]) => !name.startsWith("__MACOSX/") && !name.endsWith("/") && /\.(json|txt)$/i.test(name) && !name.split("/").some((part) => part.startsWith(".")));
    if (!entries.length) throw new Error("Aucun fichier JSON ou TXT exploitable dans cette archive.");
    const expandedSize = entries.reduce((sum, [, bytes]) => sum + bytes.byteLength, 0);
    if (expandedSize > MAX_EXPANDED_BYTES) throw new Error("Archive décompressée trop volumineuse. Limite : 300 Mo.");
    for (const [name, content] of entries) {
      const text = strFromU8(content);
      events.push(...(name.toLowerCase().endsWith(".json") ? parseJson(text, name, warnings) : parseText(text, name, warnings)));
      filesRead++;
    }
  } else if (lowerName.endsWith(".json")) {
    events.push(...parseJson(await file.text(), file.name, warnings)); filesRead = 1;
  } else if (lowerName.endsWith(".txt")) {
    events.push(...parseText(await file.text(), file.name, warnings)); filesRead = 1;
  } else throw new Error("Format non pris en charge. Importez une archive ZIP, JSON ou TXT.");
  const normalized = deduplicateEvents(events);
  if (!normalized.length) throw new Error("Aucune activité TikTok reconnue. Vérifiez que l'archive contient votre historique d'activité.");
  return { events: normalized, filesRead, warnings: [...new Set(warnings)], sourceName: file.name };
}