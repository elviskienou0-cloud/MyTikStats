import { unzipSync, strFromU8 } from "fflate";
import type { Activity, ImportResult } from "../types";
import { classifyActivity, deduplicateEvents, toActivity } from "./normalize";
type JsonRecord = Record<string, unknown>;
const MAX_ARCHIVE_BYTES = 100 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 300 * 1024 * 1024;

export function getZipExpandedSize(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const lowerBound = Math.max(0, bytes.byteLength - 65_557);
  let endRecord = -1;
  for (let offset = bytes.byteLength - 22; offset >= lowerBound; offset--) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      const commentLength = view.getUint16(offset + 20, true);
      if (offset + 22 + commentLength === bytes.byteLength) { endRecord = offset; break; }
    }
  }
  if (endRecord < 0) throw new Error("Archive ZIP invalide ou incomplète.");
  if (view.getUint16(endRecord + 4, true) !== 0 || view.getUint16(endRecord + 6, true) !== 0) {
    throw new Error("Les archives ZIP multi-disques ne sont pas prises en charge.");
  }
  const entryCount = view.getUint16(endRecord + 10, true);
  let offset = view.getUint32(endRecord + 16, true);
  if (entryCount === 0xffff || offset === 0xffffffff) throw new Error("Archive ZIP64 trop volumineuse ou non prise en charge.");
  let total = 0;
  for (let index = 0; index < entryCount; index++) {
    if (offset + 46 > bytes.byteLength || view.getUint32(offset, true) !== 0x02014b50) {
      throw new Error("Répertoire central ZIP invalide.");
    }
    const uncompressed = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    if (uncompressed === 0xffffffff) throw new Error("Archive ZIP64 non prise en charge.");
    total += uncompressed;
    if (total > MAX_EXPANDED_BYTES) return total;
    offset += 46 + nameLength + extraLength + commentLength;
    if (offset > bytes.byteLength) throw new Error("Archive ZIP tronquée.");
  }
  return total;
}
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
    const archiveBytes = new Uint8Array(await file.arrayBuffer());
    if (getZipExpandedSize(archiveBytes) > MAX_EXPANDED_BYTES) throw new Error("Archive décompressée trop volumineuse. Limite : 300 Mo.");
    let archive: Record<string, Uint8Array>;
    try { archive = unzipSync(archiveBytes); }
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