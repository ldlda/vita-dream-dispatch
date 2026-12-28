export interface LeakAuditRow {
  surface: string;
  currentBehavior: string;
  whereItLeaks: string;
  productPullFix: string;
}

export interface BrandImportPreset {
  id: string;
  name: string;
  domain: string;
  category: string;
  palette: string[];
  tone: string;
  extractedAssets: string[];
  firstDeliverable: string;
  creditsUsed: number;
}

export interface ReviewComment {
  id: string;
  timecode: string;
  author: string;
  role: string;
  text: string;
  resolved?: boolean;
}

export const BRAND_IMPORT_PRESETS: BrandImportPreset[] = [
  {
    id: 'kova',
    name: 'Kova Roastery',
    domain: 'kovaroastery.vn',
    category: 'Specialty Coffee · FMCG',
    palette: ['#1C1917', '#B45309', '#F5EFE6'],
    tone: 'Direct, sensory, Saigon craft roaster — zero corporate filler',
    extractedAssets: ['kova-wordmark.svg', 'cold-brew-can-hero.png', 'tet-gift-box.jpg', 'BeVietnamPro-Bold.ttf'],
    firstDeliverable: '15s 9:16 Tet Cold Brew Launch Spot (Veo 3.1 + Vietnamese VO)',
    creditsUsed: 18400,
  },
  {
    id: 'mira',
    name: 'Mira Activewear',
    domain: 'miraactive.co',
    category: 'D2C Apparel',
    palette: ['#0F172A', '#0D9488', '#F1F5F9'],
    tone: 'Crisp, athletic, movement-first — short kinetic captions',
    extractedAssets: ['mira-monogram.svg', 'studio-leggings-pack.png', 'lookbook-ss26.pdf'],
    firstDeliverable: '15s 9:16 Drop Teaser + 3 Paid Social Stills',
    creditsUsed: 16200,
  },
  {
    id: 'anbinh',
    name: 'An Binh EV Mobility',
    domain: 'anbinhev.vn',
    category: 'Enterprise · Automotive',
    palette: ['#0B5FFF', '#111827', '#E2E8F0'],
    tone: 'Confident, specs-led, compliant with legal disclaimer bar',
    extractedAssets: ['anbinh-lockup.svg', 'scooter-render-3d.glb', 'brand-manual-2026.pdf'],
    firstDeliverable: '15s 16:9 Dealer Showroom Reel + Legal Footer Lock',
    creditsUsed: 21500,
  },
];

export const REVIEW_COMMENTS: ReviewComment[] = [
  {
    id: 'c1',
    timecode: '00:03',
    author: 'Minh Anh',
    role: 'Client Brand Lead (Guest)',
    text: 'Ice pour shot looks great. Can we brighten the amber label highlight by 10%?',
  },
  {
    id: 'c2',
    timecode: '00:09',
    author: 'Tuan Kiet',
    role: 'Legal / Compliance (Guest)',
    text: 'Keep the net-weight line legible on 9:16 safe-zone; otherwise clear to ship.',
    resolved: true,
  },
  {
    id: 'c3',
    timecode: '00:13',
    author: 'Minh Anh',
    role: 'Client Brand Lead (Guest)',
    text: 'Approved for TikTok + Reels once label brightness is nudged. Send me the pack!',
  },
];

export interface CalibrationPhase {
  phase: string;
  window: string;
  referrerGrant: string;
  refereeGrant: string;
  trigger: string;
  whyCalibrate: string;
}

export const CALIBRATION_PHASES: CalibrationPhase[] = [
  {
    phase: 'Phase 1 · Seed',
    window: 'Months 1–3',
    referrerGrant: '+100,000 cr',
    refereeGrant: '+150,000 cr',
    trigger: 'Referee completes 1st on-brand render via intent handoff',
    whyCalibrate: 'Overshoot generosity early so agencies & power users build the reflex of sharing live links.',
  },
  {
    phase: 'Phase 2 · Team Pull',
    window: 'Months 4–9',
    referrerGrant: '+150,000 cr',
    refereeGrant: '+150,000 cr',
    trigger: '2+ seats active in referee org + 1st approved asset',
    whyCalibrate: 'Tighten the gate from solo render to team approval once organic volume grows—kills credit farming.',
  },
  {
    phase: 'Phase 3 · Margin-Tuned',
    window: 'Month 10+',
    referrerGrant: '10% of referee 1st paid pack (cap 500k)',
    refereeGrant: '+100,000 cr (30-day expiry)',
    trigger: 'Verified corporate domain or agency Brand Handoff',
    whyCalibrate: 'Tie payout to real org LTV and expiring grants so sharers keep sharing without eroding unit margin.',
  },
];

export interface SimulatorParams {
  sharesPerTeamPerMonth: number;
  externalReviewersPerShare: number;
  remixClickRate: number; // percent 0..60
  autoImportActivationRate: number; // percent 0..90
  handoffTeamConversion: number; // percent 0..50
}

export const DEFAULT_SIM_PARAMS: SimulatorParams = {
  sharesPerTeamPerMonth: 6,
  externalReviewersPerShare: 2.2,
  remixClickRate: 22,
  autoImportActivationRate: 62,
  handoffTeamConversion: 28,
};

export interface GrowthPoint {
  month: string;
  currentTeams: number;
  productPullTeams: number;
}

export function computeLoopMetrics(p: SimulatorParams) {
  // Effective viral coefficient K for the proposed Product-Pull loop:
  // Each active team shares artifacts externally -> reaches external reviewers ->
  // fraction clicks "Run on my brand" -> fraction activates via 60s Brand Auto-Import ->
  // fraction converts into a multi-seat retained team (via workspace handoff / team invite).
  const monthlyReach = p.sharesPerTeamPerMonth * p.externalReviewersPerShare;
  const remixSignupsPerTeam = monthlyReach * (p.remixClickRate / 100);
  const activatedCreators = remixSignupsPerTeam * (p.autoImportActivationRate / 100);
  const retainedTeamsPerTeam = activatedCreators * (p.handoffTeamConversion / 100);

  // Baseline (Today's Dream: TikTok 50k bounty + static share link + cold blank workspace)
  const baselineK = 0.14;
  const baselineD30Retention = 14; // %
  const proposedK = Number(retainedTeamsPerTeam.toFixed(2));
  const proposedD30Retention = Math.min(
    72,
    Math.round(22 + p.autoImportActivationRate * 0.42 + p.handoffTeamConversion * 0.35),
  );

  // 12-month compounding cohort simulation starting from 100 active teams
  const series: GrowthPoint[] = [];
  let cur = 100;
  let prop = 100;
  const curRetentionFactor = 0.84; // monthly team retention today
  const propRetentionFactor = 0.88 + (proposedD30Retention / 100) * 0.08;

  for (let m = 1; m <= 12; m++) {
    series.push({
      month: `M${m}`,
      currentTeams: Math.round(cur),
      productPullTeams: Math.round(prop),
    });
    // Cap runaway compounding for readable chart while preserving real divergence
    cur = Math.max(20, cur * curRetentionFactor + cur * baselineK);
    prop = Math.min(12000, prop * Math.min(0.96, propRetentionFactor) + prop * (proposedK * 0.32));
  }

  return {
    monthlyReach: Number(monthlyReach.toFixed(1)),
    activatedCreators: Number(activatedCreators.toFixed(2)),
    proposedK,
    baselineK,
    baselineD30Retention,
    proposedD30Retention,
    month12Current: series[series.length - 1].currentTeams,
    month12Proposed: series[series.length - 1].productPullTeams,
    series,
  };
}
