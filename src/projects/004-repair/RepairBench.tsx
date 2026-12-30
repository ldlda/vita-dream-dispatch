import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { releaseAssetUrl } from '@/lib/urls';
import data from './repair_results.json';

type Iteration = (typeof data.cases)[number]['iterations'][number];
type CaseItem = (typeof data.cases)[number];

const RELEASE_TAG = 'day-4-repair-assets';

function assetUrl(filename: string): string {
  return releaseAssetUrl(RELEASE_TAG, filename);
}

function tierLabel(action: string): string {
  switch (action) {
    case 'initial_gen':
      return 'Initial render';
    case 'local':
      return 'Tier 1 · Local LUT (0 credits)';
    case 'surgical_edit':
      return 'Tier 2 · Surgical edit';
    case 'constrained_regen':
      return 'Tier 3 · Constrained regen';
    default:
      return action;
  }
}

function statusTone(status: string): string {
  if (status === 'passed') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  if (status === 'rolled_back') return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
}

export default function RepairBench() {
  const [caseIdx, setCaseIdx] = useState(4);
  const [viewMode, setViewMode] = useState<'compare' | 'single'>('compare');
  const [selectedIterIdx, setSelectedIterIdx] = useState<number>(1);
  const [showOverlay, setShowOverlay] = useState(false);
  const [splitPct, setSplitPct] = useState(50);

  const current: CaseItem = data.cases[caseIdx];
  const v0: Iteration = current.iterations[0];
  const vFinal: Iteration =
    current.iterations.find((it) => it.version === current.final_version) ||
    current.iterations[current.iterations.length - 1];

  const activeSingle: Iteration =
    current.iterations[Math.min(selectedIterIdx, current.iterations.length - 1)] || vFinal;

  const leftSrc = assetUrl(showOverlay ? v0.diagnostic_file : v0.image_file);
  const rightSrc = assetUrl(showOverlay ? vFinal.diagnostic_file : vFinal.image_file);
  const singleSrc = assetUrl(showOverlay ? activeSingle.diagnostic_file : activeSingle.image_file);

  const aspectClass =
    current.brief.aspect_ratio === '9:16'
      ? 'aspect-[9/16] max-w-[320px] mx-auto'
      : current.brief.aspect_ratio === '1:1'
        ? 'aspect-square max-w-[440px] mx-auto'
        : 'aspect-[4/5] max-w-[400px] mx-auto';

  const handleSelectCase = (idx: number) => {
    setCaseIdx(idx);
    const nextCase = data.cases[idx];
    const finalIdx = nextCase.iterations.findIndex((it) => it.version === nextCase.final_version);
    setSelectedIterIdx(finalIdx >= 0 ? finalIdx : nextCase.iterations.length - 1);
    setSplitPct(50);
  };

  return (
    <div className="loupe-well">
      {/* Top Case Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--loupe-border)] bg-[var(--loupe-surface)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap gap-2">
          {data.cases.map((c, idx) => {
            const active = idx === caseIdx;
            return (
              <button
                key={c.brief.case_id}
                type="button"
                onClick={() => handleSelectCase(idx)}
                className={`rounded-md border px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#3b49df] bg-[#3b49df] text-white'
                    : 'border-[var(--loupe-border)] bg-[#111622] text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                <span className="repair-mono mr-1.5 opacity-80">0{idx + 1}</span>
                <span>{c.brief.title.split('(')[0].trim()}</span>
                <span
                  className={`ml-2 inline-block h-1.5 w-1.5 rounded-full ${
                    c.converged ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                  aria-label={c.converged ? 'Converged' : 'Escalated'}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={showOverlay ? 'default' : 'outline'}
            onClick={() => setShowOverlay((s) => !s)}
            className={
              showOverlay
                ? 'h-8 bg-[#3b49df] text-xs text-white hover:bg-[#313ec7]'
                : 'h-8 border-[var(--loupe-border)] bg-[#111622] text-xs text-slate-200 hover:bg-[#1f293d] hover:text-white'
            }
          >
            {showOverlay ? 'Hide QA overlay' : 'Show QA overlay'}
          </Button>
        </div>
      </div>

      {/* Main Bench Grid */}
      <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 lg:grid-cols-12">
        {/* Left: Visual Proof Loupe */}
        <div className="lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('compare')}
                className={`rounded px-2.5 py-1 font-medium ${
                  viewMode === 'compare'
                    ? 'bg-slate-700 text-white'
                    : 'bg-transparent text-slate-400 hover:text-white'
                }`}
              >
                Before / After slider
              </button>
              <button
                type="button"
                onClick={() => setViewMode('single')}
                className={`rounded px-2.5 py-1 font-medium ${
                  viewMode === 'single'
                    ? 'bg-slate-700 text-white'
                    : 'bg-transparent text-slate-400 hover:text-white'
                }`}
              >
                Inspect iteration
              </button>
            </div>

            <span className="repair-mono text-[11px] text-slate-400">
              {current.brief.channel}
            </span>
          </div>

          {viewMode === 'compare' ? (
            <div className={`loupe-stage ${aspectClass}`}>
              {/* Right / After (Full Underneath) */}
              <img
                src={rightSrc}
                alt={`${current.brief.title} repaired v${vFinal.version}`}
                className="block h-full w-full object-cover"
                loading="eager"
              />
              {/* Left / Before (Clipped by splitPct) */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
              >
                <img
                  src={leftSrc}
                  alt={`${current.brief.title} initial v0`}
                  className="block h-full w-full object-cover"
                  loading="eager"
                />
              </div>

              {/* Corner Proof Labels */}
              <span className="repair-mono pointer-events-none absolute left-2.5 top-2.5 z-10 rounded bg-slate-950/85 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                v0 · score {v0.report.composite_defect_score}
              </span>
              <span className="repair-mono pointer-events-none absolute right-2.5 top-2.5 z-10 rounded bg-slate-950/85 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                v{vFinal.version} · score {vFinal.report.composite_defect_score}
              </span>

              {/* Divider + Drag Handle */}
              <div className="loupe-divider" style={{ left: `${splitPct}%` }} />
              <div className="loupe-handle" style={{ left: `${splitPct}%` }}>
                ↔
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={splitPct}
                onChange={(e) => setSplitPct(Number(e.target.value))}
                aria-label="Drag to compare initial v0 creative against final repaired creative"
                className="loupe-range"
              />
            </div>
          ) : (
            <div>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {current.iterations.map((it, i) => (
                  <button
                    key={it.version}
                    type="button"
                    onClick={() => setSelectedIterIdx(i)}
                    className={`repair-mono rounded border px-2.5 py-1 text-xs ${
                      selectedIterIdx === i
                        ? 'border-[#3b49df] bg-[#3b49df] text-white'
                        : 'border-[var(--loupe-border)] bg-[#182032] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    v{it.version} ({it.status})
                  </button>
                ))}
              </div>
              <div className={`loupe-stage ${aspectClass}`}>
                <img
                  src={singleSrc}
                  alt={`${current.brief.title} iteration v${activeSingle.version}`}
                  className="block h-full w-full object-cover"
                />
                <span className="repair-mono pointer-events-none absolute left-2.5 top-2.5 rounded bg-slate-950/85 px-2 py-0.5 text-[11px] text-slate-100">
                  v{activeSingle.version} · {tierLabel(activeSingle.action)}
                </span>
              </div>
            </div>
          )}

          <p className="mt-2.5 text-center text-xs text-slate-400">
            {showOverlay
              ? 'Overlay shows platform UI danger zones (crimson) and verified OCR text bounding boxes (emerald = pass, rose = violation).'
              : 'Drag the center handle to inspect pixel-level repairs between v0 and the final accepted iteration.'}
          </p>
        </div>

        {/* Right: Gate Telemetry & Triage Ledger */}
        <div className="flex min-w-0 flex-col justify-between gap-4 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={
                  current.converged
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                }
              >
                {current.converged ? 'Converged autonomously' : 'Guard tripped · Human review'}
              </Badge>
              <span className="repair-mono text-xs text-slate-400">
                {current.total_model_calls} model call{current.total_model_calls === 1 ? '' : 's'} ·{' '}
                {current.total_elapsed_s}s total
                {current.rollback_count > 0 ? ` · ${current.rollback_count} rollback` : ''}
              </span>
            </div>

            <h3 className="mt-2.5 font-['Space_Grotesk'] text-xl font-semibold tracking-tight text-white">
              {current.brief.title}
            </h3>
            <p className="mt-1 text-sm text-slate-300">{current.brief.target_intent}</p>

            {/* 5-Gate Delta Strip */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <MetricDelta
                label="Defect score"
                before={v0.report.composite_defect_score.toFixed(1)}
                after={vFinal.report.composite_defect_score.toFixed(1)}
                good={vFinal.report.composite_defect_score === 0}
              />
              <MetricDelta
                label="Brand ΔE"
                before={v0.report.metrics.brand_delta_e.toFixed(1)}
                after={vFinal.report.metrics.brand_delta_e.toFixed(1)}
                good={vFinal.report.metrics.brand_delta_e <= 24.0}
              />
              <MetricDelta
                label="Copy recall"
                before={`${Math.round(v0.report.metrics.copy_recall * 100)}%`}
                after={`${Math.round(vFinal.report.metrics.copy_recall * 100)}%`}
                good={vFinal.report.metrics.copy_recall >= 1.0}
              />
              <MetricDelta
                label="WCAG contrast"
                before={`${v0.report.metrics.min_text_contrast.toFixed(1)}:1`}
                after={`${vFinal.report.metrics.min_text_contrast.toFixed(1)}:1`}
                good={vFinal.report.metrics.min_text_contrast >= 3.5}
              />
            </div>

            {/* Iteration Timeline */}
            <div className="mt-4 space-y-2">
              <div className="text-xs font-medium text-slate-400">Repair loop progression</div>
              {current.iterations.map((it) => (
                <div
                  key={it.version}
                  className="rounded-lg border border-[var(--loupe-border)] bg-[var(--loupe-surface)] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="repair-mono font-semibold text-white">v{it.version}</span>
                      <span className="text-slate-300">{tierLabel(it.action)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="repair-mono text-slate-400">
                        {it.elapsed_s}s · {it.credits_est} cr
                      </span>
                      <span
                        className={`repair-mono rounded border px-1.5 py-0.5 text-[11px] ${statusTone(
                          it.status,
                        )}`}
                      >
                        {it.status}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-slate-300">{it.triage_reason}</p>
                  {it.report.defects.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {it.report.defects.map((d) => (
                        <span
                          key={`${it.version}-${d.code}`}
                          className="repair-mono rounded bg-rose-500/15 px-1.5 py-0.5 text-[11px] text-rose-300"
                        >
                          {d.code} ({d.measured}
                          {d.unit})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2">
                      <span className="repair-mono rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] text-emerald-300">
                        All 5 gates passed (0 defects)
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--loupe-border)] bg-[#0c111b] p-3 text-xs text-slate-300">
            <span className="font-medium text-slate-200">Required copy tokens: </span>
            <span className="repair-mono text-slate-300">
              {current.brief.required_copy.join(' / ')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricDelta({
  label,
  before,
  after,
  good,
}: {
  label: string;
  before: string;
  after: string;
  good: boolean;
}) {
  return (
    <div className="rounded-lg border border-[var(--loupe-border)] bg-[var(--loupe-surface)] p-2.5">
      <div className="text-[11px] text-slate-400">{label}</div>
      <div className="repair-mono mt-1 flex items-baseline gap-1.5 text-xs">
        <span className="text-slate-400 line-through">{before}</span>
        <span className={`font-semibold ${good ? 'text-emerald-300' : 'text-amber-300'}`}>
          {after}
        </span>
      </div>
    </div>
  );
}
