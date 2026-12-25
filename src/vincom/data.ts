export interface RolloutPreset {
  id: 'pilot' | 'cluster' | 'network';
  label: string;
  timeframe: string;
  malls: number;
  campaignsPerMonth: number;
  tenantCoopRatio: number; // 0-100%
  videoMix: number; // 0-100%
  headline: string;
  summary: string;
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
// Image: 150-1,740 cr/img (midpoint ~650 cr for localized variants)
// Video: 150-2,500 cr/sec (avg 6s DOOH/Reel clip at ~800 cr/s = 4,800 cr/clip)
// Voiceover: <200 cr/min (~120 cr/spot) | Music: 48-96 cr/track (~72 cr)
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
    timeframe: 'Days 1–30',
    malls: 1,
    campaignsPerMonth: 6,
    tenantCoopRatio: 25,
    videoMix: 15,
    headline: 'Prove 48-hour campaign localization at one flagship Mega Mall',
    summary:
      'Start at Vincom Mega Mall Royal City or Grand Park on a single seasonal sprint (Tet or Black Friday). Bypass 9-month enterprise procurement.',
  },
  {
    id: 'cluster',
    label: 'Phase 2 · 12-Mall Habit',
    timeframe: 'Days 31–90',
    malls: 12,
    campaignsPerMonth: 6,
    tenantCoopRatio: 40,
    videoMix: 25,
    headline: 'Lock in weekly Routines across Hanoi & HCMC flagship clusters',
    summary:
      'Graduate from chat prompts to scheduled Weekend Footfall Routines, weather-triggered indoor promos, and sequential HQ sign-off.',
  },
  {
    id: 'network',
    label: 'Phase 3 · 88-Mall Network',
    timeframe: 'Months 4–12',
    malls: 88,
    campaignsPerMonth: 8,
    tenantCoopRatio: 55,
    videoMix: 30,
    headline: 'Standardize all 4 retail formats + monetize Tenant Co-Op',
    summary:
      '4 format-tiered Brands under one Org credit pool with per-mall caps, anchor tenants as Viewer approvers, and Vinhomes/GSM cross-sell.',
  },
];

export interface VincomFormatTier {
  format: string;
  count: number;
  positioning: string;
  dreamWorkspace: string;
  primaryChannels: string;
}

export const VINCOM_FORMATS: VincomFormatTier[] = [
  {
    format: 'Vincom Center',
    count: 6,
    positioning: 'CBD luxury & flagship retail (Dong Khoi, Ba Trieu, Metropolis)',
    dreamWorkspace: 'Brand #1 · Luxury Guidelines + strict serif/editorial Playbook',
    primaryChannels: 'High-res LED atrium, VIP Zalo OA, luxury tenant lookbooks',
  },
  {
    format: 'Vincom Mega Mall',
    count: 7,
    positioning: 'Destination townships (Royal City, Times City, Ocean City, Smart City, Grand Park)',
    dreamWorkspace: 'Brand #2 · Event & Family Playbook + 9:16 Reels video templates',
    primaryChannels: 'Mega facade DOOH, weekend festival kits, cinema/F&B bundles',
  },
  {
    format: 'Vincom Plaza',
    count: 61,
    positioning: 'Provincial anchors across 48 cities — highest localization volume',
    dreamWorkspace: 'Brand #3 · Locked Localization Workflow (Ask -> Repeat -> Approval)',
    primaryChannels: 'Local Facebook pages, elevator LCDs, regional holiday standees',
  },
  {
    format: 'Vincom+',
    count: 14,
    positioning: 'Neighborhood convenience hubs with lean local staffing',
    dreamWorkspace: 'Brand #4 · Zero-design-skill Routine packs (scheduled weekly)',
    primaryChannels: 'In-mall posters, Zalo local promos, WinMart/F&B cross-coupons',
  },
];

export interface PlaybookPhase {
  id: 'wedge' | 'habit' | 'expand';
  phase: string;
  window: string;
  title: string;
  buyer: string;
  goal: string;
  dreamStack: string[];
  retentionHook: string;
  exitGate: string;
  commercialMove: string;
}

