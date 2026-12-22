import { useState } from 'react';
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
  CAPABILITY_GAPS,
  LATENCY_BENCHMARKS,
  PAYLOAD_TAX,
  type LatencyBenchmark,
  type PayloadTaxItem,
} from '@/data/dispatchData';

type ScaleMode = 'log' | 'linear';

const TIER_COLORS: Record<LatencyBenchmark['tier'], string> = {
  bridge: '#047857',
  warm: '#1e40af',
  stall: '#b91c1c',
};

const TIER_LABELS: Record<LatencyBenchmark['tier'], string> = {
  bridge: 'Local stdio bridge',
  warm: 'Warm upstream',
  stall: 'Cold stall / hang',
};

const PAYLOAD_COLORS: Record<PayloadTaxItem['kind'], string> = {
  iframe: '#b91c1c',
  catalog: '#1e40af',
  compiled: '#047857',
};

function formatLatencyTick(value: number): string {
  if (value === 0) return '0 s';
  if (value < 1) return `${value} ms`;
  if (value < 1000) return `${value} ms`;
  return `${value / 1000} s`;
}

function formatExactMs(ms: number): string {
  if (ms < 1) return `${ms.toFixed(2)} ms`;
  if (ms < 1000) return `${ms.toFixed(2)} ms`;
  return `${ms.toLocaleString('en-US')} ms (${(ms / 1000).toFixed(1)} s)`;
}

interface LatencyTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: LatencyBenchmark }>;
}

function LatencyTooltip({ active, payload }: LatencyTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="tel-tooltip">
      <div className="tel-tooltip-title">{item.label}</div>
      <div className="tel-tooltip-value">{formatExactMs(item.ms)}</div>
      <div className="tel-tooltip-meta">
        <span>{TIER_LABELS[item.tier]}</span>
        <code>{item.source}</code>
      </div>
      <p className="tel-tooltip-note">{item.detail}</p>
    </div>
  );
}

interface PayloadTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: PayloadTaxItem }>;
}

function PayloadTooltip({ active, payload }: PayloadTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="tel-tooltip">
      <div className="tel-tooltip-title">{item.label}</div>
      <div className="tel-tooltip-value">
        {item.displaySize} ({item.bytes.toLocaleString('en-US')} B)
      </div>
      <p className="tel-tooltip-note">{item.note}</p>
    </div>
  );
}

