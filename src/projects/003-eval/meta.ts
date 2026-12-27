import type { HubEntry } from '@/data/entries';

export const meta: HubEntry = {
  order: 3,
  day: 3,
  badge: 'Day 3',
  kind: 'challenge',
  date: '2026-12-23',
  dateLabel: 'Dec 23, 2026',
  status: 'published',
  option: 'Open Brief',
  title: 'Gate the brand first, rank winners with anchored Elo',
  href: '/vita-dream-dispatch/eval/',
  summary:
    'A 3-tier evaluation system for AI-generated branded video creatives — deterministic brand/broadcast gates, a position-debiased Bradley-Terry arena pinned to 1500 Floor & 2005 Veo Gold anchors, and failure-to-agent-knob attribution validated on 8 real Vita Dream 9:16 AI renders.',
  artifacts: ['8 Real AI Clips (Veo SFX)', 'Python Eval Harness', 'Anchored Elo Arena'],
};