export const PLAYBOOK_PHASES: PlaybookPhase[] = [
  {
    id: 'wedge',
    phase: 'Phase 1',
    window: 'Days 1–30',
    title: 'Land on one seasonal bottleneck, not a platform pitch',
    buyer: 'HQ Brand Operations Manager + Flagship Mega Mall Marketing Lead',
    goal: 'Take 1 agency Master KV and ship 40 localized mall + tenant assets in 48 hours instead of 10 business days.',
    dreamStack: [
      'Brand Guidelines (60k char limit) loaded with Vincom Mega Mall palette, typography & safe-zone rules',
      'Brand Assets holding master PSD / .fig / .ttf fonts (up to 500 MP / 2 GB) so local staff never touch raw files',
      '1 reusable Playbook (SKILL.md) encoding LED, standee, Zalo OA & 9:16 Reels layout rules',
      '1 Workflow DAG: Ask (mall, dates, tenant offer) -> Repeat (formats) -> Image -> Approval -> Finalize',
    ],
    retentionHook:
      'Side-by-side bake-off during a live retail peak: measure HQ rejection rounds (target: 3+ rounds down to 0–1) and hours saved per coordinator.',
    exitGate:
      'Pilot mall publishes >=30 approved campaign assets with <10% HQ rework and signs off on 12-mall regional cluster budget.',
    commercialMove: 'Welcome 100K grant -> Starter (500K cr/mo) paid pilot with zero IT integration required.',
  },
  {
    id: 'habit',
    phase: 'Phase 2',
    window: 'Days 31–90',
    title: 'Turn one-off prompting into weekly automated Routines',
    buyer: 'Regional Marketing Directors (North & South) + Creative Ops Lead',
    goal: 'Make Dream the Monday-morning operating system for 12 flagship malls so usage survives after the seasonal spike.',
    dreamStack: [
      'Scheduled Routine (Wed 09:00): generates Weekend Footfall Packs for all 12 malls automatically',
      'Data-Change Routine (Open-Meteo poll): triggers Rainy-Day Cinema + Indoor F&B bundles when rain hits HCMC/Hanoi',
      'Sequential Approval Queue (One after another): Local Editor -> HQ Brand Admin -> Mall Director (Viewer)',
      'Gallery + Tags replacing chaotic Zalo/Drive folders as the single source of approved mall creative',
    ],
    retentionHook:
      'Routines deliver ready-to-approve weekend packs into each Mall Director’s inbox every Wednesday. Switching away means going back to manual resizing.',
    exitGate:
      '80%+ weekly active mall teams across the 12-mall cluster and 3+ live Routines running without HQ hand-holding.',
    commercialMove: 'Upgrade to Pro (2M cr/mo) -> Advanced (5M cr/mo) with per-mall credit caps enabled.',
  },
  {
    id: 'expand',
    phase: 'Phase 3',
    window: 'Months 4–12',
    title: 'Roll out all 88 malls, monetize tenants, and cross-sell Vingroup',
    buyer: 'Vincom Retail CMO, Procurement & Vingroup Digital Transformation',
    goal: 'Scale across all 48 provinces while adding new credit-consuming modalities (DOOH video, voiceover, paid social) and tenant co-op seats.',
    dreamStack: [
      '4 format-tiered Brand workspaces under 1 Org credit pool with per-brand and per-member spend caps',
      'Tenant Co-Op Portal: anchor tenants (Uniqlo, CGV, Haidilao, Highlands) invited as Viewer approvers on co-branded promos',
      'Facebook Ads & TikTok Ads Connectors with default Off, not running HITL spend guardrails',
      'Hash-chained /audit ledger + Content Safety thresholds satisfying Vingroup corporate compliance',
    ],
    retentionHook:
      'Multi-year brand memory in Gallery + Brand Assets + 10+ institutional Playbooks + tenant co-op revenue loop that makes Dream self-funding.',
    exitGate:
      'Enterprise contract (10M+ cr/mo) + warm intro from Vincom Retail CMO to Vinhomes (co-located townships) and GSM (mall pickup co-promos).',
    commercialMove: 'Enterprise Org (10M+ cr/mo) + annual committed volume + sister-brand land motions.',
  },
];

export interface WorkflowBlueprint {
  id: string;
  trigger: string;
  cadence: string;
  vincomJob: string;
  dreamSurface: string;
  roles: string;
  creditEstimate: string;
  caveat: string;
  steps: string[];
}

