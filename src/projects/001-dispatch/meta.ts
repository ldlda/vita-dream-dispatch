import type { HubEntry } from '@/data/entries';

export const meta: HubEntry = {
  order: 1,
  day: 1,
  badge: 'Day 1',
  kind: 'challenge',
  date: '2026-12-21',
  dateLabel: 'Dec 21, 2026',
  status: 'published',
  option: 'Option B',
  title: "Compile workflows, don't stream UI",
  href: '/vita-dream-dispatch/dispatch/',
  summary:
    'Live probing of Dream’s /api/mcp endpoint uncovered a 195 KB iframe wall behind the default UI stream. Instead of proxying chrome, this dispatch ships a local stdio bridge and a Workflow-to-MCP compiler in shim/dispatch_bridge.py.',
  artifacts: ['Live MCP Probe', 'Python Bridge', 'Workflow Compiler'],
};
