import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CONTRACT_HASHES,
  LIVE_SMOKE_TEST,
  WORKFLOWS,
  type WorkflowSpec,
} from '../data/dispatchData';

type HostMode = 'headless' | 'widget';
type OutputTab = 'schema' | 'plan' | 'response';

const SHIM_REPO_URL = 'https://github.com/ldlda/vita-dream-dispatch/tree/main/shim';

const SHORT_STEP_LABELS: Record<string, string> = {
  image_styleframe: 'Styleframe',
  image_character_sheet: 'Char sheet',
  repeat_keyframes: 'Keyframes',
  repeat_clips: 'Video clips',
  voice_narration: 'Voice-over',
  image_poster: 'Poster',
  finalize_bundle: 'Finalize',
  video_adaptive_grade: 'Adaptive grade',
};

interface CreditChartPoint {
  id: string;
  shortLabel: string;
  label: string;
  stepCredits: number;
  cumulativeCredits: number;
  overCap: boolean;
}

interface CreditTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: CreditChartPoint }>;
  maxCredits: number;
}

function CreditChartTooltip({ active, payload, maxCredits }: CreditTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  return (
    <div className="wb-chart-tooltip">
      <div className="wb-chart-tooltip-title">{pt.label}</div>
      <div className="wb-chart-tooltip-row">
        <span>Step cost</span>
        <strong>{pt.stepCredits.toLocaleString('en-US')} cr</strong>
      </div>
      <div className="wb-chart-tooltip-row">
        <span>Cumulative</span>
        <strong className={pt.overCap ? 'wb-text-amber' : 'wb-text-emerald'}>
          {pt.cumulativeCredits.toLocaleString('en-US')} cr
        </strong>
      </div>
      <div className="wb-chart-tooltip-row">
        <span>maxCredits cap</span>
        <span>{maxCredits.toLocaleString('en-US')} cr</span>
      </div>
    </div>
  );
}

function formatCredits(n: number): string {
  return n.toLocaleString('en-US');
}

