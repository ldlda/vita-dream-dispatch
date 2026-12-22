import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CAPTURE_METADATA,
  HYPOTHESES,
  LIVE_TRACE_SUMMARY,
  MODEL_GOVERNANCE_DISTRIBUTION,
  SUBSYSTEM_LABELS,
  type SubsystemId,
} from '../data/harnessData';

interface TelemetryChartsProps {
  activeSubsystem: SubsystemId | 'all';
  onSelectSubsystemAndScroll: (subsystem: SubsystemId) => void;
  onResetSubsystem: () => void;
}

interface TooltipPayloadItem<T = Record<string, unknown>> {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: T;
}

interface BlueprintTooltipProps<T = Record<string, unknown>> {
  active?: boolean;
  label?: string | number;
  payload?: TooltipPayloadItem<T>[];
}

interface SseFrameDatum {
  event: string;
  count: number;
  category: 'Stream synthesis' | 'pam sequencing' | 'Tool call pair' | 'Turn framing';
  fill: string;
}

interface SubsystemCoverageDatum {
  subsystem: SubsystemId;
  label: string;
  observed: number;
  inferred: number;
  total: number;
  inferredIds: string[];
}

const SUBSYSTEM_ORDER: SubsystemId[] = [
  'orchestration',
  'tool-interface',
  'context-memory',
  'guardrails',
  'hitl',
];

function classifySseEvent(event: string): {
  category: SseFrameDatum['category'];
  fill: string;
} {
  if (event === 'text-delta') {
    return { category: 'Stream synthesis', fill: '#b45309' };
  }
  if (event.startsWith('data-pam-')) {
    return { category: 'pam sequencing', fill: '#1e4ed8' };
  }
  if (event.startsWith('tool-')) {
    return { category: 'Tool call pair', fill: '#0d7a6f' };
  }
  return { category: 'Turn framing', fill: '#64748b' };
}

function ModelTooltip({
  active,
  payload,
}: BlueprintTooltipProps<{ modality: string; count: number }>) {
  if (!active || !payload?.length || !payload[0].payload) return null;
  const { modality, count } = payload[0].payload;
  const share = ((count / CAPTURE_METADATA.modelCount) * 100).toFixed(1);
  return (
    <div className="bp-tooltip">
      <div className="bp-tooltip-title">{modality}</div>
      <div className="bp-tooltip-row">
        <span>Governed models</span>
        <strong className="mono">{count}</strong>
      </div>
      <div className="bp-tooltip-row">
        <span>Catalog share</span>
        <strong className="mono">{share}%</strong>
      </div>
    </div>
  );
}

function SseTooltip({ active, payload }: BlueprintTooltipProps<SseFrameDatum>) {
  if (!active || !payload?.length || !payload[0].payload) return null;
  const { event, count, category } = payload[0].payload;
  return (
    <div className="bp-tooltip">
      <div className="bp-tooltip-title mono">{event}</div>
      <div className="bp-tooltip-row">
        <span>Frames captured</span>
        <strong className="mono">{count}</strong>
      </div>
      <div className="bp-tooltip-row">
        <span>Role</span>
        <strong>{category}</strong>
      </div>
    </div>
  );
}

function CoverageTooltip({
  active,
  payload,
}: BlueprintTooltipProps<SubsystemCoverageDatum>) {
  if (!active || !payload?.length || !payload[0].payload) return null;
  const row = payload[0].payload;
  return (
    <div className="bp-tooltip">
      <div className="bp-tooltip-title">{row.label}</div>
      <div className="bp-tooltip-row">
        <span>Observed directly</span>
        <strong className="mono">{row.observed}</strong>
      </div>
      <div className="bp-tooltip-row">
        <span>Inferred from wire &amp; UI</span>
        <strong className="mono">
          {row.inferred}
          {row.inferredIds.length > 0 ? ` (${row.inferredIds.join(', ')})` : ''}
        </strong>
      </div>
      <div className="bp-tooltip-hint">Click bar to filter hypothesis ledger</div>
    </div>
  );
}

