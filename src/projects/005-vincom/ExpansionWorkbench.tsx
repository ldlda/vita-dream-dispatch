import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import {
  CREDIT_UNIT_COSTS,
  DREAM_PLANS,
  ROLLOUT_PRESETS,
  type RolloutPreset,
} from './data';

function formatCredits(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

export function ExpansionWorkbench() {
  const [activePreset, setActivePreset] = useState<RolloutPreset['id']>('pilot');
  const [malls, setMalls] = useState<number>(1);
  const [campaignsPerMonth, setCampaignsPerMonth] = useState<number>(6);
  const [tenantCoopRatio, setTenantCoopRatio] = useState<number>(25);
  const [videoMix, setVideoMix] = useState<number>(15);

  const applyPreset = (preset: RolloutPreset) => {
    setActivePreset(preset.id);
    setMalls(preset.malls);
    setCampaignsPerMonth(preset.campaignsPerMonth);
    setTenantCoopRatio(preset.tenantCoopRatio);
    setVideoMix(preset.videoMix);
  };

  const applyPresetById = (id: string) => {
    const found = ROLLOUT_PRESETS.find((p) => p.id === id);
    if (found) applyPreset(found);
  };

  const calc = useMemo(() => {
    const staticAssets = malls * campaignsPerMonth * 8;
    const coopCampaigns = Math.round(malls * campaignsPerMonth * (tenantCoopRatio / 100));
    const coopAssets = coopCampaigns * 4;
    const videoClips = Math.max(1, Math.round(malls * campaignsPerMonth * (videoMix / 100)));

    const staticCredits = staticAssets * CREDIT_UNIT_COSTS.imageVariant;
    const coopCredits = coopAssets * CREDIT_UNIT_COSTS.imageVariant;
    const videoCredits = videoClips * (CREDIT_UNIT_COSTS.videoClip6s + CREDIT_UNIT_COSTS.audioBundle);
    const planningCredits = malls * campaignsPerMonth * CREDIT_UNIT_COSTS.agentPlanning;
    const totalCredits = staticCredits + coopCredits + videoCredits + planningCredits;

    const plan =
      DREAM_PLANS.find((p) => totalCredits <= p.monthlyCredits) ??
      DREAM_PLANS[DREAM_PLANS.length - 1];

    const utilizationPct = Math.min(100, Math.round((totalCredits / plan.monthlyCredits) * 100));

    const admins = malls <= 3 ? 2 : malls <= 15 ? 4 : 8;
    const editors = Math.max(3, Math.round(malls * 1.4));
    const viewers = Math.max(3, malls + Math.round(malls * (tenantCoopRatio / 100) * 2));

    const legacyDays = malls <= 3 ? '10 business days' : malls <= 15 ? '14 business days' : '3+ weeks';
    const dreamTime = malls <= 3 ? '48 hours' : malls <= 15 ? '4 hours (Routine)' : 'Same-day cascade';

    let expansionTrigger =
      'Pilot gate: hit >=30 approved assets with <10% HQ rework -> unlock 12-mall Hanoi/HCMC Pro cluster.';
    if (malls > 3 && malls <= 20) {
      expansionTrigger =
        'Habit gate: wire 3 weekly/weather Routines + sequential HQ sign-off -> expand to 61 Vincom Plaza provincial malls.';
    } else if (malls > 20) {
      expansionTrigger =
        'Ecosystem gate: activate Tenant Co-Op Viewer seats + hash-chained /audit -> warm intro to Vinhomes & GSM.';
    }

    const perMallCap = Math.round((totalCredits / Math.max(1, malls)) * 1.15);

    return {
      totalAssets: staticAssets + coopAssets + videoClips,
      staticCredits,
      coopCredits,
      videoCredits,
      totalCredits,
      plan,
      utilizationPct,
      admins,
      editors,
      viewers,
      legacyDays,
      dreamTime,
      expansionTrigger,
      perMallCap,
    };
  }, [malls, campaignsPerMonth, tenantCoopRatio, videoMix]);

  const staticPct = Math.round((calc.staticCredits / Math.max(1, calc.totalCredits)) * 100);
  const videoPct = Math.round((calc.videoCredits / Math.max(1, calc.totalCredits)) * 100);
  const coopPct = Math.max(0, 100 - staticPct - videoPct);

  return (
    <section className="vc-workbench" aria-label="Vincom Expansion and Credit Simulator">
      <div className="vc-workbench-bar">
        <div className="vc-workbench-title">
          Vincom Retail Deal-Desk Simulator · Land → Habit → 88-Mall Expansion
        </div>

        {/* Mobile shadcn Select */}
        <div className="w-full sm:hidden">
          <Select value={activePreset} onValueChange={applyPresetById}>
            <SelectTrigger className="w-full bg-white" aria-label="Choose rollout preset">
              <SelectValue placeholder="Choose rollout stage" />
            </SelectTrigger>
            <SelectContent position="popper">
              {ROLLOUT_PRESETS.map((preset) => (
                <SelectItem key={preset.id} value={preset.id}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Desktop preset buttons */}
        <div className="hidden sm:flex sm:flex-wrap sm:gap-2">
          {ROLLOUT_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant={activePreset === preset.id ? 'default' : 'outline'}
              onClick={() => applyPreset(preset)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="vc-workbench-grid">
        <div className="vc-controls-pane">
          <div style={{ fontSize: '0.84rem', color: 'var(--vc-muted)', lineHeight: 1.5 }}>
            Model how one flagship mall wedge compounds into an Enterprise Organization across
            Vincom’s 88 malls (48 provinces). Modality costs use verified Vita Dream credit ranges.
          </div>

          <div className="vc-slider-row">
            <div className="vc-slider-head">
              <span className="vc-slider-label">Active Vincom malls</span>
              <span className="vc-slider-val">{malls} / 88 malls</span>
            </div>
            <Slider
              aria-label="Active Vincom malls"
              min={1}
              max={88}
              step={1}
              value={[malls]}
              onValueChange={([v]) => {
                setActivePreset('pilot');
                setMalls(v);
              }}
              className="py-1.5"
            />
          </div>

          <div className="vc-slider-row">
            <div className="vc-slider-head">
              <span className="vc-slider-label">Campaigns per mall / month</span>
              <span className="vc-slider-val">{campaignsPerMonth} / mo</span>
            </div>
            <Slider
              aria-label="Campaigns per mall per month"
              min={2}
              max={12}
              step={1}
              value={[campaignsPerMonth]}
              onValueChange={([v]) => setCampaignsPerMonth(v)}
              className="py-1.5"
            />
          </div>

          <div className="vc-slider-row">
            <div className="vc-slider-head">
              <span className="vc-slider-label">Tenant co-op campaign share</span>
              <span className="vc-slider-val">{tenantCoopRatio}% co-branded</span>
            </div>
            <Slider
              aria-label="Tenant co-op campaign share"
              min={0}
              max={80}
              step={5}
              value={[tenantCoopRatio]}
              onValueChange={([v]) => setTenantCoopRatio(v)}
              className="py-1.5"
            />
          </div>

          <div className="vc-slider-row">
            <div className="vc-slider-head">
              <span className="vc-slider-label">DOOH & 9:16 Reels video mix</span>
              <span className="vc-slider-val">{videoMix}% motion</span>
            </div>
            <Slider
              aria-label="DOOH and 9:16 Reels video mix"
              min={0}
              max={60}
              step={5}
              value={[videoMix]}
              onValueChange={([v]) => setVideoMix(v)}
              className="py-1.5"
            />
          </div>

          <div
            style={{
              borderTop: '1px solid var(--vc-line)',
              paddingTop: '14px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              alignItems: 'center',
              fontSize: '0.82rem',
            }}
          >
            <span style={{ color: 'var(--vc-muted)', fontWeight: 600 }}>RBAC Seats:</span>
            <Badge variant="secondary">{calc.admins} HQ Admins</Badge>
            <Badge variant="secondary">{calc.editors} Mall Editors</Badge>
            <Badge variant="outline">{calc.viewers} Director & Tenant Viewers</Badge>
          </div>
        </div>

        <div className="vc-output-pane">
          <div className="vc-kpi-strip">
            <div className="vc-kpi-box is-primary">
              <div className="vc-kpi-label">Recommended Dream Plan</div>
              <div className="vc-kpi-value">{calc.plan.name}</div>
              <div className="vc-kpi-sub">
                {calc.plan.badge} · {calc.utilizationPct}% utilized
              </div>
            </div>

            <div className="vc-kpi-box">
              <div className="vc-kpi-label">Projected Monthly Credits</div>
              <div className="vc-kpi-value">{formatCredits(calc.totalCredits)}</div>
              <div className="vc-kpi-sub">
                Cap: ~{formatCredits(calc.perMallCap)} cr / mall
              </div>
            </div>

            <div className="vc-kpi-box">
              <div className="vc-kpi-label">Localization Turnaround</div>
              <div className="vc-kpi-value">{calc.dreamTime}</div>
              <div className="vc-kpi-sub">vs. {calc.legacyDays} legacy</div>
            </div>
          </div>

          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '6px',
                fontSize: '0.82rem',
                marginBottom: '6px',
              }}
            >
              <span style={{ fontWeight: 600 }}>
                Credit mix across {calc.totalAssets.toLocaleString()} localized deliverables / month
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--vc-muted)' }}>
                {calc.totalCredits.toLocaleString()} cr
              </span>
            </div>

            <div className="vc-bar-stack" role="img" aria-label="Monthly credit breakdown by modality">
              <div style={{ width: `${staticPct}%`, background: '#141518' }} />
              <div style={{ width: `${videoPct}%`, background: '#9e1b24' }} />
              <div style={{ width: `${coopPct}%`, background: '#8a6d3b' }} />
            </div>

            <div className="vc-legend-row" style={{ marginTop: '8px' }}>
              <span className="vc-legend-item">
                <span className="vc-dot" style={{ background: '#141518' }} />
                Static localization ({formatCredits(calc.staticCredits)} · {staticPct}%)
              </span>
              <span className="vc-legend-item">
                <span className="vc-dot" style={{ background: '#9e1b24' }} />
                DOOH video & audio ({formatCredits(calc.videoCredits)} · {videoPct}%)
              </span>
              <span className="vc-legend-item">
                <span className="vc-dot" style={{ background: '#8a6d3b' }} />
                Tenant co-op kits ({formatCredits(calc.coopCredits)} · {coopPct}%)
              </span>
            </div>
          </div>

          <div className="vc-trigger-callout">
            <strong>Next expansion trigger:</strong> {calc.expansionTrigger}
          </div>

          <div style={{ fontSize: '0.81rem', color: 'var(--vc-muted)', lineHeight: 1.5 }}>
            <strong>Plan rationale:</strong> {calc.plan.note} Credits are pooled at the Organization
            level with hard per-brand and per-member caps so provincial mall coordinators cannot
            overspend HQ’s monthly grant.
          </div>
        </div>
      </div>
    </section>
  );
}
