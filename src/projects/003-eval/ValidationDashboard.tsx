import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import evalData from './eval_results.json';

export default function ValidationDashboard() {
  const shortNames: Record<string, string> = {
    'Elo-Only Proxy Arena (unguarded)': 'Elo-Only Proxy',
    'Visual-Only Rubric (analytical baseline)': 'Visual Rubric',
    '3-Tier Gated + Anchored Arena': '3-Tier Gated',
  };
  const metaChartData = evalData.validation_summary.map((row) => ({
    name: shortNames[row.strategy] ?? row.strategy,
    'Precision@Publish (%)': Math.round(row.precision_at_publish * 100),
    'False-Publish Rate (%)': Math.round(row.false_publish_rate * 100),
    'Cohen κ (×100)': Math.round(row.cohen_kappa * 100),
  }));

  const trajectory = evalData.agent_trajectory;

  return (
    <div className="my-6 space-y-6">
      {/* Meta-evaluation + Iteration Trajectory side-by-side */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="border-[#dde2e5] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-[#14191f]">
              Evaluator Validation (6 Candidate Clips)
            </CardTitle>
            <CardDescription className="text-xs text-[#4d5966]">
              Higher Precision@Publish and Cohen&apos;s κ, lower False-Publish Rate against human CD labels.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metaChartData} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e6ebee" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#14191f' }} interval={0} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#4d5966', fontFamily: 'JetBrains Mono' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #dde2e5',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="Precision@Publish (%)" fill="#0f766e" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="False-Publish Rate (%)" fill="#be123c" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Cohen κ (×100)" fill="#475569" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#dde2e5] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-[#14191f]">
              Agent Release Trajectory (v1 → v4)
            </CardTitle>
            <CardDescription className="text-xs text-[#4d5966]">
              Anchored Elo tracks creative lift against the fixed 1500 Publish Floor and {evalData.anchor_gold_elo} Veo Gold Anchor.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trajectory} margin={{ top: 14, right: 18, left: -6, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e6ebee" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#14191f' }} />
                  <YAxis
                    domain={[1150, 2100]}
                    tick={{ fontSize: 11, fill: '#4d5966', fontFamily: 'JetBrains Mono' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #dde2e5',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine
                    y={1500}
                    stroke="#b45309"
                    strokeDasharray="4 4"
                    label={{ value: 'Publish Floor (1500)', position: 'insideTopRight', fill: '#b45309', fontSize: 10 }}
                  />
                  <ReferenceLine
                    y={evalData.anchor_gold_elo}
                    stroke="#15803d"
                    strokeDasharray="3 3"
                    label={{ value: `Veo Gold Anchor (${evalData.anchor_gold_elo})`, position: 'insideTopRight', fill: '#15803d', fontSize: 10 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="median_elo"
                    name="Anchored Elo"
                    stroke="#0f766e"
                    strokeWidth={2.5}
                    dot={{ r: 5, fill: '#0f766e' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Failure-to-Agent-Knob Attribution Table */}
      <Card className="border-[#dde2e5] bg-white shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-[#14191f]">
            Failure-to-Agent-Knob Attribution Matrix
          </CardTitle>
          <CardDescription className="text-xs text-[#4d5966]">
            Every rejected clip emits a typed failure code tied directly to one agent subsystem — never a vague &ldquo;3.1/5 brand fit&rdquo; score.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-[#dde2e5]">
                <TableHead className="text-xs font-semibold text-[#4d5966]">Failure Code</TableHead>
                <TableHead className="text-xs font-semibold text-[#4d5966]">Caught By</TableHead>
                <TableHead className="text-xs font-semibold text-[#4d5966]">Agent Knob</TableHead>
                <TableHead className="text-xs font-semibold text-[#4d5966]">Concrete Fix</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {evalData.knob_catalog.map((item) => {
                const isTier2 = item.code === 'WEAK_HOOK_PACING';
                return (
                  <TableRow key={item.code} className="border-[#edf1ef]">
                    <TableCell className="mono whitespace-nowrap text-xs font-medium text-[#14191f]">
                      {item.code}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge
                        variant="outline"
                        className={
                          isTier2
                            ? 'border-amber-300 bg-amber-50 text-[11px] text-amber-800'
                            : 'border-rose-300 bg-rose-50 text-[11px] text-rose-800'
                        }
                      >
                        {isTier2 ? 'Tier 2 Arena' : 'Tier 1 Gate'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-[#14191f]">
                      <div>{item.knob}</div>
                      <div className="text-[11px] font-normal text-[#4d5966]">{item.subsystem}</div>
                    </TableCell>
                    <TableCell className="max-w-[380px] text-xs leading-relaxed text-[#242d37]">
                      {item.fix}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
