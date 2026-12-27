import { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import evalData from './eval_results.json';

export default function ArenaComparison() {
  const [arenaMode, setArenaMode] = useState<'unguarded' | 'gated'>('unguarded');
  const [clipAId, setClipAId] = useState<string>('clip_02_v1_palette_drift');
  const [clipBId, setClipBId] = useState<string>('clip_01_anchor_publish');

  const clips = evalData.clips;

  const chartData = clips
    .map((c) => {
      const elo = arenaMode === 'unguarded' ? c.tier2.unguarded_elo : c.tier2.gated_elo;
      return {
        id: c.id,
        label: c.label,
        elo: elo ?? 0,
        blocked: arenaMode === 'gated' && !c.tier1.pass,
        publishReady: c.verdict.publish_ready,
        humanPublishable: c.human_publishable,
        falsePublish: arenaMode === 'unguarded' && !c.human_publishable && c.tier2.unguarded_elo >= 1495,
        role: c.role,
      };
    })
    .sort((a, b) => b.elo - a.elo);

  const clipA = clips.find((c) => c.id === clipAId) ?? clips[0];
  const clipB = clips.find((c) => c.id === clipBId) ?? clips[1];

  const unguardedProbA =
    1 / (1 + Math.pow(10, (clipB.tier2.unguarded_elo - clipA.tier2.unguarded_elo) / 400));

  const gatedVerdict = () => {
    if (!clipA.tier1.pass && !clipB.tier1.pass) {
      return 'Both clips blocked in Tier 1 before pairwise judge runs ($0 VLM cost).';
    }
    if (!clipA.tier1.pass) {
      return `${clipB.label} advances automatically — ${clipA.label} failed Tier 1 (${clipA.verdict.primary_failure}).`;
    }
    if (!clipB.tier1.pass) {
      return `${clipA.label} advances automatically — ${clipB.label} failed Tier 1 (${clipB.verdict.primary_failure}).`;
    }
    const gA = clipA.tier2.gated_elo ?? 1500;
    const gB = clipB.tier2.gated_elo ?? 1500;
    const probA = 1 / (1 + Math.pow(10, (gB - gA) / 400));
    const winner = gA >= gB ? clipA.label : clipB.label;
    return `Both passed Tier 1. Bradley-Terry favors ${winner} (${Math.round(Math.max(probA, 1 - probA) * 100)}% win prob, Δ${Math.abs(gA - gB).toFixed(0)} Elo).`;
  };

  return (
    <div className="my-6 space-y-5">
      <Card className="border-[#dde2e5] bg-white shadow-none">
        <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-semibold text-[#14191f]">
              Bradley-Terry Ladder vs. 1500 Publish Anchor
            </CardTitle>
            <CardDescription className="text-xs text-[#4d5966]">
              Solved from {evalData.total_pairwise_judgments} position-swapped (A/B + B/A) judgments via an unrigged visual-motion proxy judge on {evalData.total_clips} real Vita Dream AI clips. Switch modes to see how unguarded Elo ships broken ads.
            </CardDescription>
          </div>
          <Tabs value={arenaMode} onValueChange={(v) => setArenaMode(v as 'unguarded' | 'gated')}>
            <TabsList className="bg-[#eef1ef]">
              <TabsTrigger value="unguarded" className="text-xs">
                Unguarded Elo-Only
              </TabsTrigger>
              <TabsTrigger value="gated" className="text-xs">
                3-Tier Gated + Anchored
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 28, right: 32, left: 16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e6ebee" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 2400]}
                  ticks={[0, 500, 1000, 1500, 2000, 2400]}
                  tick={{ fontSize: 11, fill: '#4d5966', fontFamily: 'JetBrains Mono' }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={158}
                  tick={{ fontSize: 12, fill: '#14191f' }}
                />
                <Tooltip
                  formatter={(value: unknown, _name: unknown, props: { payload?: (typeof chartData)[number] }) => {
                    const row = props?.payload;
                    if (row?.blocked) return ['Blocked in Tier 1 (0 VLM calls)', 'Status'];
                    return [`${value} Elo`, row?.falsePublish ? 'False Publish!' : 'Rating'];
                  }}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #dde2e5',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine
                  x={1500}
                  stroke="#b45309"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  label={{
                    value: 'Publish Anchor (1500)',
                    position: 'top',
                    offset: 8,
                    fill: '#b45309',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
                <Bar dataKey="elo" radius={[0, 4, 4, 0]} barSize={22}>
                  {chartData.map((entry) => {
                    let fill = '#0f766e';
                    if (entry.blocked) fill = '#d1d5db';
                    else if (entry.falsePublish) fill = '#be123c';
                    else if (entry.role === 'anchor_publish' || entry.role === 'anchor_gold') fill = '#b45309';
                    else if (!entry.publishReady) fill = '#94a3b8';
                    return <Cell key={entry.id} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#4d5966]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0f766e]" /> Publish-ready candidate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#b45309]" /> Calibration anchor
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#be123c]" /> False publish (unguarded Elo bug)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#94a3b8]" /> Below 1500 anchor (filtered)
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Head-to-head pairwise simulator */}
      <Card className="border-[#dde2e5] bg-white shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-[#14191f]">
            Pairwise Head-to-Head Inspector
          </CardTitle>
          <CardDescription className="text-xs text-[#4d5966]">
            Pick any two clips to compare what an unguarded visual Elo arena does versus the 3-tier gated stack.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="block text-xs font-medium text-[#4d5966]">
              <div className="mb-1">Clip A</div>
              <Select value={clipAId} onValueChange={setClipAId}>
                <SelectTrigger className="w-full border-[#d2d8dc] bg-white text-sm text-[#14191f]" aria-label="Select Clip A">
                  <SelectValue placeholder="Select Clip A" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {clips.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label} ({c.tier1.pass ? 'T1 Pass' : 'T1 Fail'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="block text-xs font-medium text-[#4d5966]">
              <div className="mb-1">Clip B</div>
              <Select value={clipBId} onValueChange={setClipBId}>
                <SelectTrigger className="w-full border-[#d2d8dc] bg-white text-sm text-[#14191f]" aria-label="Select Clip B">
                  <SelectValue placeholder="Select Clip B" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {clips.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label} ({c.tier1.pass ? 'T1 Pass' : 'T1 Fail'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-rose-900">Unguarded Visual Elo Arena</span>
                <Badge variant="outline" className="border-rose-300 text-[11px] text-rose-800">
                  P(A wins) = {Math.round(unguardedProbA * 100)}%
                </Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-rose-950/85">
                {clipA.label} (<span className="mono">{clipA.tier2.unguarded_elo}</span>) vs.{' '}
                {clipB.label} (<span className="mono">{clipB.tier2.unguarded_elo}</span>). Because visual pairwise judges do not measure CIELAB ΔE, UI safe-zone masks, or true-peak audio, flashy off-brand clips beat compliant anchors.
              </p>
            </div>

            <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-900">3-Tier Gated + Anchored Arena</span>
                <Badge variant="outline" className="border-teal-300 text-[11px] text-teal-800">
                  Calibrated
                </Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-teal-950/85">{gatedVerdict()}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
