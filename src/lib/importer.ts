import { unzipSync, strFromU8 } from "fflate";
import type { Activity, ImportResult } from "../types";
import { classifyActivity, deduplicateEvents, toActivity } from "./normalize";
type JsonRecord = Record<string, unknown>;
const MAX_ARCHIVE_BYTES = 100 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 300 * 1024 * 1024;
const MAX_WARNINGS = 100;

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
function addWarning(warnings: string[], message: string) {
  if (warnings.length < MAX_WARNINGS) warnings.push(message);
}

/** Iterative traversal avoids call-stack overflows on deeply nested export JSON. */
function collectRecords(value: unknown, context: string, sourceFile: string, output: Activity[], warnings: string[]) {
  const pending: Array<{ value: unknown; context: string }> = [{ value, context }];
  while (pending.length) {
    const current = pending.pop()!;
    if (Array.isArray(current.value)) {
      const type = classifyActivity(current.context);
      for (let index = current.value.length - 1; index >= 0; index--) {
        const item = current.value[index];
        if (isObject(item) && type) {
          const event = toActivity(item, type, sourceFile, index);
          if (event) output.push(event);
          else addWarning(warnings, "Une ligne de " + sourceFile + " ne contenait pas de date, de lien ou de texte exploitable.");
        } else if (isObject(item) || Array.isArray(item)) {
          pending.push({ value: item, context: current.context });
        }
      }
      continue;
    }
    if (!isObject(current.value)) continue;
    const entries = Object.entries(current.value);
    for (let index = entries.length - 1; index >= 0; index--) {
      const [key, child] = entries[index];
      if (isObject(child) || Array.isArray(child)) {
        const nextContext = current.context ? current.context + " " + key : key;
        pending.push({ value: child, context: nextContext });
      }
    }
  }
}
function parseJson(text: string, fileName: string, warnings: string[]): Activity[] {
  let parsed: unknown;
  try { parsed = JSON.parse(text); }
  catch { addWarning(warnings, "JSON illisible ignoré : " + fileName); return []; }
  const output: Activity[] = [];
  collectRecords(parsed, fileName, fileName, output, warnings);
  if (!output.length) addWarning(warnings, "Aucune activité reconnue dans : " + fileName);
  return output;
}
function parseText(text: string, fileName: string, warnings: string[]): Activity[] {
  const type = classifyActivity(fileName);
  if (!type) { addWarning(warnings, "Format texte non reconnu : " + fileName); return []; }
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
  const appendEvents = (items: Activity[]) => { for (const item of items) events.push(item); };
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
      const parsedEvents = name.toLowerCase().endsWith(".json") ? parseJson(text, name, warnings) : parseText(text, name, warnings);
      appendEvents(parsedEvents);
      filesRead++;
    }
  } else if (lowerName.endsWith(".json")) {
    appendEvents(parseJson(await file.text(), file.name, warnings)); filesRead = 1;
  } else if (lowerName.endsWith(".txt")) {
    appendEvents(parseText(await file.text(), file.name, warnings)); filesRead = 1;
  } else throw new Error("Format non pris en charge. Importez une archive ZIP, JSON ou TXT.");
  const normalized = deduplicateEvents(events);
  if (!normalized.length) throw new Error("Aucune activité TikTok reconnue. Vérifiez que l'archive contient votre historique d'activité.");
  if (warnings.length >= MAX_WARNINGS) warnings.push("Certaines alertes supplémentaires ont été masquées.");
  return { events: normalized, filesRead, warnings: [...new Set(warnings)], sourceName: file.name };
}