export const WORKFLOW_BLUEPRINTS: WorkflowBlueprint[] = [
  {
    id: 'seasonal-cascade',
    trigger: 'HQ Master KV drops (Tet, 8/3, Black Friday, Christmas)',
    cadence: '8–10 major peaks / year',
    vincomJob: 'Adapt 1 agency Master KV across 88 malls × 8 placements without breaking logo safe zones or Vietnamese diacritics.',
    dreamSurface: 'Workflow DAG (Ask -> Repeat -> Image -> Approval -> Finalize)',
    roles: 'HQ Admin builds DAG · Local Editors run with Ask inputs · Mall Directors approve as Viewers',
    creditEstimate: '~5,200 cr per mall pack (8 localized variants)',
    caveat:
      'Verified Dream gotcha: Workflows do NOT auto-inject Brand Guidelines. Explicitly pin @Brand guidelines (whole document) on every Image/Write node in the HQ template.',
    steps: [
      'HQ uploads master PSD/PNG to Brand Assets (up to 500 MP preserved)',
      'Local Editor fills Ask form: mall name, promo dates, participating tenants, required aspect ratios',
      'Repeat node fans out 8 placements with @Brand guidelines + vincom-localization Playbook pinned',
      'Sequential Approval pauses run: HQ Brand Ops -> Mall Director -> Finalize to Gallery',
    ],
  },
  {
    id: 'rainy-day-footfall',
    trigger: 'Data-Change Routine polls Open-Meteo JSON every 30 min',
    cadence: 'Event-driven (monsoon & weekend spikes)',
    vincomJob: 'When heavy rain hits Hanoi or HCMC on a weekend, push indoor dining + CGV cinema + underground parking promos within 15 minutes.',
    dreamSurface: 'Routine (When data changes) + Facebook/Zalo creative draft',
    roles: 'Regional Admin owns Routine · Local Editor approves publish payload (HITL)',
    creditEstimate: '~2,600 cr per triggered city bundle',
    caveat:
      'Verified Dream gotcha: Data-change Routines enforce a >=60 min cooldown and max 20 active Routines per brand — group malls by city weather zone (Hanoi, HCMC, Da Nang, Hai Phong) instead of 1 routine per mall.',
    steps: [
      'Routine polls Open-Meteo precipitation threshold for HCMC/Hanoi districts',
      'Cold-start brief loads rainy-day-indoor Playbook + F&B/Cinema tenant vouchers',
      'Generates 4:5 Facebook post + 9:16 Story + Zalo OA banner',
      'Ad Connector drafts campaign as Off, not running — Local Editor clicks Approve to activate spend',
    ],
  },
  {
    id: 'tenant-coop',
    trigger: 'Webhook Routine from Vincom Tenant Portal / CRM',
    cadence: 'Continuous (new store openings & brand-day co-promos)',
    vincomJob: 'Co-brand grand openings and mall-exclusive deals with anchor tenants while keeping both brand books intact.',
    dreamSurface: 'Routine Webhook (Bearer / X-PAM-Secret + Idempotency-Key) + Viewer Approval',
    roles: 'Tenant Brand Manager invited as Viewer (can comment & approve, zero spend risk)',
    creditEstimate: '~3,250 cr per co-op kit (5 formats)',
    caveat:
      'Verified Dream gotcha: Routine webhooks rate-limit at 1 run / 10 min per routine and Cloudflare WAF blocks default Python-urllib User-Agents. Pass a custom User-Agent + Idempotency-Key.',
    steps: [
      'Tenant submits offer + logo via Vincom portal -> POST webhook with Idempotency-Key',
      'Dream runs tenant-cobrand Playbook balancing Vincom crimson header + tenant hero product',
      'Sequential Approval routes to Tenant Viewer first, then Vincom Mall Manager',
      'Approved kit exports with public expiring share link for mall LED + tenant social',
    ],
  },
  {
    id: 'dooh-reels',
    trigger: 'Monthly festival & mega-sale motion push',
    cadence: 'Monthly across Center & Mega Mall clusters',
    vincomJob: 'Convert static campaign KVs into 6-second vertical atrium LED loops and TikTok Reels with Vietnamese voiceover.',
    dreamSurface: 'Workflow (Image -> Video + Voiceover + Music -> Approval)',
    roles: 'HQ Creative Ops (Admin) locks allowed video models via /settings?tab=models',
    creditEstimate: '~5,000 cr per 6s clip + VO/music (main ARPU expansion driver)',
    caveat:
      'Verified Dream gotcha: Model policy (/model-policy) lets HQ pin native-audio video models (e.g., Veo 3.1 Lite) and block runaway high-cost models for local mall teams.',
    steps: [
      'Select approved static KV from Gallery as first-frame anchor',
      'Generate 6s 9:16 motion clip + <200 cr/min Vietnamese VO + 72 cr background track',
      'Review inside Approval queue alongside static formats before atrium LED upload',
      'Archive superseded cuts via unkeep without losing audit history',
    ],
  },
];

