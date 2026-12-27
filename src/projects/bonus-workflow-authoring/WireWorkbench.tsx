import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CAPTURED_WIRE_EVENTS,
  SYNC_COMPARISON_SNIPPETS,
  VALIDATOR_SCENARIOS,
  type ValidatorScenarioId,
} from './data';

type WorkbenchTab = 'wire-trace' | 'validator' | 'sync-diff';

const WORKBENCH_TABS: { id: WorkbenchTab; label: string }[] = [
  { id: 'wire-trace', label: '1. Live Ask Dream wire trace' },
  { id: 'validator', label: '2. 42 ms /validate dry-run' },
  { id: 'sync-diff', label: '3. Local JSON vs. chatty RPC' },
];

export function WireWorkbench() {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('wire-trace');
  const [eventIdx, setEventIdx] = useState<number>(3); // Start on check_changes so reader sees the punchline fast
  const [scenarioId, setScenarioId] = useState<ValidatorScenarioId>('source-drift');
  const [compareMode, setCompareMode] = useState<'askDream' | 'chattyMcp' | 'localJson'>('localJson');

  const currentEvent = CAPTURED_WIRE_EVENTS[eventIdx] ?? CAPTURED_WIRE_EVENTS[0];
  const currentScenario =
    VALIDATOR_SCENARIOS.find((s) => s.id === scenarioId) ?? VALIDATOR_SCENARIOS[0];

  return (
    <section id="wire-workbench" className="wa-workbench" aria-label="Interactive workflow authoring protocol workbench">
      <div className="wa-workbench-bar">
        <div className="wa-workbench-meta">
          <span className="wa-live-dot" aria-hidden="true" />
          <span className="wa-workbench-title">Live capture · dream.vita.day workflow endpoints</span>
        </div>
        <div className="wa-workbench-pills">
          <Badge variant="outline" className="font-mono text-[11px]">
            /assistant: 4 private tools
          </Badge>
          <Badge variant="outline" className="font-mono text-[11px]">
            /api/mcp: 0/16 workflow ops
          </Badge>
          <Badge variant="outline" className="font-mono text-[11px] border-[#1b6b4a]/40 text-[#1b6b4a]">
            /validate: 42 ms
          </Badge>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as WorkbenchTab)}>
        <div className="wa-tabs-mobile sm:hidden">
          <Select value={activeTab} onValueChange={(v) => setActiveTab(v as WorkbenchTab)}>
            <SelectTrigger className="w-full bg-white" aria-label="Select workbench view">
              <SelectValue placeholder="Select view" />
            </SelectTrigger>
            <SelectContent position="popper">
              {WORKBENCH_TABS.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <TabsList className="hidden sm:grid sm:w-full sm:grid-cols-3 group-data-[orientation=horizontal]/tabs:h-auto gap-1 p-1 mb-3">
          {WORKBENCH_TABS.map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              className="h-auto whitespace-normal py-2 px-3 text-sm"
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* TAB 1: LIVE WIRE TRACE SCRUBBER */}
        <TabsContent value="wire-trace" className="mt-0">
          <div className="wa-split">
            <div className="wa-left-pane">
              <div className="wa-scrubber-head">
                <span className="wa-scrubber-label">
                  Frame {eventIdx + 1} of {CAPTURED_WIRE_EVENTS.length} · Turn {currentEvent.turn}
                </span>
                <span className="wa-mono-time">
                  t = {(currentEvent.timeMs / 1000).toFixed(2)}s
                  {currentEvent.durationMs ? ` (${currentEvent.durationMs} ms)` : ''}
                </span>
              </div>

              <div className="wa-slider-wrap">
                <Slider
                  min={0}
                  max={CAPTURED_WIRE_EVENTS.length - 1}
                  step={1}
                  value={[eventIdx]}
                  onValueChange={(vals) => setEventIdx(vals[0] ?? 0)}
                  aria-label="Scrub captured Ask Dream wire events"
                />
              </div>

              <div className="wa-event-list" role="listbox" aria-label="Captured SSE and HTTP events">
                {CAPTURED_WIRE_EVENTS.map((ev, idx) => {
                  const selected = idx === eventIdx;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => setEventIdx(idx)}
                      className={`wa-event-row ${selected ? 'is-active' : ''}`}
                    >
                      <span className="wa-event-time">{(ev.timeMs / 1000).toFixed(1)}s</span>
                      <span className="wa-event-copy">
                        <span className="wa-event-label">{ev.label}</span>
                        {ev.overheadFlag && (
                          <span className="wa-event-flag">{ev.overheadFlag}</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="wa-right-pane">
              <div className="wa-code-header">
                <code className="wa-endpoint">{currentEvent.endpoint}</code>
                <Badge
                  variant="outline"
                  className="font-mono text-[11px] bg-[#212B36] text-[#F0A367] border-[#334155]"
                >
                  {currentEvent.channel}
                </Badge>
              </div>
              <p className="wa-code-note">{currentEvent.note}</p>
              <pre className="wa-code-block">
                <code>{JSON.stringify(currentEvent.payload, null, 2)}</code>
              </pre>
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: LIVE 42MS VALIDATOR SANDBOX */}
        <TabsContent value="validator" className="mt-0">
          <div className="wa-scenario-bar" role="group" aria-label="Validator test scenarios">
            {VALIDATOR_SCENARIOS.map((sc) => (
              <Button
                key={sc.id}
                type="button"
                size="sm"
                variant={scenarioId === sc.id ? 'default' : 'outline'}
                onClick={() => setScenarioId(sc.id)}
              >
                {sc.shortLabel}
              </Button>
            ))}
          </div>

          <div className="wa-scenario-summary">
            <span>{currentScenario.summaryLine}</span>
            <Badge
              variant="outline"
              className={`font-mono text-[11px] shrink-0 ${
                currentScenario.badgeTone === 'error'
                  ? 'border-[#b91c1c]/40 text-[#b91c1c] bg-[#fef2f2]'
                  : 'border-[#1b6b4a]/40 text-[#1b6b4a] bg-[#edf7f2]'
              }`}
            >
              {currentScenario.badgeText}
            </Badge>
          </div>

          <div className="wa-val-grid">
            <div className="wa-code-card">
              <div className="wa-code-header">
                <code className="wa-endpoint">{currentScenario.snippetTitle}</code>
                <span className="wa-tag-muted">Input JSON</span>
              </div>
              <pre className="wa-code-block">
                <code>{currentScenario.snippet}</code>
              </pre>
            </div>

            <div className="wa-val-stack">
              <div className="wa-code-card">
                <div className="wa-code-header">
                  <code className="wa-endpoint">Observed today · dream.vita.day</code>
                  <span className="wa-tag-warn">HTTP {currentScenario.httpStatus} · {currentScenario.latencyMs} ms</span>
                </div>
                <pre className="wa-code-block wa-code-compact">
                  <code>{JSON.stringify(currentScenario.vitaLiveResponse, null, 2)}</code>
                </pre>
              </div>

              <div className="wa-code-card">
                <div className="wa-code-header">
                  <code className="wa-endpoint">Repairable contract (proposed)</code>
                  <span className="wa-tag-ok">Deterministic self-heal</span>
                </div>
                <pre className="wa-code-block wa-code-compact">
                  <code>{JSON.stringify(currentScenario.repairableResponse, null, 2)}</code>
                </pre>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* TAB 3: SYNC DIFF */}
        <TabsContent value="sync-diff" className="mt-0">
          <div className="wa-scenario-bar" role="group" aria-label="Authoring surface comparison">
            <Button
              type="button"
              size="sm"
              variant={compareMode === 'askDream' ? 'default' : 'outline'}
              onClick={() => setCompareMode('askDream')}
            >
              Ask Dream chat loop
            </Button>
            <Button
              type="button"
              size="sm"
              variant={compareMode === 'chattyMcp' ? 'default' : 'outline'}
              onClick={() => setCompareMode('chattyMcp')}
            >
              Chatty 27-verb RPC MCP
            </Button>
            <Button
              type="button"
              size="sm"
              variant={compareMode === 'localJson' ? 'default' : 'outline'}
              onClick={() => setCompareMode('localJson')}
            >
              Local workflow.json + thin sync
            </Button>
          </div>

          <div className="wa-code-card">
            <div className="wa-code-header">
              <code className="wa-endpoint">{SYNC_COMPARISON_SNIPPETS[compareMode].title}</code>
              <span className="wa-tag-muted">{SYNC_COMPARISON_SNIPPETS[compareMode].meta}</span>
            </div>
            <pre className="wa-code-block">
              <code>{SYNC_COMPARISON_SNIPPETS[compareMode].code}</code>
            </pre>
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
