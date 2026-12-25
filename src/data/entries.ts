export type EntryStatus = 'published' | 'scheduled';

export interface HubEntry {
  day: number;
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

export const HUB_ENTRIES: HubEntry[] = [
  {
    day: 1,
    date: '2026-12-21',
    dateLabel: 'Dec 21, 2026',
    status: 'published',
    option: 'Option B',
    title: "Compile workflows, don't stream UI",
    href: '/vita-dream-dispatch/dispatch/',
    summary:
      'Live probing of Dream’s /api/mcp endpoint uncovered a 195 KB iframe wall behind the default UI stream. Instead of proxying chrome, this dispatch ships a local stdio bridge and a Workflow-to-MCP compiler in shim/dispatch_bridge.py.',
    artifacts: ['Live MCP Probe', 'Python Bridge', 'Workflow Compiler'],
  },
  {
    day: 2,
    date: '2026-12-22',
    dateLabel: 'Dec 22, 2026',
    status: 'published',
    option: 'Option A',
    title: "Reverse-engineering Dream's agent harness",
    href: '/vita-dream-dispatch/harness/',
    summary:
      'Separating Dream’s native POSIX bash sandbox over Vercel AI SDK SSE frames from its Dispatch meta-tool layer. Grounded in a live 12.2s execution waterfall and 13 evidence-tagged architectural hypotheses.',
    artifacts: ['12.2s SSE Trace', '13 Hypotheses', '5-Layer Teardown'],
  },
  {
    day: 3,
    date: '2026-12-23',
    dateLabel: 'Dec 23, 2026',
    status: 'published',
    option: 'Open Brief',
    title: 'Gate the brand first, rank winners with anchored Elo',
    href: '/vita-dream-dispatch/eval/',
    summary:
      'A 3-tier evaluation system for AI-generated branded video creatives — deterministic brand/broadcast gates, a position-debiased Bradley-Terry arena pinned to 1500 Floor & 2005 Veo Gold anchors, and failure-to-agent-knob attribution validated on 8 real Vita Dream 9:16 AI renders.',
    artifacts: ['8 Real AI Clips (Veo SFX)', 'Python Eval Harness', 'Anchored Elo Arena'],
  },
  {
    day: 4,
    date: '2026-12-24',
    dateLabel: 'Dec 24, 2026',
    status: 'published',
    option: 'Option A',
    title: 'Triage the defect before you touch the pixels',
    href: '/vita-dream-dispatch/repair/',
    summary:
      'A closed-loop self-correcting creative pipeline over Vita Dream’s /api/mcp: 5 deterministic brand/OCR/safe-zone/WCAG gates, 3-tier repair triage (0-credit luminance-preserving LUT, artifact-anchored surgical edit, constrained regen), and a monotonic regression guard validated across 5 live Solis Botanicals renders (4/5 converged).',
    artifacts: ['5 Live Repair Loops', 'All 3 Repair Tiers', 'Monotonic Guard'],
  },
  {
    day: 5,
    date: '2026-12-25',
    dateLabel: 'Dec 25, 2026',
    status: 'published',
    option: 'Vincom Retail',
    title: 'Win one flagship mall, then automate all 88',
    href: '/vita-dream-dispatch/vincom/',
    summary:
      'Enterprise GTM & expansion playbook for Vincom Retail: land on a 1-mall seasonal localization sprint, lock in weekly retention via scheduled & weather-triggered Routines, then scale across 88 malls in 4 format-tiered workspaces with Tenant Co-Op Viewer seats and Org credit caps.',
    artifacts: ['Deal-Desk Simulator', '4 Dream Blueprints', '88-Mall Governance Map'],
  },
  {
    day: 6,
    date: '2026-12-28',
    dateLabel: 'Dec 28, 2026',
    status: 'scheduled',
  },
];
