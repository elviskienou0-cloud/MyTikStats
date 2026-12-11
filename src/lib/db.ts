import Dexie, { type Table } from "dexie";
import type { PersistedAnalysis } from "../types";

class MyTikStatsDatabase extends Dexie {
  analyses!: Table<PersistedAnalysis, string>;

  constructor() {
    super("MyTikStatsLocal");
    this.version(1).stores({ analyses: "id, analyzedAt" });
  }
}

const database = new MyTikStatsDatabase();

export async function saveAnalysis(analysis: PersistedAnalysis): Promise<void> {
  await database.analyses.put({ ...analysis, id: "latest" } as PersistedAnalysis & { id: string });
}

export async function loadAnalysis(): Promise<PersistedAnalysis | null> {
  const record = await database.analyses.get("latest");
  if (!record) return null;
  const { events, analyzedAt, sourceName } = record;
  return { events, analyzedAt, sourceName };
}

export async function clearAnalysis(): Promise<void> {
  await database.analyses.clear();
}
