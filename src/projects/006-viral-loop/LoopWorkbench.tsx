import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRightLeft,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  Globe,
  MessageSquare,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BRAND_IMPORT_PRESETS,
  computeLoopMetrics,
  DEFAULT_SIM_PARAMS,
  REVIEW_COMMENTS,
  type SimulatorParams,
} from './data';

type SurfaceKey = 'review' | 'import' | 'handoff';

const SURFACE_OPTIONS: {
  value: SurfaceKey;
  step: string;
  label: string;
  caption: string;
}[] = [
  {
    value: 'review',
    step: '01',
    label: 'Live Review & Referral Link',
    caption:
      'Outsiders comment, approve, or click a live edit before login—state persists in a server-side intent_id.',
  },
  {
    value: 'import',
    step: '02',
    label: '60-Second Brand Auto-Import',
    caption:
      'One URL or Brandbook PDF hydrates Guidelines + Assets and renders their first cut on the 100k Welcome Grant.',
  },
  {
    value: 'handoff',
    step: '03',
    label: 'Agency-to-Client Handoff',
    caption:
      'Client org claims a pre-warmed Brand Workspace; both sides unlock +150k credits after the first team approval.',
  },
];

export function LoopPrototype() {
  const [surface, setSurface] = useState<SurfaceKey>('review');

  // Review Room state
  const [activeCommentId, setActiveCommentId] = useState<string>(REVIEW_COMMENTS[0].id);
  const [guestApproved, setGuestApproved] = useState<boolean>(false);
  const [capturedIntent, setCapturedIntent] = useState<string | null>(null);

  // Brand Auto-Import state
  const [presetId, setPresetId] = useState<string>(BRAND_IMPORT_PRESETS[0].id);
  const [generatedIds, setGeneratedIds] = useState<Record<string, boolean>>({});

  // Workspace Handoff state
  const [claimedWorkspace, setClaimedWorkspace] = useState<boolean>(false);
  const [firstApprovalDone, setFirstApprovalDone] = useState<boolean>(false);

  const activePreset =
    BRAND_IMPORT_PRESETS.find((b) => b.id === presetId) ?? BRAND_IMPORT_PRESETS[0];
  const activeComment =
    REVIEW_COMMENTS.find((c) => c.id === activeCommentId) ?? REVIEW_COMMENTS[0];
  const hasGenerated = Boolean(generatedIds[activePreset.id]);

  return (
    <section
      id="workbench"
      aria-label="Interactive 3-stage product-pull prototype"
      className="vl-stage-grid"
    >
      {/* LEFT: Clean interactive browser-framed product surface */}
      <div className="flex flex-col rounded-xl border border-[var(--vl-border)] bg-[var(--vl-surface)] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vl-border)] bg-[var(--vl-surface-subtle)] px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--vl-accent)] shrink-0" />
            <span className="vl-mono text-xs text-[var(--vl-muted)] truncate">
              {surface === 'review' && 'dream.vita.day/share/kova-tet-spot-v3'}
              {surface === 'import' && 'dream.vita.day/start?intent=intent_9f2a&ref=mekong'}
              {surface === 'handoff' && 'dream.vita.day/brands/kova/handoff'}
            </span>
          </div>
          <Badge variant="outline" className="bg-white text-[11px] font-medium text-[var(--vl-muted)]">
            {surface === 'review' && 'Zero-login guest surface'}
            {surface === 'import' && 'Intent preserved across auth'}
            {surface === 'handoff' && 'Multi-seat B2B landing'}
          </Badge>
        </div>

        <div className="p-4 sm:p-5 flex-1 flex flex-col">
          {/* Mobile stage selector (<640px) */}
          <div className="sm:hidden mb-4">
            <Select value={surface} onValueChange={(v) => setSurface(v as SurfaceKey)}>
              <SelectTrigger className="w-full bg-[var(--vl-paper)]">
                <SelectValue placeholder="Choose loop stage" />
              </SelectTrigger>
              <SelectContent>
                {SURFACE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.step}. {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Tabs
            value={surface}
            onValueChange={(v) => setSurface(v as SurfaceKey)}
            className="flex-1 flex flex-col"
          >
            <TabsList className="hidden sm:grid sm:grid-cols-3 w-full mb-4 p-1 bg-[var(--vl-surface-subtle)]">
              {SURFACE_OPTIONS.map((opt) => (
                <TabsTrigger
                  key={opt.value}
                  value={opt.value}
                  className="py-1.5 text-xs font-medium data-[state=active]:bg-white data-[state=active]:text-[var(--vl-ink)]"
                >
                  {opt.step}. {opt.label.split(' ')[0]} {opt.label.split(' ')[1]}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* STAGE 1: LIVE REVIEW & REFERRAL ROOM */}
            <TabsContent value="review" className="mt-0 flex-1 flex flex-col gap-4">
              <div className="rounded-lg border border-slate-800 bg-[#0f172a] text-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 mb-3">
                  <span className="font-medium text-white">
                    Kova Roastery · Tet Cold Brew (15s · 9:16)
                  </span>
                  <span className="vl-mono text-slate-400">Sent by Mekong Frame Studio</span>
                </div>

                <div className="relative rounded-md bg-gradient-to-br from-slate-800 via-stone-900 to-amber-950/75 p-4 border border-white/10">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="vl-mono text-[11px] text-amber-300 mb-1">
                        Frame {activeComment.timecode} / 00:15
                      </div>
                      <p className="text-sm font-medium text-white m-0">
                        {activeComment.author} · {activeComment.role}
                      </p>
                      <p className="text-xs text-slate-200 mt-1 mb-0 leading-relaxed">
                        {activeComment.text}
                      </p>
                    </div>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                      <Play className="h-4 w-4 text-white fill-white" />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {REVIEW_COMMENTS.map((c) => {
                      const active = c.id === activeComment.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setActiveCommentId(c.id)}
                          className={`vl-mono flex items-center gap-1 rounded px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--vl-accent)] text-white'
                              : 'bg-white/10 text-slate-200 hover:bg-white/20'
                          }`}
                        >
                          <MessageSquare className="h-3 w-3" />
                          {c.timecode}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/10">
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    {guestApproved ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        <span className="text-emerald-300 font-medium">
                          Approved by guest · logged to Brand Audit
                        </span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-4 w-4 text-amber-300" />
                        <span>Waiting on client sign-off (no workspace seat required)</span>
                      </>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant={guestApproved ? 'secondary' : 'default'}
                    onClick={() => setGuestApproved((v) => !v)}
                    className="h-7 text-xs cursor-pointer"
                  >
                    {guestApproved ? 'Reopen review' : 'Approve cut'}
                  </Button>
                </div>
              </div>

              {/* Interactive Lazy-Auth Intent Capture */}
              {capturedIntent ? (
                <div className="mt-auto rounded-lg border border-[var(--vl-accent)] bg-[var(--vl-accent-soft)] p-3.5 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--vl-ink)]">
                      Intent saved (intent_9f2a) · Continue to run immediately
                    </span>
                    <button
                      type="button"
                      onClick={() => setCapturedIntent(null)}
                      className="text-[11px] text-[var(--vl-muted)] hover:text-[var(--vl-ink)] cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                  <div className="vl-mono rounded bg-white/90 px-2.5 py-1.5 text-[11px] text-[var(--vl-ink)] border border-[var(--vl-border)]">
                    Action queued: &ldquo;{capturedIntent}&rdquo; · Ref bonus: +150k cr for you &amp; Mekong Frame
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--vl-muted)]">
                      Unlike /about&apos;s current prompt box, your state survives OAuth and auto-executes.
                    </span>
                    <Button
                      size="sm"
                      onClick={() => {
                        setCapturedIntent(null);
                        setSurface('import');
                      }}
                      className="h-7 text-xs cursor-pointer"
                    >
                      Sign in &amp; run action
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--vl-accent)]/25 bg-[var(--vl-accent-soft)] p-3.5">
                  <div className="text-xs">
                    <div className="font-semibold text-[var(--vl-ink)]">
                      Try an action — see how Dream works, then carry it into login
                    </div>
                    <div className="text-[var(--vl-muted)]">
                      4-step Product Launch Video workflow · Both sides earn calibrated credits.
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setCapturedIntent('Nudge amber label highlight +10% on frame 00:03')
                      }
                      className="h-8 bg-white text-xs cursor-pointer"
                    >
                      Nudge lighting +10%
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        setCapturedIntent('Fork 4-step Product Launch Video onto my brand')
                      }
                      className="h-8 text-xs cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                      Run on my brand
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* STAGE 2: 60s BRAND AUTO-IMPORT */}
            <TabsContent value="import" className="mt-0 flex-1 flex flex-col gap-3.5">
              <div className="flex flex-wrap gap-2">
                {BRAND_IMPORT_PRESETS.map((preset) => {
                  const selected = preset.id === activePreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPresetId(preset.id)}
                      className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--vl-accent)] bg-[var(--vl-accent-soft)] text-[var(--vl-ink)]'
                          : 'border-[var(--vl-border)] bg-white text-[var(--vl-muted)] hover:text-[var(--vl-ink)]'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      {preset.domain}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-[var(--vl-border)] bg-[var(--vl-paper)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="vl-display text-sm font-bold text-[var(--vl-ink)]">
                      {activePreset.name}
                    </div>
                    <div className="text-xs text-[var(--vl-muted)]">{activePreset.category}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {activePreset.palette.map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        className="h-5 w-5 rounded border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="text-xs">
                  <span className="font-medium text-[var(--vl-ink)]">Extracted voice: </span>
                  <span className="text-[var(--vl-muted)]">{activePreset.tone}</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activePreset.extractedAssets.map((file) => (
                    <span
                      key={file}
                      className="vl-mono rounded border border-[var(--vl-border)] bg-white px-2 py-0.5 text-[11px] text-[var(--vl-ink)]"
                    >
                      {file}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--vl-border)]">
                  <div className="text-xs">
                    <div className="font-medium text-[var(--vl-ink)]">
                      {activePreset.firstDeliverable}
                    </div>
                    <div className="vl-mono text-[11px] text-[var(--vl-muted)]">
                      {hasGenerated
                        ? `Rendered · ${(100000 - activePreset.creditsUsed).toLocaleString()} / 100,000 welcome credits left`
                        : `Est. ${activePreset.creditsUsed.toLocaleString()} cr from 100,000 Welcome Grant`}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={hasGenerated ? 'secondary' : 'default'}
                    onClick={() =>
                      setGeneratedIds((prev) => ({ ...prev, [activePreset.id]: true }))
                    }
                    className="h-8 text-xs cursor-pointer"
                  >
                    {hasGenerated ? (
                      <>
                        <Check className="h-3.5 w-3.5 mr-1" />
                        First video ready
                      </>
                    ) : (
                      'Generate on-brand cut'
                    )}
                  </Button>
                </div>
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-xs text-[var(--vl-muted)]">
                <span>Time to first on-brand asset: ~90 seconds</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSurface('handoff')}
                  className="h-7 text-xs cursor-pointer"
                >
                  Next: Team handoff
                </Button>
              </div>
            </TabsContent>

            {/* STAGE 3: AGENCY-TO-CLIENT WORKSPACE HANDOFF */}
            <TabsContent value="handoff" className="mt-0 flex-1 flex flex-col gap-3.5">
              <div className="rounded-lg border border-[var(--vl-border)] bg-[var(--vl-paper)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="h-4 w-4 text-[var(--vl-accent)]" />
                    <span className="vl-display text-sm font-bold text-[var(--vl-ink)]">
                      Transfer Brand Kit: Kova Roastery
                    </span>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      claimedWorkspace
                        ? 'border-[var(--vl-signal)] text-[var(--vl-signal)] bg-[var(--vl-signal-soft)]'
                        : 'bg-white text-[var(--vl-muted)]'
                    }
                  >
                    {claimedWorkspace ? 'Client Org Owns Brand' : 'Agency Staging'}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded border border-[var(--vl-border)] bg-white p-3">
                    <div className="font-medium text-[var(--vl-ink)] flex items-center gap-1.5">
                      <FileCheck2 className="h-3.5 w-3.5 text-[var(--vl-accent)]" />
                      Included in handoff
                    </div>
                    <ul className="mt-1.5 mb-0 pl-4 text-[var(--vl-muted)] space-y-0.5">
                      <li>Brand Guidelines (14k chars)</li>
                      <li>12 verified Brand Assets</li>
                      <li>2 Playbooks + 1 Workflow</li>
                      <li>Hash-chained Approval Log</li>
                    </ul>
                  </div>

                  <div className="rounded border border-[var(--vl-border)] bg-white p-3">
                    <div className="font-medium text-[var(--vl-ink)] flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[var(--vl-signal)]" />
                      Post-handoff roles
                    </div>
                    <ul className="mt-1.5 mb-0 pl-4 text-[var(--vl-muted)] space-y-0.5">
                      <li>Kova CMO: Brand Owner</li>
                      <li>Kova Legal: Approver (Viewer)</li>
                      <li>Mekong Frame: Editor</li>
                      <li>Billing: Client Org Pool</li>
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant={claimedWorkspace ? 'secondary' : 'default'}
                    onClick={() => setClaimedWorkspace(true)}
                    className="h-8 text-xs cursor-pointer"
                  >
                    {claimedWorkspace ? 'Workspace claimed by Kova' : 'Claim client workspace'}
                  </Button>
                  <Button
                    size="sm"
                    variant={firstApprovalDone ? 'secondary' : 'outline'}
                    disabled={!claimedWorkspace}
                    onClick={() => setFirstApprovalDone(true)}
                    className="h-8 text-xs cursor-pointer"
                  >
                    {firstApprovalDone ? '1st team asset approved' : 'Simulate 1st team approval'}
                  </Button>
                </div>
              </div>

              <div
                className={`mt-auto flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
                  firstApprovalDone
                    ? 'border-[var(--vl-signal)]/40 bg-[var(--vl-signal-soft)] text-[var(--vl-ink)]'
                    : 'border-[var(--vl-border)] bg-white text-[var(--vl-muted)]'
                }`}
              >
                <ShieldCheck
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    firstApprovalDone ? 'text-[var(--vl-signal)]' : 'text-[var(--vl-muted)]'
                  }`}
                />
                <div>
                  <div className="font-semibold text-[var(--vl-ink)]">
                    {firstApprovalDone
                      ? 'Unlocked: +150,000 credits minted to both Mekong Frame & Kova'
                      : 'Milestone-gated referral credits (anti-farming)'}
                  </div>
                  <div>
                    {firstApprovalDone
                      ? 'Triggered only after 2+ client seats joined and logged an approved asset.'
                      : 'Zero credits paid on raw signup. Both orgs earn +150k credits only after the claimed team ships its first approved deliverable.'}
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* RIGHT: Quiet 3-step selector rail on desktop (mobile uses the Select above) */}
      <aside className="hidden lg:flex flex-col justify-between gap-3">
        <div className="space-y-2.5">
          {SURFACE_OPTIONS.map((opt) => {
            const active = surface === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSurface(opt.value)}
                className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--vl-accent)] bg-white shadow-[0_1px_2px_rgba(29,99,255,0.08)]'
                    : 'border-[var(--vl-border)] bg-white/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="vl-display text-sm font-bold text-[var(--vl-ink)]">
                    {opt.label}
                  </span>
                  <span
                    className={`vl-mono text-[11px] font-semibold ${
                      active ? 'text-[var(--vl-accent)]' : 'text-[var(--vl-muted)]'
                    }`}
                  >
                    {opt.step}
                  </span>
                </div>
                <p className="text-xs text-[var(--vl-muted)] m-0 leading-relaxed">{opt.caption}</p>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-[var(--vl-border)] bg-[var(--vl-surface-subtle)] px-4 py-3 text-xs text-[var(--vl-muted)] flex items-center justify-between gap-2">
          <span>
            Want to test how credit calibration shifts compounding?
          </span>
          <a
            href="#economics"
            className="vl-mono font-semibold text-[var(--vl-accent)] hover:underline shrink-0"
          >
            Open model ↓
          </a>
        </div>
      </aside>
    </section>
  );
}

export function LoopSimulator() {
  const [params, setParams] = useState<SimulatorParams>(DEFAULT_SIM_PARAMS);
  const metrics = useMemo(() => computeLoopMetrics(params), [params]);

  const updateParam = <K extends keyof SimulatorParams>(key: K, value: number) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <section
      id="economics"
      aria-label="Viral loop K-factor and 12-month compounding simulator"
      className="my-5 rounded-xl border border-[var(--vl-border)] bg-[var(--vl-surface)] overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vl-border)] bg-[var(--vl-surface-subtle)] px-4 py-2.5">
        <span className="vl-display text-sm font-bold text-[var(--vl-ink)]">
          Loop economics &amp; credit calibration (100 seed teams)
        </span>
        <button
          type="button"
          onClick={() => setParams(DEFAULT_SIM_PARAMS)}
          className="flex items-center gap-1 text-xs text-[var(--vl-muted)] hover:text-[var(--vl-ink)] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          Reset defaults
        </button>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              {
                label: 'P1: Seed (+100k/+150k)',
                preset: {
                  sharesPerTeamPerMonth: 8,
                  externalReviewersPerShare: 2.4,
                  remixClickRate: 28,
                  autoImportActivationRate: 64,
                  handoffTeamConversion: 22,
                },
              },
              {
                label: 'P2: Team Pull (+150k)',
                preset: DEFAULT_SIM_PARAMS,
              },
              {
                label: 'P3: Margin-Tuned',
                preset: {
                  sharesPerTeamPerMonth: 5,
                  externalReviewersPerShare: 2.1,
                  remixClickRate: 20,
                  autoImportActivationRate: 68,
                  handoffTeamConversion: 34,
                },
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setParams(item.preset)}
                className="vl-mono rounded border border-[var(--vl-border)] bg-[var(--vl-paper)] px-2.5 py-1 text-[11px] font-medium text-[var(--vl-ink)] hover:border-[var(--vl-accent)] hover:bg-[var(--vl-accent-soft)] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--vl-ink)] font-medium">
                  Review links shared / team / mo
                </span>
                <span className="vl-mono text-[var(--vl-accent)] font-semibold">
                  {params.sharesPerTeamPerMonth}
                </span>
              </div>
              <Slider
                value={[params.sharesPerTeamPerMonth]}
                min={1}
                max={15}
                step={1}
                onValueChange={([v]) => updateParam('sharesPerTeamPerMonth', v)}
              />
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--vl-ink)] font-medium">
                  External reviewers clicking &ldquo;Run on my brand&rdquo;
                </span>
                <span className="vl-mono text-[var(--vl-accent)] font-semibold">
                  {params.remixClickRate}%
                </span>
              </div>
              <Slider
                value={[params.remixClickRate]}
                min={5}
                max={50}
                step={1}
                onValueChange={([v]) => updateParam('remixClickRate', v)}
              />
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--vl-ink)] font-medium">
                  60s Brand Auto-Import activation
                </span>
                <span className="vl-mono text-[var(--vl-signal)] font-semibold">
                  {params.autoImportActivationRate}%
                </span>
              </div>
              <Slider
                value={[params.autoImportActivationRate]}
                min={15}
                max={85}
                step={1}
                onValueChange={([v]) => updateParam('autoImportActivationRate', v)}
              />
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--vl-ink)] font-medium">
                  Activated orgs converting to multi-seat team
                </span>
                <span className="vl-mono text-[var(--vl-signal)] font-semibold">
                  {params.handoffTeamConversion}%
                </span>
              </div>
              <Slider
                value={[params.handoffTeamConversion]}
                min={10}
                max={50}
                step={1}
                onValueChange={([v]) => updateParam('handoffTeamConversion', v)}
              />
            </div>
          </div>
        </div>

        {/* Readout + Chart */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-[var(--vl-border)] bg-[var(--vl-paper)] p-3">
              <div className="text-[11px] text-[var(--vl-muted)]">Viral K-factor</div>
              <div className="vl-mono text-xl font-bold text-[var(--vl-accent)]">
                {metrics.proposedK.toFixed(2)}
              </div>
              <div className="vl-mono text-[11px] text-[var(--vl-leak)]">
                vs {metrics.baselineK.toFixed(2)} today
              </div>
            </div>
            <div className="rounded-lg border border-[var(--vl-border)] bg-[var(--vl-paper)] p-3">
              <div className="text-[11px] text-[var(--vl-muted)]">D30 team stick</div>
              <div className="vl-mono text-xl font-bold text-[var(--vl-signal)]">
                {metrics.proposedD30Retention}%
              </div>
              <div className="vl-mono text-[11px] text-[var(--vl-leak)]">
                vs {metrics.baselineD30Retention}% today
              </div>
            </div>
            <div className="rounded-lg border border-[var(--vl-border)] bg-[var(--vl-paper)] p-3">
              <div className="text-[11px] text-[var(--vl-muted)]">M12 active orgs</div>
              <div className="vl-mono text-xl font-bold text-[var(--vl-ink)]">
                {metrics.month12Proposed.toLocaleString()}
              </div>
              <div className="vl-mono text-[11px] text-[var(--vl-leak)]">
                vs {metrics.month12Current} today
              </div>
            </div>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.series} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="vlPropGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d63ff" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1d63ff" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#4b5a72' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4b5a72' }} />
                <Tooltip
                  contentStyle={{
                    fontSize: 12,
                    borderRadius: 6,
                    borderColor: '#d5dfec',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="productPullTeams"
                  name="Product-Pull Loop"
                  stroke="#1d63ff"
                  strokeWidth={2}
                  fill="url(#vlPropGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="currentTeams"
                  name="Today (TikTok + Static Share)"
                  stroke="#e11d48"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
