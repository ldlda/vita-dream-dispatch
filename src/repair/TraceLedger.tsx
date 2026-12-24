import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import data from '@/repair/repair_results.json';

const ROUTING_RULES = [
  {
    code: 'PALETTE_DRIFT_MILD',
    gate: 'D1 Brand Palette',
    trigger: '24.0 < ΔE <= 30.0',
    tier: 'Tier 1 · Local',
    cost: '0 credits · <150 ms',
    action: 'Luminance-preserving chroma pull toward nearest Solis brand swatch',
  },
  {
    code: 'EXPOSURE_CLIPPING / LOW_SHARPNESS',
    gate: 'D5 Exposure & Sharpness',
    trigger: 'Clip > 14% or Lap-var < 45',
    tier: 'Tier 1 · Local',
    cost: '0 credits · <150 ms',
    action: 'Deterministic shoulder/toe tone-curve compression or unsharp mask',
  },
  {
    code: 'COPY_INTEGRITY / SAFE_ZONE / TEXT_CONTRAST',
    gate: 'D2 / D3 / D4 Typography',
    trigger: 'Recall < 1.0, overlap > 0, or WCAG < 3.5:1',
    tier: 'Tier 2 · Surgical edit',
    cost: '1 credit · ~25 s',
    action: 'Artifact-anchored generate_image with delta-only edit instructions',
  },
  {
    code: 'PALETTE_DRIFT (Severe) / Rollback escalation',
    gate: 'D1 Severe or Guard Trip',
    trigger: 'ΔE > 30.0 or Tier 2 regressed',
    tier: 'Tier 3 · Constrained regen',
    cost: '1 credit · ~25 s',
    action: 'Drop broken ref; inject explicit hex palette, safe-zone & copy constraints',
  },
];

export default function TraceLedger() {
  return (
    <div className="space-y-6">
      <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-white">
        <Table className="min-w-[680px] table-fixed">
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="w-[22%] font-semibold text-slate-900">Defect code</TableHead>
              <TableHead className="w-[18%] font-semibold text-slate-900">Trigger</TableHead>
              <TableHead className="w-[17%] font-semibold text-slate-900">Routed tier</TableHead>
              <TableHead className="w-[13%] font-semibold text-slate-900">Cost</TableHead>
              <TableHead className="w-[30%] font-semibold text-slate-900">Repair mechanism</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROUTING_RULES.map((r) => (
              <TableRow key={r.code}>
                <TableCell className="repair-mono whitespace-normal break-words text-xs font-medium text-slate-900">
                  {r.code}
                </TableCell>
                <TableCell className="repair-mono whitespace-normal text-xs text-slate-600">{r.trigger}</TableCell>
                <TableCell className="whitespace-normal">
                  <Badge
                    variant="secondary"
                    className={
                      r.tier.startsWith('Tier 1')
                        ? 'bg-emerald-50 text-emerald-800'
                        : r.tier.startsWith('Tier 2')
                          ? 'bg-indigo-50 text-indigo-800'
                          : 'bg-amber-50 text-amber-800'
                    }
                  >
                    {r.tier}
                  </Badge>
                </TableCell>
                <TableCell className="repair-mono whitespace-normal text-xs text-slate-600">{r.cost}</TableCell>
                <TableCell className="whitespace-normal text-xs text-slate-700">{r.action}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="rounded-lg border border-[var(--border)] bg-white px-4 py-2">
        <Accordion type="single" collapsible defaultValue={data.cases[0].brief.case_id}>
          {data.cases.map((c) => (
            <AccordionItem key={c.brief.case_id} value={c.brief.case_id}>
              <AccordionTrigger className="text-left text-sm font-semibold text-slate-900 hover:no-underline">
                <div className="flex flex-wrap items-center gap-2 pr-3">
                  <span>{c.brief.title}</span>
                  <span className="repair-mono text-xs font-normal text-slate-500">
                    {c.initial_defect_score} to {c.final_defect_score}
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3 pb-2 text-xs text-slate-700">
                  {c.iterations.map((it) => (
                    <div
                      key={it.version}
                      className="rounded-md border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="repair-mono font-semibold text-slate-900">
                          v{it.version} · {it.action} · {it.status}
                        </span>
                        <span className="repair-mono text-slate-500">
                          ΔE {it.report.metrics.brand_delta_e} · recall{' '}
                          {Math.round(it.report.metrics.copy_recall * 100)}% · safe-zone{' '}
                          {it.report.metrics.safe_zone_violations} · WCAG{' '}
                          {it.report.metrics.min_text_contrast}:1
                        </span>
                      </div>
                      <p className="mt-1.5 text-slate-600">{it.triage_reason}</p>
                      <pre className="repair-mono mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-white p-2 text-[11px] text-slate-700 border border-slate-200">
                        {it.prompt_used}
                      </pre>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
}