export interface MonthlyExpansionPoint {
  month: string;
  phase: string;
  malls: number;
  staticCreditsK: number;
  videoCreditsK: number;
  coopCreditsK: number;
  totalCreditsK: number;
}

export const EXPANSION_CURVE: MonthlyExpansionPoint[] = [
  { month: 'M1', phase: 'Wedge', malls: 1, staticCreditsK: 140, videoCreditsK: 40, coopCreditsK: 20, totalCreditsK: 200 },
  { month: 'M2', phase: 'Habit', malls: 6, staticCreditsK: 520, videoCreditsK: 180, coopCreditsK: 140, totalCreditsK: 840 },
  { month: 'M3', phase: 'Habit', malls: 12, staticCreditsK: 1080, videoCreditsK: 420, coopCreditsK: 360, totalCreditsK: 1860 },
  { month: 'M4', phase: 'Expand', malls: 24, staticCreditsK: 1920, videoCreditsK: 860, coopCreditsK: 720, totalCreditsK: 3500 },
  { month: 'M6', phase: 'Expand', malls: 45, staticCreditsK: 3150, videoCreditsK: 1620, coopCreditsK: 1380, totalCreditsK: 6150 },
  { month: 'M9', phase: 'Expand', malls: 72, staticCreditsK: 4680, videoCreditsK: 2640, coopCreditsK: 2280, totalCreditsK: 9600 },
  { month: 'M12', phase: 'Network', malls: 88, staticCreditsK: 5720, videoCreditsK: 3520, coopCreditsK: 3160, totalCreditsK: 12400 },
];

export interface ObjectionItem {
  id: string;
  stakeholder: string;
  objection: string;
  rootFear: string;
  rebuttal: string;
  dreamProof: string;
}

export const OBJECTIONS: ObjectionItem[] = [
  {
    id: 'canva',
    stakeholder: 'HQ Marketing Lead',
    objection: '“Our local mall coordinators already resize templates in Canva.”',
    rootFear: 'Paying for overlapping seat licenses while staff still fall back to Canva.',
    rebuttal:
      'Keep Canva or agencies for bespoke one-offs. Dream owns the 88-mall localization cascade, scheduled weekly Routines, and sequential HQ sign-off that Canva templates cannot run autonomously — and Dream even connects to Canva via its built-in Connector.',
    dreamProof: 'Workflow DAG Repeat node + scheduled Routines + Canvas Editor layer tweaks.',
  },
  {
    id: 'budget',
    stakeholder: 'Vingroup Procurement & Finance',
    objection: '“If 88 mall teams get AI video tools, they’ll burn our monthly credit pool in week one.”',
    rootFear: 'Uncapped usage-based spend and surprise overages across provincial branches.',
    rebuttal:
      'Dream’s single Organization credit pool supports hard per-brand and per-member caps, plus Admin model policies (/model-policy) that restrict provincial teams to cost-efficient image models while reserving video credits for Center & Mega Mall teams.',
    dreamProof: 'Org credit pool + per-brand/per-member caps + 48-model router toggles.',
  },
  {
    id: 'brand-risk',
    stakeholder: 'Corporate Brand & Legal',
    objection: '“What stops a provincial coordinator from publishing an unapproved promo or leaking spend?”',
    rootFear: 'Public brand embarrassment or unauthorized Meta/TikTok ad spend.',
    rebuttal:
      'Role separation is hard-enforced: local staff are Editors (cannot touch Brand Guidelines or Content Safety). External ad connectors default every new campaign to Off, not running until an explicit human Approve click — and every governance action is logged in a hash-chained /audit trail.',
    dreamProof: 'Viewer/Editor/Admin RBAC + Content Safety + Off-by-default ad HITL + /audit.',
  },
  {
    id: 'churn',
    stakeholder: 'Vita Dream Sales / CS (Internal Risk)',
    objection: '“What if Vincom runs one big Tet sprint on Dream and goes quiet in March?”',
    rootFear: 'Post-campaign usage cliff — the #1 killer of creative AI SaaS.',
    rebuttal:
      'Never declare victory after a seasonal campaign. By Day 45, wire at least 3 recurring Routines (Wednesday Weekend Pack, Weather-triggered F&B/Cinema push, Tenant Grand Opening webhook) so Dream delivers ready-to-approve drafts every week without anyone remembering to open a chat.',
    dreamProof: 'Routines (schedule + data-change + webhook) + Gallery institutional memory.',
  },
];
