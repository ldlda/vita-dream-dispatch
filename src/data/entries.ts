/// <reference types="astro/client" />

export type EntryStatus = 'published' | 'scheduled';
export type EntryKind = 'challenge' | 'bonus';

export interface HubEntry {
  /** Sort order in the hub ledger (e.g. 1..6 for Batch 5 days, 100+ for bonus dispatches). */
  order: number;
  /** Short badge shown in the ledger (e.g. "Day 1", "Bonus"). */
  badge: string;
  /** Distinguishes the 6-day challenge track from bonus dispatches. */
  kind: EntryKind;
  /** Optional numeric day for Batch 5 challenge entries. */
  day?: number;
  date: string;
  dateLabel: string;
  status: EntryStatus;
  option?: string;
  title?: string;
  href?: string;
  summary?: string;
  artifacts?: string[];
}

export const REPO_URL = 'https://github.com/ldlda/vita-dream-dispatch';
export const SHIM_URL = 'https://github.com/ldlda/vita-dream-dispatch/tree/main/shim';

const projectModules = import.meta.glob<{ meta: HubEntry }>('../projects/*/meta.ts', {
  eager: true,
});

export const HUB_ENTRIES: HubEntry[] = Object.values(projectModules)
  .map((mod) => mod.meta)
  .sort((a, b) => a.order - b.order);
