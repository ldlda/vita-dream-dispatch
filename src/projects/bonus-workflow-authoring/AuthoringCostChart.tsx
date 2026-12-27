import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { AUTHORING_BENCHMARK_ROWS } from './data';

type MetricKey = 'wallTimeSec' | 'toolVerbsInContext' | 'networkCalls';

const METRICS: { key: MetricKey; label: string; unit: string; caption: string }[] = [
  {
    key: 'wallTimeSec',
    label: 'Wall time (s)',
    unit: 's',
    caption: 'Live measured Ask Dream 5-step creation + Apply (30.8s) vs. chatty RPC (~18.5s est.) vs. local edit + 42ms /validate + PUT (~0.25s sync).',
  },
  {
    key: 'toolVerbsInContext',
    label: 'Tool verbs in context',
    unit: ' verbs',
    caption: 'Granular graph-mutation RPCs easily balloon to ~27 draft verbs; local-first sync needs only 3 (pull, validate, push).',
  },
  {
    key: 'networkCalls',
    label: 'Network round-trips',
    unit: ' calls',
    caption: 'Sequential step/bind/branch mutations multiply revision-locked round-trips compared to one atomic validate + PUT.',
  },
];

const BAR_COLORS = ['#C2591A', '#64748B', '#1B6B4A'];

export function AuthoringCostChart() {
  const [metric, setMetric] = useState<MetricKey>('wallTimeSec');
  const active = METRICS.find((m) => m.key === metric) ?? METRICS[0];

  return (
    <div className="wa-panel wa-chart-card">
      <div className="wa-chart-head">
        <div>
          <h3 className="wa-chart-title">5-step workflow edit: latency, context &amp; round-trip cost</h3>
          <p className="wa-chart-sub">{active.caption}</p>
        </div>
        <div className="wa-chart-controls" role="group" aria-label="Chart metric">
          {METRICS.map((m) => (
            <Button
              key={m.key}
              type="button"
              size="sm"
              variant={metric === m.key ? 'default' : 'outline'}
              onClick={() => setMetric(m.key)}
            >
              {m.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="wa-chart-body">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart
            data={AUTHORING_BENCHMARK_ROWS}
            layout="vertical"
            margin={{ top: 8, right: 28, left: 12, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: '#475569', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
              stroke="#CBD5E1"
            />
            <YAxis
              type="category"
              dataKey="shortLabel"
              width={136}
              tick={{ fill: '#161C24', fontSize: 12, fontWeight: 500 }}
              stroke="#CBD5E1"
            />
            <Tooltip
              cursor={{ fill: 'rgba(194, 89, 26, 0.06)' }}
              contentStyle={{
                background: '#FFFFFF',
                border: '1px solid #D4DCE3',
                borderRadius: '6px',
                fontSize: '12px',
                fontFamily: 'IBM Plex Mono, monospace',
              }}
              formatter={(value: unknown) => [`${value}${active.unit}`, active.label]}
            />
            <Bar dataKey={metric} radius={[0, 4, 4, 0]} barSize={30}>
              {AUTHORING_BENCHMARK_ROWS.map((entry, idx) => (
                <Cell key={entry.mode} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="wa-chart-footnotes">
        {AUTHORING_BENCHMARK_ROWS.map((row, idx) => (
          <div key={row.mode} className="wa-chart-foot">
            <span className="wa-swatch" style={{ background: BAR_COLORS[idx % BAR_COLORS.length] }} />
            <span>
              <strong>{row.mode}:</strong> {row.notes}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