export function TelemetryCharts({
  activeSubsystem,
  onSelectSubsystemAndScroll,
  onResetSubsystem,
}: TelemetryChartsProps) {
  const sseData = useMemo<SseFrameDatum[]>(() => {
    return [...LIVE_TRACE_SUMMARY.sseEventCounts]
      .sort((a, b) => b.count - a.count)
      .map((item) => ({
        event: item.event,
        count: item.count,
        ...classifySseEvent(item.event),
      }));
  }, []);

  const totalSseFrames = useMemo(
    () => sseData.reduce((sum, item) => sum + item.count, 0),
    [sseData],
  );

  const subsystemCoverage = useMemo<SubsystemCoverageDatum[]>(() => {
    return SUBSYSTEM_ORDER.map((subsystem) => {
      const items = HYPOTHESES.filter((h) => h.subsystem === subsystem);
      const observed = items.filter(
        (h) => h.confidence === 'Observed directly',
      ).length;
      const inferredItems = items.filter(
        (h) => h.confidence === 'Inferred from wire & UI',
      );
      return {
        subsystem,
        label: SUBSYSTEM_LABELS[subsystem],
        observed,
        inferred: inferredItems.length,
        total: items.length,
        inferredIds: inferredItems.map((h) => h.id),
      };
    });
  }, []);

  const observedTotal = HYPOTHESES.filter(
    (h) => h.confidence === 'Observed directly',
  ).length;
  const inferredTotal = HYPOTHESES.length - observedTotal;

  const handleBarClick = (_data: unknown, index: number) => {
    const row = subsystemCoverage[index];
    if (row) {
      onSelectSubsystemAndScroll(row.subsystem);
    }
  };

  return (
    <div className="telemetry-grid">
      <div className="telemetry-top-row">
        <article className="chart-plate">
          <div className="chart-plate-head">
            <div>
              <h3>48-model governance distribution</h3>
              <p className="chart-plate-sub">
                Org-governed catalog from <code>/api/v1/brands/:id/model-policy</code>{' '}
                across {CAPTURE_METADATA.modalityCount} modalities.
              </p>
            </div>
            <span className="chart-metric mono">
              {CAPTURE_METADATA.modelCount} models
            </span>
          </div>

          <div className="chart-canvas" aria-label="48-model governance distribution bar chart">
            <ResponsiveContainer width="100%" height={248}>
              <BarChart
                data={MODEL_GOVERNANCE_DISTRIBUTION}
                layout="vertical"
                margin={{ top: 4, right: 36, left: 6, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  domain={[0, 16]}
                  ticks={[0, 4, 8, 12, 16]}
                  tick={{
                    fontSize: 11,
                    fill: '#647791',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="modality"
                  width={96}
                  tick={{
                    fontSize: 12,
                    fill: '#132238',
                    fontFamily: 'Public Sans, sans-serif',
                    fontWeight: 500,
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<ModelTooltip />}
                  cursor={{ fill: 'rgba(30, 78, 216, 0.06)' }}
                />
                <Bar
                  dataKey="count"
                  fill="#1e4ed8"
                  radius={[0, 3, 3, 0]}
                  barSize={20}
                  isAnimationActive={false}
                >
                  <LabelList
                    dataKey="count"
                    position="right"
                    style={{
                      fontSize: 11.5,
                      fill: '#132238',
                      fontFamily: 'IBM Plex Mono, monospace',
                      fontWeight: 500,
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="chart-plate">
          <div className="chart-plate-head">
            <div>
              <h3>Live SSE frame distribution</h3>
              <p className="chart-plate-sub">
                All {totalSseFrames} captured frames in the{' '}
                {LIVE_TRACE_SUMMARY.totalDurationMs.toLocaleString()} ms turn:{' '}
                <code>83</code> <code>text-delta</code>, <code>11</code>{' '}
                <code>data-pam-seq</code>, and <code>3</code> bash tool pairs.
              </p>
            </div>
            <span className="chart-metric mono">{totalSseFrames} frames</span>
          </div>

          <div className="chart-legend-inline" aria-hidden="true">
            <span className="legend-key">
              <span className="legend-swatch amber" />
              text-delta (83)
            </span>
            <span className="legend-key">
              <span className="legend-swatch cobalt" />
              pam frames (13)
            </span>
            <span className="legend-key">
              <span className="legend-swatch signal" />
              tool I/O pairs (6)
            </span>
            <span className="legend-key">
              <span className="legend-swatch slate" />
              turn framing (4)
            </span>
          </div>

          <div className="chart-canvas" aria-label="Live SSE frame distribution bar chart">
            <ResponsiveContainer width="100%" height={286}>
              <BarChart
                data={sseData}
                layout="vertical"
                margin={{ top: 4, right: 34, left: 6, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  domain={[0, 90]}
                  ticks={[0, 15, 30, 45, 60, 75, 90]}
                  tick={{
                    fontSize: 11,
                    fill: '#647791',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="event"
                  width={136}
                  tick={{
                    fontSize: 11,
                    fill: '#132238',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<SseTooltip />}
                  cursor={{ fill: 'rgba(19, 34, 56, 0.05)' }}
                />
                <Bar
                  dataKey="count"
                  radius={[0, 3, 3, 0]}
                  barSize={16}
                  isAnimationActive={false}
                >
                  {sseData.map((entry) => (
                    <Cell key={entry.event} fill={entry.fill} />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="right"
                    style={{
                      fontSize: 11,
                      fill: '#132238',
                      fontFamily: 'IBM Plex Mono, monospace',
                      fontWeight: 500,
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      <article className="chart-plate chart-plate-wide">
        <div className="chart-plate-head">
          <div>
            <h3>Hypothesis evidence coverage by subsystem</h3>
            <p className="chart-plate-sub">
              {observedTotal} observed directly vs. {inferredTotal} inferred from
              wire &amp; UI (<code>H-08</code> in Context &amp; Memory,{' '}
              <code>H-12</code> in Human-in-the-Loop). Click any subsystem bar to
              filter the hypothesis ledger below.
            </p>
          </div>
          <div className="chart-head-actions">
            <span className="chart-metric mono">
              {observedTotal} observed / {inferredTotal} inferred
            </span>
            {activeSubsystem !== 'all' ? (
              <button
                type="button"
                className="btn-secondary chart-reset-btn"
                onClick={onResetSubsystem}
              >
                Reset filter
              </button>
            ) : null}
          </div>
        </div>

        <div className="chart-legend-inline" aria-hidden="true">
          <span className="legend-key">
            <span className="legend-swatch signal" />
            Observed directly ({observedTotal})
          </span>
          <span className="legend-key">
            <span className="legend-swatch amber" />
            Inferred from wire &amp; UI ({inferredTotal})
          </span>
        </div>

        <div
          className="chart-canvas chart-canvas-clickable"
          aria-label="Hypothesis evidence coverage stacked bar chart"
        >
          <ResponsiveContainer width="100%" height={232}>
            <BarChart
              data={subsystemCoverage}
              layout="vertical"
              margin={{ top: 6, right: 24, left: 6, bottom: 6 }}
            >
              <CartesianGrid
                stroke="#e2e8f0"
                strokeDasharray="3 3"
                horizontal={false}
              />
              <XAxis
                type="number"
                allowDecimals={false}
                domain={[0, 4]}
                ticks={[0, 1, 2, 3, 4]}
                tick={{
                  fontSize: 11,
                  fill: '#647791',
                  fontFamily: 'IBM Plex Mono, monospace',
                }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={126}
                tick={{
                  fontSize: 12,
                  fill: '#132238',
                  fontFamily: 'Public Sans, sans-serif',
                  fontWeight: 500,
                }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<CoverageTooltip />}
                cursor={{ fill: 'rgba(30, 78, 216, 0.06)' }}
              />
              <Bar
                dataKey="observed"
                name="Observed directly"
                stackId="coverage"
                fill="#0d7a6f"
                barSize={22}
                cursor="pointer"
                onClick={handleBarClick}
                isAnimationActive={false}
              >
                {subsystemCoverage.map((row) => (
                  <Cell
                    key={row.subsystem}
                    fill="#0d7a6f"
                    fillOpacity={
                      activeSubsystem === 'all' ||
                      activeSubsystem === row.subsystem
                        ? 1
                        : 0.35
                    }
                  />
                ))}
              </Bar>
              <Bar
                dataKey="inferred"
                name="Inferred from wire & UI"
                stackId="coverage"
                fill="#b45309"
                radius={[0, 3, 3, 0]}
                barSize={22}
                cursor="pointer"
                onClick={handleBarClick}
                isAnimationActive={false}
              >
                {subsystemCoverage.map((row) => (
                  <Cell
                    key={row.subsystem}
                    fill="#b45309"
                    fillOpacity={
                      activeSubsystem === 'all' ||
                      activeSubsystem === row.subsystem
                        ? 1
                        : 0.35
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div
          className="coverage-quick-filters"
          role="group"
          aria-label="Filter hypothesis ledger by subsystem from chart"
        >
          {subsystemCoverage.map((row) => {
            const isSelected = activeSubsystem === row.subsystem;
            return (
              <button
                key={row.subsystem}
                type="button"
                className={`coverage-chip${isSelected ? ' is-active' : ''}`}
                onClick={() => onSelectSubsystemAndScroll(row.subsystem)}
                aria-pressed={isSelected}
              >
                <span>{row.label}</span>
                <span className="mono">
                  {row.observed}/{row.total}
                </span>
              </button>
            );
          })}
        </div>
      </article>
    </div>
  );
}
