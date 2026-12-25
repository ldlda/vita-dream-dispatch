export interface RolloutPreset {
  id: 'pilot' | 'cluster' | 'network';
  label: string;
  malls: number;
  campaignsPerMonth: number;
  tenantCoopRatio: number;
  videoMix: number;
}

export interface DreamPlanTier {
  name: string;
  monthlyCredits: number;
  badge: string;
  note: string;
}

export const DREAM_PLANS: DreamPlanTier[] = [
  {
    name: 'Starter',
    monthlyCredits: 500_000,
    badge: '500K cr/mo',
    note: 'Fits a 1–3 mall flagship pilot before procurement commits to a regional rollout.',
  },
  {
    name: 'Pro',
    monthlyCredits: 2_000_000,
    badge: '2M cr/mo',
    note: 'Covers a 10–15 mall Hanoi/HCMC flagship cluster with weekly scheduled Routines.',
  },
  {
    name: 'Advanced',
    monthlyCredits: 5_000_000,
    badge: '5M cr/mo',
    note: 'Supports regional rollouts with mixed static + DOOH/Reels video adaptation.',
  },
  {
    name: 'Enterprise',
    monthlyCredits: 10_000_000,
    badge: '10M+ cr/mo',
    note: 'Full 88-mall Vincom Retail network with per-brand caps, tenant co-op, and Vingroup halo.',
  },
];

// Grounded in verified Vita Dream modality costs (docs/platform/workspace-and-limits.md):
// Image: 150-1,740 cr/img (~650 cr midpoint) | Video: 150-2,500 cr/s (6s clip ~4,800 cr)
// Voiceover: <200 cr/min (~120 cr) | Music: 48-96 cr/track (~72 cr)
export const CREDIT_UNIT_COSTS = {
  imageVariant: 650,
  videoClip6s: 4_800,
  audioBundle: 190,
  agentPlanning: 80,
};

export const ROLLOUT_PRESETS: RolloutPreset[] = [
  {
    id: 'pilot',
    label: 'Phase 1 · 1-Mall Wedge',
    malls: 1,
    campaignsPerMonth: 6,
    tenantCoopRatio: 25,
    videoMix: 15,
  },
  {
    id: 'cluster',
    label: 'Phase 2 · 12-Mall Habit',
    malls: 12,
    campaignsPerMonth: 6,
    tenantCoopRatio: 40,
    videoMix: 25,
  },
  {
    id: 'network',
    label: 'Phase 3 · 88-Mall Network',
    malls: 88,
    campaignsPerMonth: 8,
    tenantCoopRatio: 55,
    videoMix: 30,
  },
];

export interface MonthlyExpansionPoint {
  month: string;
  malls: number;
  staticCreditsK: number;
  videoCreditsK: number;
  coopCreditsK: number;
}

export const EXPANSION_CURVE: MonthlyExpansionPoint[] = [
  { month: 'M1', malls: 1, staticCreditsK: 140, videoCreditsK: 40, coopCreditsK: 20 },
  { month: 'M2', malls: 6, staticCreditsK: 520, videoCreditsK: 180, coopCreditsK: 140 },
  { month: 'M3', malls: 12, staticCreditsK: 1080, videoCreditsK: 420, coopCreditsK: 360 },
  { month: 'M4', malls: 24, staticCreditsK: 1920, videoCreditsK: 860, coopCreditsK: 720 },
  { month: 'M6', malls: 45, staticCreditsK: 3150, videoCreditsK: 1620, coopCreditsK: 1380 },
  { month: 'M9', malls: 72, staticCreditsK: 4680, videoCreditsK: 2640, coopCreditsK: 2280 },
  { month: 'M12', malls: 88, staticCreditsK: 5720, videoCreditsK: 3520, coopCreditsK: 3160 },
];
