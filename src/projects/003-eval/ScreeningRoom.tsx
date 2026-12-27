import { useState } from 'react';
import { Play, ShieldAlert, ShieldCheck, Layers, Volume2, Palette, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import evalData from './eval_results.json';

type ClipRecord = (typeof evalData.clips)[number];

export default function ScreeningRoom() {
  const clips = evalData.clips;
  // Default to clip_02_v1_palette_drift — the sharpest proof of why Elo alone ships broken ads
  const [selectedId, setSelectedId] = useState<string>('clip_02_v1_palette_drift');
  const [showSafeZone, setShowSafeZone] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'video' | 'strip'>('video');

  const active: ClipRecord = clips.find((c) => c.id === selectedId) ?? clips[0];
  const t1 = active.tier1;
  const t2 = active.tier2;
  const verdict = active.verdict;

  const statusTone = verdict.publish_ready
    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
    : !t1.pass
      ? 'bg-rose-950/80 text-rose-300 border-rose-700/60'
      : 'bg-amber-950/80 text-amber-300 border-amber-700/60';

  const statusLabel =
    active.role === 'anchor_publish'
      ? 'Publish Floor Anchor (1500 Elo)'
      : active.role === 'anchor_gold'
        ? `Veo Gold Anchor (${t2.gated_elo} Elo)`
        : verdict.publish_ready
          ? 'Publish-Ready'
          : !t1.pass
            ? `Tier 1 Blocked: ${verdict.primary_failure}`
            : 'Tier 2 Filtered: Below 1500 Anchor';

  return (
    <div className="screening-well my-6 shadow-sm">
      {/* Top screening bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2e3740] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-teal-400" />
          <span className="text-sm font-semibold tracking-tight text-[#f3f5f7]">
            Screening Room — Solis Botanicals Real AI Corpus ({evalData.total_clips} Vita Dream 9:16 clips)
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={showSafeZone ? 'default' : 'outline'}
            onClick={() => setShowSafeZone((v) => !v)}
            className={
              showSafeZone
                ? 'h-8 bg-teal-700 text-white hover:bg-teal-600'
                : 'h-8 border-[#394552] bg-transparent text-[#cbd5e1] hover:bg-[#26303a] hover:text-white'
            }
          >
            <Layers className="mr-1.5 h-3.5 w-3.5" />
            {showSafeZone ? 'Safe-zone mask on' : 'Safe-zone mask off'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setViewMode((m) => (m === 'video' ? 'strip' : 'video'))}
            className="h-8 border-[#394552] bg-transparent text-[#cbd5e1] hover:bg-[#26303a] hover:text-white"
          >
            <Play className="mr-1.5 h-3.5 w-3.5" />
            {viewMode === 'video' ? 'Show 4-frame strip' : 'Show playable MP4'}
          </Button>
        </div>
      </div>

      {/* Main screening deck */}
      <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[270px_1fr]">
        {/* Left: 9:16 Video / Filmstrip Monitor */}
        <div className="flex flex-col items-center">
          {viewMode === 'video' ? (
            <div className="relative w-full max-w-[260px] overflow-hidden rounded-lg border border-[#323d48] bg-black aspect-[9/16]">
              <video
                key={active.id}
                preload="metadata"
                controls
                playsInline
                loop
                className="h-full w-full object-cover"
              >
                <source src={`${active.video_url}#t=0.6`} type="video/mp4" />
              </video>
              {showSafeZone && (
                <div className="pointer-events-none absolute inset-0">
                  {/* Top 12% header mask */}
                  <div className="absolute inset-x-0 top-0 h-[12%] border-b border-dashed border-rose-400/70 bg-rose-500/15">
                    <span className="mono absolute bottom-1 left-2 text-[10px] text-rose-200">
                      TOP 12% UI
                    </span>
                  </div>
                  {/* Right 14% action rail */}
                  <div className="absolute inset-y-[12%] right-0 w-[14%] border-l border-dashed border-rose-400/60 bg-rose-500/10" />
                  {/* Bottom 20% caption & CTA rail */}
                  <div className="absolute inset-x-0 bottom-0 h-[20%] border-t border-dashed border-rose-400/80 bg-rose-500/20">
                    <span className="mono absolute top-1 left-2 text-[10px] font-medium text-rose-200">
                      BOTTOM 20% CAPTION ZONE
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full overflow-hidden rounded-lg border border-[#323d48] bg-[#111519] p-2">
              <img
                src={active.strip_url}
                alt={`4-frame filmstrip of ${active.label}`}
                className="w-full rounded object-cover"
              />
              <p className="mono mt-2 text-center text-[11px] text-[#9aa7b4]">
                Sampled at 0.4s / 1.8s / 3.4s / 5.1s
              </p>
            </div>
          )}

          <div className="mono mt-2.5 flex w-full max-w-[260px] items-center justify-between text-[11px] text-[#9aa7b4]">
            <span>{active.metrics.format.width}×{active.metrics.format.height} @ {active.metrics.format.fps}fps</span>
            <span>{active.metrics.format.size_kb} KB MP4</span>
          </div>
        </div>

        {/* Right: Telemetry & Verdict Inspector */}
        <div className="flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-white">{active.label}</h3>
                <p className="mono text-xs text-[#9aa7b4]">
                  {active.id} · pipeline: {active.agent_version} · render: {active.render_id.slice(0, 18)}
                </p>
              </div>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${statusTone}`}>
                {verdict.publish_ready ? (
                  <ShieldCheck className="h-3.5 w-3.5" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                {statusLabel}
              </span>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#cbd5e1]">{active.notes}</p>

            {/* Tier 1 Deterministic Gate Readouts */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Object.entries(t1.checks).map(([key, check]) => {
                const labelMap: Record<string, string> = {
                  format_spec: 'Format & timing',
                  brand_palette: 'Brand palette (CIELAB)',
                  safe_zone_ui: '9:16 UI safe zone',
                  audio_broadcast: 'Broadcast audio (R128)',
                };
                return (
                  <div
                    key={key}
                    className={`rounded-lg border px-3 py-2.5 ${
                      check.pass
                        ? 'border-[#2c3842] bg-[#1d242b]'
                        : 'border-rose-700/70 bg-rose-950/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#cbd5e1]">{labelMap[key] ?? key}</span>
                      <span
                        className={`mono text-[11px] font-semibold ${
                          check.pass ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {check.pass ? 'PASS' : 'FAIL'}
                      </span>
                    </div>
                    <div className="mono mt-1 text-sm font-medium text-white">{check.value}</div>
                    <div className="mono text-[11px] text-[#8b98a5]">Spec: {check.threshold}</div>
                  </div>
                );
              })}
            </div>

            {/* Tier 2 Arena comparison bar */}
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-lg border border-[#2c3842] bg-[#1d242b] px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-xs text-[#9aa7b4]">
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                  Hook motion (0–2.5s)
                </div>
                <div className="mono mt-1 text-base font-semibold text-white">
                  {active.metrics.visual.hook_motion_energy}
                  <span className="ml-1.5 text-xs font-normal text-[#8b98a5]">
                    ({active.metrics.visual.detected_cuts} cuts)
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-[#2c3842] bg-[#1d242b] px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-xs text-[#9aa7b4]">
                  <Palette className="h-3.5 w-3.5 text-rose-400" />
                  Unguarded Elo
                </div>
                <div className="mono mt-1 text-base font-semibold text-white">
                  {t2.unguarded_elo}
                  <span className="ml-1.5 text-xs font-normal text-[#8b98a5]">
                    {t2.unguarded_elo >= 1495 ? '≥ 1500 floor' : '< 1500 floor'}
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-[#2c3842] bg-[#1d242b] px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-xs text-[#9aa7b4]">
                  <Volume2 className="h-3.5 w-3.5 text-teal-400" />
                  3-Tier Gated Elo
                </div>
                <div className="mono mt-1 text-base font-semibold text-white">
                  {t2.gated_elo !== null ? t2.gated_elo : 'Blocked (T1)'}
                  {t2.gated_elo !== null && (
                    <span className="ml-1.5 text-xs font-normal text-[#8b98a5]">
                      {t2.gated_elo >= 1500 ? `+${(t2.gated_elo - 1500).toFixed(0)}` : `${(t2.gated_elo - 1500).toFixed(0)}`}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Attribution Box */}
          {verdict.attribution ? (
            <div className="rounded-lg border border-teal-700/50 bg-teal-950/35 px-3.5 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-teal-300">
                <span>Routed Agent Fix: {verdict.attribution.knob}</span>
                <Badge variant="outline" className="border-teal-600/50 text-[11px] text-teal-200">
                  {verdict.attribution.subsystem}
                </Badge>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#d7e3e0]">{verdict.attribution.fix}</p>
            </div>
          ) : (
            <div className="rounded-lg border border-emerald-700/40 bg-emerald-950/25 px-3.5 py-3 text-xs text-emerald-200">
              All deterministic gates passed and Bradley-Terry rating clears the 1500 Publish Anchor. Cleared for ad-account export.
            </div>
          )}
        </div>
      </div>

      {/* Bottom 8-clip filmstrip selector rail */}
      <div className="border-t border-[#2e3740] bg-[#111519] px-4 py-3 sm:px-5">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {clips.map((c) => {
            const isSel = c.id === active.id;
            const dotColor = c.verdict.publish_ready
              ? 'bg-emerald-400'
              : !c.tier1.pass
                ? 'bg-rose-500'
                : 'bg-amber-400';
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`group flex flex-col rounded-md border p-1.5 text-left transition ${
                  isSel
                    ? 'border-teal-400 bg-[#1f2930]'
                    : 'border-[#27313a] bg-[#171c22] hover:border-[#475666]'
                }`}
              >
                <div className="relative overflow-hidden rounded-sm bg-black aspect-[16/9]">
                  <img
                    src={c.strip_url}
                    alt={c.label}
                    className="h-full w-full object-cover opacity-90 group-hover:opacity-100"
                  />
                  <span className={`absolute top-1 right-1 h-2 w-2 rounded-full ${dotColor}`} />
                </div>
                <span className="mt-1.5 line-clamp-1 text-[11px] font-medium text-[#e2e8f0]">
                  {c.label}
                </span>
                <span className="mono text-[10px] text-[#8b98a5]">
                  {c.tier2.gated_elo !== null ? `${c.tier2.gated_elo} Elo` : `T1 FAIL`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
