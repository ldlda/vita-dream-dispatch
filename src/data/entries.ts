/// <reference types="astro/client" />

export { REPO_URL, SHIM_URL } from './site';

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

const frontmatters = import.meta.glob<HubEntry>('../projects/*/article.mdx', {
  eager: true,
  import: 'frontmatter',
});

export const HUB_ENTRIES: HubEntry[] = Object.values(frontmatters)
  .filter((entry): entry is HubEntry => Boolean(entry && typeof entry.order === 'number'))
  .sort((a, b) => a.order - b.order);
