import type { HubEntry } from '@/data/entries';

export const meta: HubEntry = {
  order: 2,
  day: 2,
  badge: 'Day 2',
  kind: 'challenge',
  date: '2026-12-22',
  dateLabel: 'Dec 22, 2026',
  status: 'published',
  option: 'Option A',
  title: "Reverse-engineering Dream's agent harness",
  href: '/vita-dream-dispatch/harness/',
  summary:
    'Separating Dream’s native POSIX bash sandbox over Vercel AI SDK SSE frames from its Dispatch meta-tool layer. Grounded in a live 12.2s execution waterfall and 13 evidence-tagged architectural hypotheses.',
  artifacts: ['12.2s SSE Trace', '13 Hypotheses', '5-Layer Teardown'],
};