export function WorkflowCompiler() {
  const [workflowId, setWorkflowId] = useState<WorkflowSpec['id']>('short_film_preprod');
  const [hostMode, setHostMode] = useState<HostMode>('headless');
  const [activeTab, setActiveTab] = useState<OutputTab>('plan');
  const [dryRun, setDryRun] = useState<boolean>(true);

  // Inputs for short_film_preprod
  const [concept, setConcept] = useState<string>(
    'Rain-soaked Tokyo ramen counter at 3 AM, handheld 35mm anamorphic.',
  );
  const [characterRef, setCharacterRef] = useState<string>('asset:chef_kenji_v2');
  const [shotCount, setShotCount] = useState<number>(4);
  const [voiceStyle, setVoiceStyle] = useState<string>('cinematic narrator');

  // Inputs for cinematic_color_grade
  const [sourceVideoRef, setSourceVideoRef] = useState<string>('artifact:demo_clip_01');
  const [colorGradingStyle, setColorGradingStyle] = useState<string>('Teal & Orange Kodak 2383');
  const [aspectRatio, setAspectRatio] = useState<string>('16:9');

  // Budget cap
  const [maxCredits, setMaxCredits] = useState<number>(2000);

  const workflow = WORKFLOWS[workflowId];

  const handleSelectWorkflow = (nextId: WorkflowSpec['id']) => {
    setWorkflowId(nextId);
    setMaxCredits(WORKFLOWS[nextId].defaultMaxCredits);
  };

  const applyCapturedScenario = (kind: 'pass' | 'block') => {
    setWorkflowId('cinematic_color_grade');
    setSourceVideoRef('artifact:demo_clip_01');
    setColorGradingStyle('Teal & Orange Kodak 2383');
    setAspectRatio('16:9');
    setDryRun(true);
    setHostMode('headless');
    setMaxCredits(kind === 'pass' ? 5000 : 1000);
    setActiveTab('response');
  };

  const computedSteps = useMemo(() => {
    return workflow.steps.map((step, index) => {
      const repeatCount = step.countFrom === 'shotCount' ? shotCount : 1;
      const credits =
        step.unitCredits !== undefined ? step.unitCredits * repeatCount : step.estCredits;
      const hash = step.dispatchOp ? CONTRACT_HASHES[step.dispatchOp] ?? null : null;
      return {
        stepNumber: index + 1,
        ...step,
        repeatCount,
        credits,
        contractHash: hash,
      };
    });
  }, [workflow, shotCount]);

  const estimatedCredits = useMemo(
    () => computedSteps.reduce((acc, s) => acc + s.credits, 0),
    [computedSteps],
  );

  const guardPassed = estimatedCredits <= maxCredits;

  const creditChartData = useMemo<CreditChartPoint[]>(() => {
    let running = 0;
    return computedSteps
      .filter((step) => step.credits > 0)
      .map((step) => {
        running += step.credits;
        const baseShort = SHORT_STEP_LABELS[step.id] ?? step.type;
        const shortLabel =
          step.countFrom === 'shotCount' ? `${baseShort} ×${step.repeatCount}` : baseShort;
        return {
          id: step.id,
          shortLabel,
          label:
            step.countFrom === 'shotCount'
              ? `${step.label} (×${step.repeatCount})`
              : step.label,
          stepCredits: step.credits,
          cumulativeCredits: running,
          overCap: running > maxCredits,
        };
      });
  }, [computedSteps, maxCredits]);

  const chartMaxY = useMemo(() => {
    const raw = Math.max(estimatedCredits, maxCredits, 500);
    return Math.ceil((raw * 1.15) / 250) * 250;
  }, [estimatedCredits, maxCredits]);

  const activeInputs = useMemo(() => {
    if (workflowId === 'short_film_preprod') {
      return {
        concept,
        ...(characterRef.trim() ? { characterRef: characterRef.trim() } : {}),
        shotCount,
        voiceStyle,
      };
    }
    return {
      sourceVideoRef,
      colorGradingStyle,
      aspectRatio,
    };
  }, [
    workflowId,
    concept,
    characterRef,
    shotCount,
    voiceStyle,
    sourceVideoRef,
    colorGradingStyle,
    aspectRatio,
  ]);

  const compiledToolSchema = useMemo(() => {
    const properties: Record<string, Record<string, unknown>> = {};
    const required: string[] = [];

    for (const [key, spec] of Object.entries(workflow.inputs)) {
      const prop: Record<string, unknown> = {
        type: spec.type,
        description: spec.description,
      };
      if (spec.minLength !== undefined) prop.minLength = spec.minLength;
      if (spec.default !== undefined) prop.default = spec.default;
      if (spec.minimum !== undefined) prop.minimum = spec.minimum;
      if (spec.maximum !== undefined) prop.maximum = spec.maximum;
      properties[key] = prop;
      if (spec.required) required.push(key);
    }

    properties.maxCredits = {
      type: 'integer',
      default: workflow.defaultMaxCredits,
      description: 'Hard credit ceiling checked before any render operation runs.',
    };
    properties.dryRun = {
      type: 'boolean',
      default: true,
      description: 'Return compiled execution plan and credit estimate without spending credits.',
    };

    return {
      name: workflow.toolName,
      description: workflow.description,
      annotations: {
        oauthScope: workflow.oauthScope,
        headlessCapable: true,
        progressivePanel: hostMode === 'widget' ? 'progress' : null,
      },
      inputSchema: {
        type: 'object',
        required,
        properties,
      },
    };
  }, [workflow, hostMode]);

  const responsePayload = useMemo(() => {
    if (!guardPassed) {
      return {
        workflowId: workflow.id,
        status: 'blocked_by_credit_guard',
        estimatedCredits,
        maxCredits,
        creditsSaved: estimatedCredits,
        nextAction:
          workflow.id === 'short_film_preprod'
            ? 'Raise maxCredits or lower shotCount before retrying.'
            : `Raise maxCredits to at least ${estimatedCredits} before retrying.`,
      };
    }

    const base = {
      workflowId: workflow.id,
      name: workflow.name,
      dryRun,
      creditGuard: 'passed',
      estimatedCredits,
      maxCredits,
      inputs: activeInputs,
      stepCount: computedSteps.length,
      jobHandle: dryRun ? null : `job_${workflow.id}_8f3a1c`,
      signedArtifacts: dryRun
        ? []
        : [
            {
              role: workflow.id === 'short_film_preprod' ? 'storyboard_bundle' : 'graded_master',
              url: `https://dream.vita.day/signed/${workflow.id}/output.mp4?expires=3600`,
            },
          ],
    };

    if (hostMode === 'headless') {
      return {
        ...base,
        headlessFallback: {
          panel: 'progress',
          webUrl: 'https://dream.vita.day/brands/default/gallery',
          summary:
            'Render progress panel requested (requestId=pending). Poll with check_render_status in headless mode.',
          headlessAction: 'check_render_status',
        },
      };
    }

    return {
      ...base,
      uiPanel: {
        optional: true,
        panel: 'progress',
        resourceUri: 'ui://vita-dream/mcp-app.html',
        fallbackWebUrl: 'https://dream.vita.day/brands/default/gallery',
      },
    };
  }, [guardPassed, workflow, estimatedCredits, maxCredits, dryRun, activeInputs, computedSteps, hostMode]);

  return (
    <section
      id="compiler-workbench"
      className="workbench"
      aria-label="Workflow-to-MCP Compiler and Credit Guard Playground"
    >
      <div className="workbench-header">
        <div>
          <h2 className="workbench-title">Workflow-to-MCP Compiler &amp; Credit Guard</h2>
          <p className="workbench-subtitle">
            Toggle a real Dream workflow, adjust its inputs and credit ceiling, and inspect what
            Dispatch hands an external AI in headless versus widget hosts.
          </p>
        </div>

        <div className="workbench-switchers">
          <div className="segmented" role="group" aria-label="Select Dream workflow">
            <button
              type="button"
              className={workflowId === 'short_film_preprod' ? 'seg-btn active' : 'seg-btn'}
              onClick={() => handleSelectWorkflow('short_film_preprod')}
            >
              Short film pre-prod (9:16)
            </button>
            <button
              type="button"
              className={workflowId === 'cinematic_color_grade' ? 'seg-btn active' : 'seg-btn'}
              onClick={() => handleSelectWorkflow('cinematic_color_grade')}
            >
              Cinematic color grade
            </button>
          </div>

          <div className="segmented" role="group" aria-label="Select MCP host mode">
            <button
              type="button"
              className={hostMode === 'headless' ? 'seg-btn active' : 'seg-btn'}
              onClick={() => setHostMode('headless')}
            >
              Headless / IDE
            </button>
            <button
              type="button"
              className={hostMode === 'widget' ? 'seg-btn active' : 'seg-btn'}
              onClick={() => setHostMode('widget')}
            >
              Widget / Chat
            </button>
          </div>
        </div>
      </div>

      <div className="workbench-body">
        {/* Left pane: Ask-node inputs & credit cap */}
        <div className="wb-controls">
          <div className="wb-pane-header">
            <span className="wb-pane-title">Compiled inputs from Ask nodes</span>
            <span className="wb-scope-pill">
              <code>{workflow.oauthScope}</code>
            </span>
          </div>

          {workflowId === 'short_film_preprod' ? (
            <div className="wb-form">
              <label className="wb-field">
                <span>
                  <code>concept</code> (required)
                </span>
                <textarea
                  rows={2}
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                />
              </label>

              <label className="wb-field">
                <span>
                  <code>characterRef</code> (optional)
                </span>
                <input
                  type="text"
                  value={characterRef}
                  onChange={(e) => setCharacterRef(e.target.value)}
                />
              </label>

              <label className="wb-field">
                <div className="wb-range-row">
                  <span>
                    <code>shotCount</code> (drives Repeat nodes)
                  </span>
                  <strong>{shotCount} shots</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={shotCount}
                  onChange={(e) => setShotCount(Number(e.target.value))}
                />
              </label>

              <label className="wb-field">
                <span>
                  <code>voiceStyle</code>
                </span>
                <input
                  type="text"
                  value={voiceStyle}
                  onChange={(e) => setVoiceStyle(e.target.value)}
                />
              </label>
            </div>
          ) : (
            <div className="wb-form">
              <label className="wb-field">
                <span>
                  <code>sourceVideoRef</code> (required)
                </span>
                <input
                  type="text"
                  value={sourceVideoRef}
                  onChange={(e) => setSourceVideoRef(e.target.value)}
                />
              </label>

              <label className="wb-field">
                <span>
                  <code>colorGradingStyle</code> (required)
                </span>
                <input
                  type="text"
                  value={colorGradingStyle}
                  onChange={(e) => setColorGradingStyle(e.target.value)}
                />
              </label>

              <label className="wb-field">
                <span>
                  <code>aspectRatio</code>
                </span>
                <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)}>
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                  <option value="2.39:1">2.39:1</option>
                </select>
              </label>
            </div>
          )}

          <div className="wb-budget-box">
            <label className="wb-field">
              <div className="wb-range-row">
                <span>
                  <code>maxCredits</code> ceiling
                </span>
                <strong>{formatCredits(maxCredits)} credits</strong>
              </div>
              <input
                type="range"
                min={200}
                max={workflow.maxSliderCredits}
                step={50}
                value={maxCredits}
                onChange={(e) => setMaxCredits(Number(e.target.value))}
              />
            </label>

            <label className="wb-checkbox">
              <input
                type="checkbox"
                checked={dryRun}
                onChange={(e) => setDryRun(e.target.checked)}
              />
              <span>
                <code>dryRun: true</code> (plan and estimate without spending credits)
              </span>
            </label>

            <div
              className={guardPassed ? 'guard-verdict guard-pass' : 'guard-verdict guard-block'}
              role="status"
              aria-live="polite"
            >
              <div className="guard-headline">
                {guardPassed ? 'Credit guard passed' : 'Blocked by credit guard'}
              </div>
              <p className="guard-detail">
                {guardPassed
                  ? `Estimated ${formatCredits(estimatedCredits)} credits fits inside your ${formatCredits(maxCredits)} cap.`
                  : `Requires ${formatCredits(estimatedCredits)} credits, above your ${formatCredits(maxCredits)} cap. Execution halted before any render op — ${formatCredits(estimatedCredits)} credits saved.`}
              </p>
            </div>

            <div className="wb-presets">
              <span className="wb-presets-label">Replay live smoke-test cases:</span>
              <div className="wb-preset-buttons">
                <button
                  type="button"
                  className="wb-preset-btn"
                  onClick={() => applyCapturedScenario('pass')}
                >
                  Dry-run pass (5,000 cap)
                </button>
                <button
                  type="button"
                  className="wb-preset-btn"
                  onClick={() => applyCapturedScenario('block')}
                >
                  Guard block (1,000 cap)
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right pane: Compiled tool schema / Dry-run plan / Host response */}
        <div className="wb-output">
          <div className="wb-tabs" role="tablist" aria-label="Compiled output views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'plan'}
              className={activeTab === 'plan' ? 'wb-tab active' : 'wb-tab'}
              onClick={() => setActiveTab('plan')}
            >
              Dry-run plan ({computedSteps.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'schema'}
              className={activeTab === 'schema' ? 'wb-tab active' : 'wb-tab'}
              onClick={() => setActiveTab('schema')}
            >
              MCP tool schema
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'response'}
              className={activeTab === 'response' ? 'wb-tab active' : 'wb-tab'}
              onClick={() => setActiveTab('response')}
            >
              Host response ({hostMode === 'headless' ? 'Headless' : 'Widget'})
            </button>
          </div>

          <div className="wb-panel" role="tabpanel">
            {activeTab === 'plan' && (
              <div className="plan-view">
                <div className="plan-summary">
                  <span>
                    Tool: <code>{workflow.toolName}</code>
                  </span>
                  <span>
                    Total estimate: <strong>{formatCredits(estimatedCredits)} credits</strong>
                  </span>
                </div>

                <div
                  className="wb-credit-chart"
                  aria-label="Live cumulative credit spend against maxCredits ceiling"
                >
                  <div className="wb-chart-header">
                    <span className="wb-chart-title">Cumulative credit spend vs. maxCredits cap</span>
                    <span className="wb-chart-legend">
                      <span className="wb-dot wb-dot-ok" /> Within cap
                      <span className="wb-dot wb-dot-over" /> Over cap
                    </span>
                  </div>
                  <div className="wb-chart-canvas">
                    <ResponsiveContainer width="100%" height={164}>
                      <BarChart
                        data={creditChartData}
                        margin={{ top: 14, right: 12, left: 0, bottom: 2 }}
                        barCategoryGap="26%"
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#223047" vertical={false} />
                        <XAxis
                          dataKey="shortLabel"
                          tick={{
                            fill: '#94a3b8',
                            fontSize: 11,
                            fontFamily: 'IBM Plex Sans, sans-serif',
                          }}
                          axisLine={{ stroke: '#28354b' }}
                          tickLine={false}
                          interval={0}
                        />
                        <YAxis
                          domain={[0, chartMaxY]}
                          width={52}
                          tickFormatter={(v: number) =>
                            v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, '')}k` : `${v}`
                          }
                          tick={{
                            fill: '#94a3b8',
                            fontSize: 11,
                            fontFamily: 'JetBrains Mono, monospace',
                          }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                          content={<CreditChartTooltip maxCredits={maxCredits} />}
                        />
                        <ReferenceLine
                          y={maxCredits}
                          stroke={guardPassed ? '#34d399' : '#fbbf24'}
                          strokeDasharray="5 4"
                          strokeWidth={1.75}
                          label={{
                            value: `Cap ${formatCredits(maxCredits)} cr`,
                            position: 'insideTopRight',
                            fill: guardPassed ? '#34d399' : '#fbbf24',
                            fontSize: 11,
                            fontFamily: 'JetBrains Mono, monospace',
                          }}
                        />
                        <Bar
                          dataKey="cumulativeCredits"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={44}
                          isAnimationActive={false}
                        >
                          {creditChartData.map((pt, idx) => (
                            <Cell
                              key={pt.id}
                              fill={
                                pt.overCap
                                  ? '#fbbf24'
                                  : idx === creditChartData.length - 1
                                    ? '#34d399'
                                    : '#38bdf8'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <ol className="step-list">
                  {computedSteps.map((s) => (
                    <li key={s.id} className="step-row">
                      <span className="step-num">{s.stepNumber}</span>
                      <div className="step-main">
                        <div className="step-top">
                          <span className={`node-tag node-${s.type.toLowerCase()}`}>{s.type}</span>
                          <span className="step-label">
                            {s.label}
                            {s.countFrom === 'shotCount' ? ` (×${s.repeatCount})` : ''}
                          </span>
                        </div>
                        <div className="step-meta">
                          {s.dispatchOp ? (
                            <>
                              <span>
                                op: <code>{s.dispatchOp}</code>
                              </span>
                              {s.contractHash && (
                                <span>
                                  hash: <code>{s.contractHash.slice(0, 12)}…</code>
                                </span>
                              )}
                            </>
                          ) : (
                            <span>Server-side workflow step (no external tool round-trip)</span>
                          )}
                        </div>
                      </div>
                      <span className="step-cost">
                        {s.credits > 0 ? `${formatCredits(s.credits)} cr` : '0 cr'}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {activeTab === 'schema' && (
              <pre className="code-block">
                <code>{JSON.stringify(compiledToolSchema, null, 2)}</code>
              </pre>
            )}

            {activeTab === 'response' && (
              <div className="response-view">
                <p className="response-note">
                  {hostMode === 'headless'
                    ? 'Headless / IDE host: returns structured job state and a web fallback URL without requiring a 195 KB iframe.'
                    : 'Widget / Chat host: returns the same structured JSON plus an optional uiPanel hint for progressive enhancement.'}
                </p>
                <pre className="code-block">
                  <code>{JSON.stringify(responsePayload, null, 2)}</code>
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live smoke-test verification footer inside the workbench */}
      <div className="workbench-proof">
        <div className="proof-header">
          <div>
            <h3 className="proof-title">Verified against live Dispatch</h3>
            <p className="proof-meta">
              Captured {LIVE_SMOKE_TEST.timestampUtc} via{' '}
              <code>{LIVE_SMOKE_TEST.bridge}</code> against{' '}
              <code>{LIVE_SMOKE_TEST.upstream}</code> (<code>cf-ray {LIVE_SMOKE_TEST.cfRay}</code>
              ).
            </p>
          </div>
          <a
            className="proof-link"
            href={SHIM_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Inspect the Python stdio bridge
          </a>
        </div>

        <div className="proof-table-wrap">
          <table className="proof-table">
            <thead>
              <tr>
                <th>Check</th>
                <th>Observed result</th>
                <th>Latency</th>
                <th>What it proves</th>
              </tr>
            </thead>
            <tbody>
              {LIVE_SMOKE_TEST.metrics.map((m) => (
                <tr key={m.check}>
                  <td>
                    <code>{m.check}</code>
                  </td>
                  <td>{m.result}</td>
                  <td className="num-cell">{m.latency}</td>
                  <td>{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
