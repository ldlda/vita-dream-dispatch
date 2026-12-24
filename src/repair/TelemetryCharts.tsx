import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import data from '@/repair/repair_results.json';

const scoreRows = data.cases.map((c, idx) => {
  const v0 = c.iterations[0];
  const vFinal =
    c.iterations.find((it) => it.version === c.final_version) ||
    c.iterations[c.iterations.length - 1];
  return {
    name: `0${idx + 1} ${c.brief.title.split(' ')[0]}`,
    fullTitle: c.brief.title,
    v0Score: v0.report.composite_defect_score,
    vFinalScore: vFinal.report.composite_defect_score,
    v0DeltaE: v0.report.metrics.brand_delta_e,
    vFinalDeltaE: vFinal.report.metrics.brand_delta_e,
  };
});

export default function TelemetryCharts() {
  return (
    <div className="chart-grid">
      <Card className="border-[var(--border)] bg-white shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-['Space_Grotesk'] text-base font-semibold text-slate-900">
            Composite defect score (v0 vs. final)
          </CardTitle>
          <CardDescription className="text-xs text-slate-600">
            Lower is better; 0.0 means all five deterministic gates passed. Average dropped 67.3% (35.3 to 11.56).
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreRows} margin={{ top: 12, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #dce1e8',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="v0Score" name="Initial v0" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="vFinalScore" name="Final accepted" fill="#3b49df" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="border-[var(--border)] bg-white shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-['Space_Grotesk'] text-base font-semibold text-slate-900">
            Brand palette fidelity (CIELAB ΔE)
          </CardTitle>
          <CardDescription className="text-xs text-slate-600">
            Dashed line marks the Solis Botanicals 24.0 ΔE gate. Case 04 cleared it locally in 0 credits.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreRows} margin={{ top: 12, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 40]} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #dce1e8',
                    fontSize: 12,
                  }}
                />
                <ReferenceLine
                  y={24}
                  stroke="#dc2626"
                  strokeDasharray="4 4"
                  label={{ value: '24.0 gate', position: 'insideTopRight', fill: '#dc2626', fontSize: 11 }}
                />
                <Bar dataKey="v0DeltaE" name="Initial ΔE" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="vFinalDeltaE" name="Final ΔE" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
