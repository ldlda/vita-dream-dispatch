import { useState } from 'react';
import {
  DEFAULT_LIST_FIELDS,
  PROMOTED_CHAT_PROMPT,
  WALKTHROUGH_SCREENS,
} from './data';

type StudioMode = 'today' | 'redesigned';
type DockTab = 'step' | 'ask' | 'files';
type SelectedNodeId = 'write-1' | 'repeat-1' | 'image-1' | 'approve-1';
type BindingMode = 'typed-list' | 'broken-dot';

export function FlowRedesignStudio() {
  const [mode, setMode] = useState<StudioMode>('today');
  const [screenIdx, setScreenIdx] = useState(0);
  const [selectedPinId, setSelectedPinId] = useState(WALKTHROUGH_SCREENS[0].pins[0].id);

  // Redesigned prototype state
  const [promoted, setPromoted] = useState(false);
  const [dockTab, setDockTab] = useState<DockTab>('step');
  const [selectedNode, setSelectedNode] = useState<SelectedNodeId>('repeat-1');
  const [batchSize, setBatchSize] = useState(3);
  const [bindingMode, setBindingMode] = useState<BindingMode>('typed-list');
  const [askDreamApplied, setAskDreamApplied] = useState(false);

  const activeScreen = WALKTHROUGH_SCREENS[screenIdx];
  const activePin =
    activeScreen.pins.find((p) => p.id === selectedPinId) ?? activeScreen.pins[0];

  const handleSelectScreen = (idx: number) => {
    setScreenIdx(idx);
    setSelectedPinId(WALKTHROUGH_SCREENS[idx].pins[0].id);
  };

  const estCredits = 1 + batchSize * 4; // 1 credit Write + 4 credits per Image render
  const isBlocked = bindingMode === 'broken-dot';

  return (
    <section
      id="studio"
      className="wf-studio"
      aria-label="Interactive current-state audit and redesigned Dream workflow prototype"
    >
      <div className="wf-studio-bar">
        <div className="wf-mode-switch" role="tablist" aria-label="Flow comparison mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'today'}
            data-active={mode === 'today'}
            data-tone="defect"
            className="wf-mode-btn"
            onClick={() => setMode('today')}
          >
            Today on Dream (4 live screens · 9 defects)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'redesigned'}
            data-active={mode === 'redesigned'}
            data-tone="fix"
            className="wf-mode-btn"
            onClick={() => setMode('redesigned')}
          >
            Redesigned Flow (Interactive Prototype)
          </button>
        </div>

        <span className="wf-bar-meta">
          {mode === 'today'
            ? 'Captured live on dream.vita.day · 1280×800 · 0 credits spent'
            : 'Single-rail dock · 12/12 nodes · 0 raw JSON · preflight gated'}
        </span>
      </div>

      {mode === 'today' ? (
        <div className="wf-walk-grid">
          <div className="wf-stage-pane">
            <div className="wf-screen-tabs" role="tablist" aria-label="Walkthrough steps">
              {WALKTHROUGH_SCREENS.map((scr, idx) => (
                <button
                  key={scr.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === screenIdx}
                  data-active={idx === screenIdx}
                  className="wf-screen-tab"
                  onClick={() => handleSelectScreen(idx)}
                >
                  {scr.step}: {scr.id === 'home-silo'
                    ? 'Home / Chat'
                    : scr.id === 'empty-canvas'
                      ? 'Blank Canvas'
                      : scr.id === 'write-wall'
                        ? 'Write Inspector'
                        : 'Repeat Collision'}
                </button>
              ))}
            </div>

            <div className="wf-shot-frame">
              <img
                src={activeScreen.imageUrl}
                alt={activeScreen.imageAlt}
                className="wf-shot-img"
                width={1280}
                height={800}
                loading="eager"
              />
              {activeScreen.pins.map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  className="wf-pin"
                  style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                  data-selected={pin.id === activePin.id}
                  aria-label={`Defect ${pin.num}: ${pin.label}`}
                  onClick={() => setSelectedPinId(pin.id)}
                >
                  {pin.num}
                </button>
              ))}
            </div>

            <div className="wf-shot-route">
              <span>{activeScreen.route}</span>
              <span>Click numbered pins to inspect each failure</span>
            </div>
          </div>

          <div className="wf-notes-pane">
            <h2 className="wf-notes-title">{activeScreen.title}</h2>
            <p className="wf-notes-summary">{activeScreen.frictionSummary}</p>

            <div className="wf-pin-list">
              {activeScreen.pins.map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  className="wf-pin-card"
                  data-selected={pin.id === activePin.id}
                  onClick={() => setSelectedPinId(pin.id)}
                >
                  <div className="wf-pin-card-head">
                    <span className="wf-pin-card-label">
                      #{pin.num} {pin.label}
                    </span>
                    <span className="wf-severity-tag">{pin.severity}</span>
                  </div>
                  <p className="wf-pin-card-body">{pin.detail}</p>
                  {pin.wireEvidence ? (
                    <div className="wf-wire-pill">{pin.wireEvidence}</div>
                  ) : null}
                </button>
              ))}
            </div>

            <div style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
              <button
                type="button"
                className="wf-action-btn"
                onClick={() => setMode('redesigned')}
              >
                Open redesigned prototype
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="wf-proto-grid">
          <div className="wf-proto-canvas">
            <div className="wf-proto-topbar">
              <div>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.96rem' }}>
                  {promoted
                    ? 'Winter Espresso Tonic — 3-Variant Batch'
                    : 'Dream Chat Session · Ready to promote'}
                </strong>
                <div style={{ fontSize: '0.78rem', color: 'var(--wf-muted)' }}>
                  {promoted
                    ? 'Auto-extracted from Chat turn #4 · Zero overlapping panels'
                    : 'Click "Promote to Batch Workflow" to see the 1-click handoff'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {!promoted ? (
                  <button
                    type="button"
                    className="wf-action-btn"
                    onClick={() => {
                      setPromoted(true);
                      setSelectedNode('repeat-1');
                      setDockTab('step');
                    }}
                  >
                    Promote to Batch Workflow
                  </button>
                ) : (
                  <button
                    type="button"
                    className="wf-action-btn"
                    data-variant="ghost"
                    onClick={() => {
                      setPromoted(false);
                      setAskDreamApplied(false);
                      setBindingMode('typed-list');
                    }}
                  >
                    Reset to Chat
                  </button>
                )}
              </div>
            </div>

            {!promoted ? (
              <div className="wf-node-chain">
                <div className="wf-node-card" style={{ cursor: 'default' }}>
                  <div className="wf-node-head">
                    <span className="wf-node-name">You (Dream Chat · Turn 4)</span>
                    <span className="wf-node-pill">1 creative approved</span>
                  </div>
                  <p className="wf-node-sub" style={{ margin: 0 }}>
                    “{PROMOTED_CHAT_PROMPT}”
                  </p>
                </div>

                <div className="wf-node-card" style={{ cursor: 'default' }}>
                  <div className="wf-node-head">
                    <span className="wf-node-name">Dream Agent Output</span>
                    <span className="wf-node-pill">Brand: World War P · 9:16</span>
                  </div>
                  <p className="wf-node-sub" style={{ margin: 0 }}>
                    Generated 1 winning 9:16 poster + native keyframe preview strip (no manual
                    ffmpeg workaround). Action bar offers <strong>Promote to Batch Workflow</strong>{' '}
                    right beside Download and Share.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="wf-node-chain">
                  <button
                    type="button"
                    className="wf-node-card"
                    data-selected={selectedNode === 'write-1'}
                    onClick={() => {
                      setSelectedNode('write-1');
                      setDockTab('step');
                    }}
                  >
                    <div className="wf-node-head">
                      <span className="wf-node-name">1. Write — Scene Plan</span>
                      <span className="wf-node-pill">
                        List ({DEFAULT_LIST_FIELDS.length} fields · persisted)
                      </span>
                    </div>
                    <span className="wf-node-sub">
                      Auto-promoted from Document to List when Repeat attached. Fields:{' '}
                      <code>scene</code>, <code>headline</code>, <code>lighting</code>.
                    </span>
                  </button>

                  <button
                    type="button"
                    className="wf-node-card"
                    data-selected={selectedNode === 'repeat-1'}
                    onClick={() => {
                      setSelectedNode('repeat-1');
                      setDockTab('step');
                    }}
                  >
                    <div className="wf-node-head">
                      <span className="wf-node-name">2. Repeat — For each variant ({batchSize}×)</span>
                      <span
                        className="wf-node-pill"
                        data-tone={isBlocked ? 'warn' : undefined}
                      >
                        {isBlocked
                          ? '@step:write-1.nonexistent (Blocked!)'
                          : 'over: @step:write-1 (Array<Scene>)'}
                      </span>
                    </div>
                    <span className="wf-node-sub">
                      Typed upstream list binding — zero raw JSON, zero silent dot-path bypass.
                    </span>
                  </button>

                  <button
                    type="button"
                    className="wf-node-card"
                    data-nested="true"
                    data-selected={selectedNode === 'image-1'}
                    onClick={() => {
                      setSelectedNode('image-1');
                      setDockTab('step');
                    }}
                  >
                    <div className="wf-node-head">
                      <span className="wf-node-name">2a. Image — Render 9:16 Poster</span>
                      <span className="wf-node-pill">
                        @step:item.scene · @step:item.lighting
                      </span>
                    </div>
                    <span className="wf-node-sub">
                      Inherits Brand guidelines &amp; 9:16 aspect ratio from Chat turn #4.
                    </span>
                  </button>

                  <button
                    type="button"
                    className="wf-node-card"
                    data-selected={selectedNode === 'approve-1'}
                    onClick={() => {
                      setSelectedNode('approve-1');
                      setDockTab('step');
                    }}
                  >
                    <div className="wf-node-head">
                      <span className="wf-node-name">3. Approve — Creative Sign-Off</span>
                      <span className="wf-node-pill">
                        In palette (12/12) · Owner prefilled
                      </span>
                    </div>
                    <span className="wf-node-sub">
                      Visible in + Add step and pre-seeded with the brand owner so it never
                      self-fails validation with approvers: [].
                    </span>
                  </button>
                </div>

                <div
                  className="wf-preflight"
                  data-status={isBlocked ? 'blocked' : 'ready'}
                  role="status"
                >
                  <div>
                    <strong>
                      {isBlocked
                        ? 'Preflight blocked (32ms): Unresolved field ".nonexistent" on write-1'
                        : `Preflight passed (32ms) · Est. cost: ${estCredits} credits (${batchSize} renders)`}
                    </strong>
                    <div style={{ fontSize: '0.77rem', color: 'var(--wf-muted)' }}>
                      {isBlocked
                        ? 'Run is disabled until the reference matches a real List step — 0 credits wasted.'
                        : 'All 4 nodes valid · Schema persisted · Credit cap enforced before execution.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="wf-action-btn"
                    disabled={isBlocked}
                    onClick={() => setDockTab('ask')}
                  >
                    {isBlocked ? 'Fix ref to run' : `Run batch (${estCredits} cr)`}
                  </button>
                </div>
              </>
            )}
          </div>

          <aside className="wf-dock" aria-label="Single-rail docked inspector">
            <div className="wf-dock-tabs" role="tablist" aria-label="Right rail mode">
              <button
                type="button"
                role="tab"
                aria-selected={dockTab === 'step'}
                data-active={dockTab === 'step'}
                className="wf-dock-tab"
                onClick={() => setDockTab('step')}
              >
                Inspector
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dockTab === 'ask'}
                data-active={dockTab === 'ask'}
                className="wf-dock-tab"
                onClick={() => setDockTab('ask')}
              >
                Ask Dream
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={dockTab === 'files'}
                data-active={dockTab === 'files'}
                className="wf-dock-tab"
                onClick={() => setDockTab('files')}
              >
                Files
              </button>
            </div>

            {dockTab === 'step' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>
                    {selectedNode === 'write-1'
                      ? 'Write — Prompt first, visual List chips'
                      : selectedNode === 'repeat-1'
                        ? 'Repeat — Typed @step list binding'
                        : selectedNode === 'image-1'
                          ? 'Image — Guardrailed model & refs'
                          : 'Approve — Smart default reviewer'}
                  </strong>
                  <p style={{ fontSize: '0.82rem', color: 'var(--wf-muted)', margin: '0.25rem 0 0' }}>
                    Docked in one right rail — never floats on top of canvas nodes or clips the
                    step palette.
                  </p>
                </div>

                {selectedNode === 'write-1' ? (
                  <>
                    <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                      Output shape: List (auto-persisted on toggle)
                    </div>
                    <div className="wf-field-chip-row">
                      {DEFAULT_LIST_FIELDS.map((f) => (
                        <span key={f.id} className="wf-field-chip">
                          <strong>{f.name}</strong>
                          <span style={{ color: 'var(--wf-muted)' }}>{f.type}</span>
                        </span>
                      ))}
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--wf-muted)', margin: 0 }}>
                      System prompt is collapsed under “Advanced” so Prompt and Output Shape stay
                      above the fold on 1280×800 screens.
                    </p>
                  </>
                ) : selectedNode === 'repeat-1' ? (
                  <>
                    <label
                      htmlFor="wf-binding-select"
                      style={{ fontSize: '0.8rem', fontWeight: 600 }}
                    >
                      Repeat over (typed upstream picker)
                    </label>
                    <select
                      id="wf-binding-select"
                      className="wf-select"
                      value={bindingMode}
                      onChange={(e) => setBindingMode(e.target.value as BindingMode)}
                    >
                      <option value="typed-list">@step:write-1 — Scene Plan (List, valid)</option>
                      <option value="broken-dot">
                        Test legacy bug: @step:write-1.nonexistent (caught!)
                      </option>
                    </select>

                    <label
                      htmlFor="wf-batch-range"
                      style={{ fontSize: '0.8rem', fontWeight: 600 }}
                    >
                      Batch variants: {batchSize} items ({estCredits} est. credits)
                    </label>
                    <input
                      id="wf-batch-range"
                      type="range"
                      min={1}
                      max={8}
                      value={batchSize}
                      onChange={(e) => setBatchSize(Number(e.target.value))}
                    />
                  </>
                ) : (
                  <p style={{ fontSize: '0.83rem', color: 'var(--wf-muted)', margin: 0 }}>
                    {selectedNode === 'image-1'
                      ? 'Reference inputs validate asset/upload IDs and modality compatibility (e.g. audio vs. image refs) before Run is enabled.'
                      : 'Approve is now first-class in the 12-node palette and pre-fills the current workspace owner instead of an invalid empty approvers: [] array.'}
                  </p>
                )}
              </div>
            ) : dockTab === 'ask' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--wf-muted)' }}>
                  Ask Dream now shares the same 12-node schema as the canvas —{' '}
                  <code>foreach</code> is unlocked and validated against{' '}
                  <code>/workflows/validate</code> before proposing a diff.
                </div>

                <div className="wf-diff-card">
                  <strong>Proposed Diff · 0 errors</strong>
                  <span>
                    + Promote <code>write-1</code> to <code>List&lt;scene, headline, lighting&gt;</code>
                    <br />+ Insert <code>repeat-1</code> bound to <code>@step:write-1</code>
                    <br />+ Add <code>approve-1</code> assigned to Brand Owner
                  </span>
                  <button
                    type="button"
                    className="wf-action-btn"
                    onClick={() => {
                      setPromoted(true);
                      setAskDreamApplied(true);
                      setBindingMode('typed-list');
                    }}
                  >
                    {askDreamApplied ? 'Applied to canvas' : 'Approve & apply 3 changes'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '0.83rem', color: 'var(--wf-muted)' }}>
                <strong>Files</strong> shares the same docked rail as Inspector and Ask Dream —
                switching tabs never stacks two drawers vertically or clips Ask Dream’s suggestion
                pills.
              </div>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
