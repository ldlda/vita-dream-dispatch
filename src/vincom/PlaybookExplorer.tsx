import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PLAYBOOK_PHASES, VINCOM_FORMATS, WORKFLOW_BLUEPRINTS } from './data';

const BLUEPRINT_LABELS: Record<string, string> = {
  'seasonal-cascade': '1. 88-Mall Seasonal Cascade',
  'rainy-day-footfall': '2. Rainy-Day Indoor Push',
  'tenant-coop': '3. Tenant Co-Op Portal',
  'dooh-reels': '4. DOOH & 9:16 Reels',
};

export function PlaybookExplorer() {
  const [selectedPhase, setSelectedPhase] = useState<string>('wedge');
  const [selectedBlueprint, setSelectedBlueprint] = useState<string>(WORKFLOW_BLUEPRINTS[0].id);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
      {/* 3-Phase Land / Habit / Expand Stepper */}
      <div>
        <Tabs value={selectedPhase} onValueChange={setSelectedPhase}>
          {/* Mobile shadcn Select */}
          <div className="mb-2 sm:hidden">
            <Select value={selectedPhase} onValueChange={setSelectedPhase}>
              <SelectTrigger className="w-full bg-white" aria-label="Select rollout phase">
                <SelectValue placeholder="Select rollout phase" />
              </SelectTrigger>
              <SelectContent position="popper">
                {PLAYBOOK_PHASES.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.phase} ({p.window})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Desktop shadcn TabsList */}
          <TabsList className="hidden sm:grid sm:w-full sm:grid-cols-3 group-data-[orientation=horizontal]/tabs:h-auto gap-1 p-1">
            {PLAYBOOK_PHASES.map((p) => (
              <TabsTrigger
                key={p.id}
                value={p.id}
                className="h-auto whitespace-normal py-2 px-3 text-sm"
              >
                {p.phase} ({p.window})
              </TabsTrigger>
            ))}
          </TabsList>

          {PLAYBOOK_PHASES.map((p) => (
            <TabsContent key={p.id} value={p.id}>
              <div className="vc-phase-grid">
                <div className="vc-panel">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      flexWrap: 'wrap',
                      marginBottom: '10px',
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        fontFamily: 'var(--font-display)',
                        fontSize: '1.25rem',
                        fontWeight: 600,
                      }}
                    >
                      {p.title}
                    </h3>
                    <Badge variant="outline">{p.window}</Badge>
                  </div>

                  <p style={{ margin: '0 0 14px', fontSize: '0.92rem', color: 'var(--vc-muted)' }}>
                    <strong>Buyer & champion:</strong> {p.buyer}
                  </p>
                  <p style={{ margin: '0 0 16px', fontSize: '0.93rem' }}>
                    <strong>Commercial objective:</strong> {p.goal}
                  </p>

                  <div style={{ fontWeight: 650, fontSize: '0.86rem', marginBottom: '8px' }}>
                    Exact Vita Dream primitives deployed:
                  </div>
                  <ul className="vc-list">
                    {p.dreamStack.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="vc-panel" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 650, color: 'var(--vc-crimson)', marginBottom: '4px' }}>
                      Why they come back next week
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55 }}>{p.retentionHook}</p>
                  </div>

                  <div style={{ borderTop: '1px solid var(--vc-line)', paddingTop: '12px' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 650, color: 'var(--vc-forest)', marginBottom: '4px' }}>
                      Graduation gate to next phase
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55 }}>{p.exitGate}</p>
                  </div>

                  <div style={{ borderTop: '1px solid var(--vc-line)', paddingTop: '12px' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 650, color: 'var(--vc-brass)', marginBottom: '4px' }}>
                      Commercial packaging
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55 }}>{p.commercialMove}</p>
                  </div>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* 4 Retail Workflow Blueprints */}
      <div id="workflows" style={{ scrollMarginTop: '76px' }}>
        <div className="vc-section-head">
          <h2>Four Vincom workflows mapped to real Dream primitives</h2>
          <p>
            Every workflow below uses capabilities verified on live <code>dream.vita.day</code> —
            and flags the real platform limits we must design around so the rollout does not stall.
          </p>
        </div>

        <Tabs value={selectedBlueprint} onValueChange={setSelectedBlueprint}>
          {/* Mobile shadcn Select */}
          <div className="mb-2 sm:hidden">
            <Select value={selectedBlueprint} onValueChange={setSelectedBlueprint}>
              <SelectTrigger className="w-full bg-white" aria-label="Select Vincom workflow blueprint">
                <SelectValue placeholder="Select workflow blueprint" />
              </SelectTrigger>
              <SelectContent position="popper">
                {WORKFLOW_BLUEPRINTS.map((bp) => (
                  <SelectItem key={bp.id} value={bp.id}>
                    {BLUEPRINT_LABELS[bp.id]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Desktop shadcn TabsList */}
          <TabsList className="hidden sm:grid sm:w-full sm:grid-cols-2 lg:grid-cols-4 group-data-[orientation=horizontal]/tabs:h-auto gap-1 p-1">
            {WORKFLOW_BLUEPRINTS.map((bp) => (
              <TabsTrigger
                key={bp.id}
                value={bp.id}
                className="h-auto whitespace-normal py-2 px-3 text-sm"
              >
                {BLUEPRINT_LABELS[bp.id]}
              </TabsTrigger>
            ))}
          </TabsList>

          {WORKFLOW_BLUEPRINTS.map((bp) => (
            <TabsContent key={bp.id} value={bp.id}>
              <div className="vc-panel" style={{ marginTop: '12px' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '14px',
                    paddingBottom: '14px',
                    marginBottom: '14px',
                    borderBottom: '1px solid var(--vc-line)',
                    fontSize: '0.86rem',
                  }}
                >
                  <div>
                    <div style={{ color: 'var(--vc-muted)', fontSize: '0.78rem' }}>Trigger & cadence</div>
                    <div style={{ fontWeight: 600 }}>{bp.trigger}</div>
                    <div style={{ color: 'var(--vc-muted)', fontSize: '0.8rem' }}>{bp.cadence}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--vc-muted)', fontSize: '0.78rem' }}>Dream surface</div>
                    <div style={{ fontWeight: 600 }}>{bp.dreamSurface}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--vc-muted)', fontSize: '0.78rem' }}>Credit footprint</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--vc-crimson)' }}>
                      {bp.creditEstimate}
                    </div>
                  </div>
                </div>

                <p style={{ margin: '0 0 12px', fontSize: '0.93rem' }}>
                  <strong>Vincom job to be done:</strong> {bp.vincomJob}
                </p>
                <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--vc-muted)' }}>
                  <strong>Role split:</strong> {bp.roles}
                </p>

                <ol className="vc-list" style={{ marginBottom: '16px' }}>
                  {bp.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>

                <div className="vc-caveat-box">{bp.caveat}</div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* 4 Format-Tiered Workspace Architecture Table */}
      <div>
        <div className="vc-section-head">
          <h2>Why 4 format-tiered Brand workspaces beat 88 separate brands</h2>
          <p>
            Spinning up 88 independent Dream brands fragments guidelines and blows up admin
            overhead. Grouping Vincom Retail’s 88 malls into 4 format-tiered Brand workspaces under
            one Organization keeps HQ governance tight while matching each tier’s creative tempo.
          </p>
        </div>

        <div className="vc-table-wrap">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vincom Format</TableHead>
                <TableHead>Malls</TableHead>
                <TableHead>Retail Positioning</TableHead>
                <TableHead>Dream Workspace Setup</TableHead>
                <TableHead>Primary Outputs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {VINCOM_FORMATS.map((row) => (
                <TableRow key={row.format}>
                  <TableCell className="font-semibold whitespace-nowrap">{row.format}</TableCell>
                  <TableCell className="font-mono font-semibold text-[#9e1b24]">{row.count}</TableCell>
                  <TableCell className="text-sm text-[#5c5b57]">{row.positioning}</TableCell>
                  <TableCell className="text-sm">{row.dreamWorkspace}</TableCell>
                  <TableCell className="text-sm text-[#5c5b57]">{row.primaryChannels}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