export function DispatchTelemetry() {
  const [scaleMode, setScaleMode] = useState<ScaleMode>('log');

  return (
    <section
      id="telemetry"
      className="telemetry-section stage"
      aria-label="Measured wire-level telemetry from dream.vita.day"
    >
      <div className="telemetry-intro">
        <h2>Measured on the wire: latency cliffs and context tax</h2>
        <p>
          Every figure below comes directly from our live probes against{' '}
          <code>https://dream.vita.day/api/mcp</code> and our local stdio bridge run. Toggle
          between logarithmic and linear scales to see how sub-millisecond local guards and warm
          calls disappear beside multi-second cold stalls.
        </p>
      </div>

      {/* Chart 1: The Latency Cliff */}
      <div className="tel-panel">
        <div className="tel-panel-header">
          <div>
            <h3 className="tel-panel-title">The latency cliff (0.07 ms to 60.3 s)</h3>
            <p className="tel-panel-sub">
              Six orders of magnitude separate local bridge responses from upstream cold stalls and
              a 40-second <code>prompts/list</code> hang.
            </p>
          </div>
          <div className="arch-segmented" role="group" aria-label="Latency chart axis scale">
            <button
              type="button"
              className={scaleMode === 'log' ? 'arch-seg-btn active' : 'arch-seg-btn'}
              aria-pressed={scaleMode === 'log'}
              onClick={() => setScaleMode('log')}
            >
              Log scale
            </button>
            <button
              type="button"
              className={scaleMode === 'linear' ? 'arch-seg-btn active' : 'arch-seg-btn'}
              aria-pressed={scaleMode === 'linear'}
              onClick={() => setScaleMode('linear')}
            >
              Linear scale
            </button>
          </div>
        </div>

        <div className="tel-legend" aria-label="Latency regimes">
          <span className="tel-legend-item">
            <span className="tel-swatch" style={{ background: TIER_COLORS.bridge }} />
            Local bridge (0.07–0.08 ms)
          </span>
          <span className="tel-legend-item">
            <span className="tel-swatch" style={{ background: TIER_COLORS.warm }} />
            Warm upstream (65–87 ms)
          </span>
          <span className="tel-legend-item">
            <span className="tel-swatch" style={{ background: TIER_COLORS.stall }} />
            Cold stalls &amp; 504 hangs (24.5–60.3 s)
          </span>
        </div>

        <div className="tel-chart-box tel-chart-latency">
          <ResponsiveContainer width="100%" height={370}>
            <BarChart
              data={LATENCY_BENCHMARKS}
              layout="vertical"
              margin={{ top: 8, right: 72, left: 8, bottom: 8 }}
              barCategoryGap="24%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis
                type="number"
                scale={scaleMode}
                domain={scaleMode === 'log' ? [0.04, 150000] : [0, 68000]}
                ticks={
                  scaleMode === 'log'
                    ? [0.1, 1, 10, 100, 1000, 10000, 100000]
                    : [0, 15000, 30000, 45000, 60000]
                }
                allowDataOverflow
                tickFormatter={formatLatencyTick}
                tick={{ fill: '#525e71', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={{ stroke: '#cbd5e1' }}
              />
              <YAxis
                type="category"
                dataKey="shortLabel"
                width={176}
                tick={{ fill: '#121721', fontSize: 12, fontFamily: 'IBM Plex Sans, sans-serif' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(30, 64, 175, 0.05)' }}
                content={<LatencyTooltip />}
              />
              <Bar dataKey="ms" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                {LATENCY_BENCHMARKS.map((entry) => (
                  <Cell key={entry.id} fill={TIER_COLORS[entry.tier]} />
                ))}
                <LabelList
                  dataKey="displayValue"
                  position="right"
                  offset={8}
                  style={{
                    fill: '#121721',
                    fontSize: 12,
                    fontWeight: 600,
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom grid: Context-Tax Payload Comparison + OAuth/Capability Gap */}
      <div className="tel-bottom-grid">
        <div className="tel-panel">
          <div className="tel-panel-header tel-panel-header-compact">
            <div>
              <h3 className="tel-panel-title">Context-tax payload comparison</h3>
              <p className="tel-panel-sub">
                A compiled workflow tool schema is <strong>105× smaller</strong> than the{' '}
                <code>mcp-app.html</code> iframe and <strong>31× smaller</strong> than the raw
                operations catalog.
              </p>
            </div>
          </div>

          <div className="tel-chart-box tel-chart-payload">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={PAYLOAD_TAX}
                layout="vertical"
                margin={{ top: 10, right: 78, left: 8, bottom: 10 }}
                barCategoryGap="30%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 220]}
                  ticks={[0, 50, 100, 150, 200]}
                  tickFormatter={(v: number) => `${v} KB`}
                  tick={{ fill: '#525e71', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  type="category"
                  dataKey="shortLabel"
                  width={158}
                  tick={{ fill: '#121721', fontSize: 12, fontFamily: 'IBM Plex Sans, sans-serif' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(30, 64, 175, 0.05)' }}
                  content={<PayloadTooltip />}
                />
                <Bar dataKey="kb" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                  {PAYLOAD_TAX.map((entry) => (
                    <Cell key={entry.id} fill={PAYLOAD_COLORS[entry.kind]} />
                  ))}
                  <LabelList
                    dataKey="displaySize"
                    position="right"
                    offset={8}
                    style={{
                      fill: '#121721',
                      fontSize: 12,
                      fontWeight: 600,
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="tel-byte-strip">
            <span>
              <code>194,799 B</code> iframe
            </span>
            <span>
              <code>57,261 B</code> ops catalog
            </span>
            <span>
              <code>1,840 B</code> compiled schema
            </span>
          </div>
        </div>

        <div className="tel-panel">
          <div className="tel-panel-header tel-panel-header-compact">
            <div>
              <h3 className="tel-panel-title">OAuth consent vs. wire capability gap</h3>
              <p className="tel-panel-sub">
                Measured surface counts across live OAuth discovery and MCP tool payloads.
              </p>
            </div>
          </div>

          <dl className="tel-gap-list">
            {CAPABILITY_GAPS.map((gap) => (
              <div key={gap.id} className="tel-gap-row">
                <dt>
                  <span className="tel-gap-ratio">{gap.ratio}</span>
                  <span className="tel-gap-title">{gap.title}</span>
                </dt>
                <dd>
                  <p>{gap.detail}</p>
                  <code className="tel-gap-source">{gap.source}</code>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
