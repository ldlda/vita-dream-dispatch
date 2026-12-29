import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Mic,
  Play,
  Plus,
  Repeat2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { PROMOTED_CHAT_PROMPT, WALKTHROUGH_SCREENS } from './data';

type StudioMode = 'today' | 'redesigned';
type SurfaceStage = 'chat' | 'canvas';
type DockTab = 'inspector' | 'ask' | 'files';
type OutputShape = 'document' | 'record' | 'list';
type NodeId = 'write-1' | 'repeat-1' | 'image-1' | 'speech-1' | 'approve-1';

interface SchemaField {
  id: string;
  name: string;
  type: 'Text' | 'Number' | 'Boolean';
}

interface AskProposal {
  id: string;
  prompt: string;
  summary: string;
  changes: string[];
  badge: string;
  apply: () => void;
}

const ALL_12_NODES = [
  { id: 'ask', label: 'Ask', tag: 'Input' },
  { id: 'write', label: 'Write', tag: 'Text' },
  { id: 'image', label: 'Image', tag: 'Visual' },
  { id: 'video', label: 'Video', tag: 'Motion' },
  { id: 'media', label: 'Media', tag: 'Asset' },
  { id: 'speech', label: 'Speech', tag: 'Audio' },
  { id: 'music', label: 'Music', tag: 'Audio' },
  { id: 'transcribe', label: 'Transcribe', tag: 'Audio' },
  { id: 'agent', label: 'Agent', tag: 'Tools' },
  { id: 'decide', label: 'Decide', tag: 'Branch' },
  { id: 'repeat', label: 'Repeat', tag: 'Loop' },
  { id: 'approve', label: 'Approve', tag: 'Restored 12/12' },
] as const;

const KEYFRAMES = [
  { ts: '0.0s', label: 'Frosted glass pour', note: 'Lighting OK', bg: 'linear-gradient(135deg,#1e293b,#334155 55%,#d97706)' },
  { ts: '2.0s', label: 'Citrus peel drop', note: 'Logo legible', bg: 'linear-gradient(135deg,#0f172a,#1e3a5f 55%,#f59e0b)' },
  { ts: '4.0s', label: 'Tonic fizz macro', note: 'Sharp focus', bg: 'linear-gradient(135deg,#134e4a,#0f766e 60%,#fef3c7)' },
  { ts: '6.0s', label: 'End-card lockup', note: 'Safe margins', bg: 'linear-gradient(135deg,#18181b,#27272a 60%,#14b8a6)' },
] as const;

const INITIAL_FIELDS: SchemaField[] = [
  { id: 'f-scene', name: 'scene', type: 'Text' },
  { id: 'f-headline', name: 'headline', type: 'Text' },
  { id: 'f-lighting', name: 'lighting', type: 'Text' },
];

export function FlowRedesignStudio() {
  const [mode, setMode] = useState<StudioMode>('redesigned');
  const [screenIdx, setScreenIdx] = useState(0);
  const [selectedPinId, setSelectedPinId] = useState(WALKTHROUGH_SCREENS[0].pins[0].id);

  // Redesigned prototype state
  const [stage, setStage] = useState<SurfaceStage>('canvas');
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<DockTab>('inspector');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState<NodeId>('repeat-1');

  // Write node live state
  const [writePrompt, setWritePrompt] = useState(
    'Break the winter espresso tonic brief into distinct 9:16 social scenes with headline copy and lighting direction.'
  );
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);
  const [outputShape, setOutputShape] = useState<OutputShape>('list');
  const [fields, setFields] = useState<SchemaField[]>(INITIAL_FIELDS);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<SchemaField['type']>('Text');
  const [showJsonPreview, setShowJsonPreview] = useState(false);

  // Repeat node live state
  const [repeatRef, setRepeatRef] = useState('@step:write-1');
  const [batchSize, setBatchSize] = useState(3);

  // Image + optional Speech + Approve state
  const [imagePrompt, setImagePrompt] = useState(
    '9:16 vertical product poster of winter espresso tonic: @step:item.scene, mood @step:item.lighting, overlay "@step:item.headline".'
  );
  const [hasSpeech, setHasSpeech] = useState(false);
  const [hasApprove, setHasApprove] = useState(true);
  const [approvers, setApprovers] = useState<string[]>(['LUONG DUC ANH (Owner)']);

  // Ask Dream live state
  const [askInput, setAskInput] = useState('');
  const [activeProposal, setActiveProposal] = useState<AskProposal | null>(null);
  const [askHistory, setAskHistory] = useState<string[]>([
    'Drafted Write (List) → Repeat → Image → Approve from Dream Chat turn #4.',
  ]);

  // Dry-run simulation state
  const [runPhase, setRunPhase] = useState<'idle' | 'write' | 'repeat' | 'approve' | 'done'>('idle');
  const [runItemIdx, setRunItemIdx] = useState(0);

  // Live preflight validator (mirrors fixed POST /workflows/validate)
  const validationIssues = useMemo(() => {
    const issues: Array<{ node: NodeId; code: string; message: string; fixLabel?: string; fix?: () => void }> = [];
    const trimmed = repeatRef.trim();

    if (!writePrompt.trim()) {
      issues.push({
        node: 'write-1',
        code: 'empty_prompt',
        message: 'Write prompt cannot be empty.',
      });
    }

    if (!trimmed) {
      issues.push({
        node: 'repeat-1',
        code: 'missing_over',
        message: 'Repeat requires an upstream List step.',
        fixLabel: 'Bind @step:write-1',
        fix: () => setRepeatRef('@step:write-1'),
      });
    } else if (/^@step:write-1[./]/.test(trimmed)) {
      const suffix = trimmed.slice('@step:write-1'.length);
      issues.push({
        node: 'repeat-1',
        code: 'invalid_step_suffix',
        message: `Unresolved suffix "${suffix}" on @step:write-1. (Caught pre-run — Dream today silently returns issues: [] and burns credits.)`,
        fixLabel: 'Fix to @step:write-1',
        fix: () => setRepeatRef('@step:write-1'),
      });
    } else if (trimmed !== '@step:write-1') {
      issues.push({
        node: 'repeat-1',
        code: 'unresolved_ref',
        message: `Unresolved step reference "${trimmed}". Pick an existing List step.`,
        fixLabel: 'Bind @step:write-1',
        fix: () => setRepeatRef('@step:write-1'),
      });
    } else if (outputShape !== 'list') {
      issues.push({
        node: 'write-1',
        code: 'not_a_list',
        message: `Repeat expects a List output, but Write is currently set to ${outputShape}.`,
        fixLabel: 'Switch Write to List',
        fix: () => setOutputShape('list'),
      });
    } else if (fields.length === 0) {
      issues.push({
        node: 'write-1',
        code: 'empty_schema',
        message: 'List output needs at least 1 field so downstream steps can reference @step:item.',
        fixLabel: 'Restore starter fields',
        fix: () => setFields(INITIAL_FIELDS),
      });
    }

    if (hasApprove && approvers.length === 0) {
      issues.push({
        node: 'approve-1',
        code: 'empty_approvers',
        message: 'Approve needs at least 1 reviewer (approvers cannot be empty).',
        fixLabel: 'Assign Owner',
        fix: () => setApprovers(['LUONG DUC ANH (Owner)']),
      });
    }

    return issues;
  }, [writePrompt, repeatRef, outputShape, fields.length, hasApprove, approvers.length]);

  const isBlocked = validationIssues.length > 0;
  const perItemCredits = 4 + (hasSpeech ? 2 : 0);
  const totalCredits = 1 + batchSize * perItemCredits;

  // Dry-run step animation
  useEffect(() => {
    if (runPhase === 'idle' || runPhase === 'done') return;
    const timer = window.setTimeout(() => {
      if (runPhase === 'write') {
        setRunPhase('repeat');
        setRunItemIdx(1);
      } else if (runPhase === 'repeat') {
        if (runItemIdx < batchSize) {
          setRunItemIdx((n) => n + 1);
        } else {
          setRunPhase(hasApprove ? 'approve' : 'done');
        }
      } else if (runPhase === 'approve') {
        setRunPhase('done');
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [runPhase, runItemIdx, batchSize, hasApprove]);

  const activeScreen = WALKTHROUGH_SCREENS[screenIdx];
  const activePin = activeScreen.pins.find((p) => p.id === selectedPinId) ?? activeScreen.pins[0];

  const handleSelectScreen = (idx: number) => {
    setScreenIdx(idx);
    setSelectedPinId(WALKTHROUGH_SCREENS[idx].pins[0].id);
  };

  const jumpToFixForPin = (pinId: string) => {
    setMode('redesigned');
    if (pinId === 'pin-silo' || pinId === 'pin-ai-ux') {
      setStage('chat');
      return;
    }
    setStage('canvas');
    setDockOpen(true);
    if (pinId === 'pin-clipped' || pinId === 'pin-missing-approve') {
      setPaletteOpen(true);
      setSelectedNode('approve-1');
      setDockTab('inspector');
    } else if (pinId === 'pin-ask-ban' || pinId === 'pin-ask-clip') {
      setDockTab('ask');
    } else if (pinId === 'pin-sysprompt' || pinId === 'pin-phantom-doc') {
      setSelectedNode('write-1');
      setDockTab('inspector');
    } else {
      setSelectedNode('repeat-1');
      setDockTab('inspector');
      setRepeatRef('@step:write-1.nonexistent');
    }
  };

  const handleAddField = () => {
    const clean = newFieldName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');
    if (!clean || fields.some((f) => f.name === clean)) return;
    setFields((prev) => [...prev, { id: `f-${clean}`, name: clean, type: newFieldType }]);
    setNewFieldName('');
  };

  const triggerAskProposal = (kind: 'five-scenes' | 'add-speech' | 'fix-ref') => {
    if (kind === 'five-scenes') {
      setActiveProposal({
        id: 'prop-5',
        prompt: 'Scale to 5 variants and ensure Approve is wired',
        badge: 'check_changes: 0 errors · foreach unlocked',
        summary: 'Updates Repeat batch cap to 5, ensures Write outputs a persisted List, and wires Approve.',
        changes: [
          '~ write-1.outputSchema -> persisted List<scene, headline, lighting>',
          '~ repeat-1.over -> @step:write-1 (batch cap: 5)',
          '+ approve-1 -> assigned to LUONG DUC ANH (Owner)',
        ],
        apply: () => {
          setOutputShape('list');
          setRepeatRef('@step:write-1');
          setBatchSize(5);
          setHasApprove(true);
          if (approvers.length === 0) setApprovers(['LUONG DUC ANH (Owner)']);
          setAskHistory((h) => ['Applied: 5-variant Repeat + Approve (0 validation errors).', ...h]);
          setActiveProposal(null);
        },
      });
    } else if (kind === 'add-speech') {
      setActiveProposal({
        id: 'prop-speech',
        prompt: 'Add a voiceover step inside Repeat',
        badge: 'check_changes: 0 errors · child parentId: repeat-1',
        summary: 'Inserts a Speech node inside Repeat reading @step:item.headline (+2 cr/item).',
        changes: [
          '+ speech-1 (parentId: repeat-1) -> reads @step:item.headline',
          '~ Preflight budget updated (+2 credits per variant)',
        ],
        apply: () => {
          setHasSpeech(true);
          setSelectedNode('speech-1');
          setAskHistory((h) => ['Applied: Added Speech inside Repeat loop.', ...h]);
          setActiveProposal(null);
        },
      });
    } else {
      setActiveProposal({
        id: 'prop-fix',
        prompt: 'Fix broken @step reference and preflight errors',
        badge: 'POST /workflows/validate -> 200 OK (32ms)',
        summary: 'Repairs Repeat binding to @step:write-1 and restores valid List + Owner defaults.',
        changes: [
          '~ repeat-1.over -> @step:write-1 (removed invalid suffix)',
          '~ write-1.outputShape -> List (persisted)',
        ],
        apply: () => {
          setOutputShape('list');
          setRepeatRef('@step:write-1');
          if (fields.length === 0) setFields(INITIAL_FIELDS);
          if (hasApprove && approvers.length === 0) setApprovers(['LUONG DUC ANH (Owner)']);
          setAskHistory((h) => ['Applied: Repaired preflight validation errors.', ...h]);
          setActiveProposal(null);
        },
      });
    }
  };

  const persistedSchemaJson = useMemo(() => {
    if (outputShape === 'document') return 'null // free-form markdown Document';
    const props = Object.fromEntries(
      fields.map((f) => [
        f.name,
        { type: f.type === 'Number' ? 'number' : f.type === 'Boolean' ? 'boolean' : 'string' },
      ])
    );
    const itemSchema = {
      type: 'object',
      required: fields.map((f) => f.name),
      properties: props,
    };
    return JSON.stringify(
      outputShape === 'list' ? { type: 'array', items: itemSchema } : itemSchema,
      null,
      2
    );
  }, [outputShape, fields]);

  const nodeStatus = (id: NodeId): 'idle' | 'running' | 'done' | 'error' => {
    if (validationIssues.some((i) => i.node === id)) return 'error';
    if (runPhase === 'idle') return 'idle';
    if (runPhase === 'done') return 'done';
    if (id === 'write-1') return runPhase === 'write' ? 'running' : 'done';
    if (id === 'repeat-1' || id === 'image-1' || id === 'speech-1') {
      if (runPhase === 'write') return 'idle';
      return runPhase === 'repeat' ? 'running' : 'done';
    }
    if (id === 'approve-1') {
      return runPhase === 'approve' ? 'running' : 'idle';
    }
    return 'idle';
  };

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
            aria-selected={mode === 'redesigned'}
            data-active={mode === 'redesigned'}
            data-tone="fix"
            className="wf-mode-btn"
            onClick={() => setMode('redesigned')}
          >
            Redesigned Dream Prototype
          </button>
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
        </div>

        <span className="wf-bar-meta">
          {mode === 'today'
            ? 'Captured live on dream.vita.day · 1280×800 · 0 credits spent'
            : stage === 'chat'
              ? 'Dream Chat · Native keyframe strip + 1-click Promote'
              : 'Spatial Canvas · Single-rail dock · 12/12 nodes · Live preflight'}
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
                  {scr.step}:{' '}
                  {scr.id === 'home-silo'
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
              <span>Click any pin, then jump straight to its fix</span>
            </div>
          </div>

          <div className="wf-notes-pane">
            <h2 className="wf-notes-title">{activeScreen.title}</h2>
            <p className="wf-notes-summary">{activeScreen.frictionSummary}</p>

            <div className="wf-pin-list">
              {activeScreen.pins.map((pin) => (
                <div
                  key={pin.id}
                  className="wf-pin-card"
                  data-selected={pin.id === activePin.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedPinId(pin.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedPinId(pin.id);
                    }
                  }}
                >
                  <div className="wf-pin-card-head">
                    <span className="wf-pin-card-label">
                      #{pin.num} {pin.label}
                    </span>
                    <span className="wf-severity-tag">{pin.severity}</span>
                  </div>
                  <p className="wf-pin-card-body">{pin.detail}</p>
                  {pin.wireEvidence ? <div className="wf-wire-pill">{pin.wireEvidence}</div> : null}
                  {pin.id === activePin.id ? (
                    <button
                      type="button"
                      className="wf-jump-link"
                      onClick={(e) => {
                        e.stopPropagation();
                        jumpToFixForPin(pin.id);
                      }}
                    >
                      Inspect this fix in the prototype →
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="dm-app">
          {/* Dream-faithful Top App Chrome */}
          <div className="dm-topbar">
            <div className="dm-topbar-left">
              <span className="dm-brand-pill">
                <span className="dm-brand-dot" aria-hidden="true" />
                World War P
              </span>
              <span className="dm-crumb-sep">/</span>
              <div className="dm-stage-switch" role="tablist" aria-label="Dream surface">
                <button
                  type="button"
                  role="tab"
                  aria-selected={stage === 'chat'}
                  data-active={stage === 'chat'}
                  className="dm-stage-btn"
                  onClick={() => setStage('chat')}
                >
                  Dream Chat
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={stage === 'canvas'}
                  data-active={stage === 'canvas'}
                  className="dm-stage-btn"
                  onClick={() => setStage('canvas')}
                >
                  Workflow Canvas
                </button>
              </div>
              {stage === 'canvas' ? (
                <span className="dm-saved-pill">
                  <Check size={12} />
                  {outputShape === 'list' ? `Schema synced (${fields.length} fields)` : 'Saved'}
                </span>
              ) : null}
            </div>

            {stage === 'canvas' ? (
              <div className="dm-topbar-right">
                <button
                  type="button"
                  className="dm-rail-toggle"
                  data-active={dockOpen && dockTab === 'inspector'}
                  onClick={() => {
                    if (dockOpen && dockTab === 'inspector') setDockOpen(false);
                    else {
                      setDockTab('inspector');
                      setDockOpen(true);
                    }
                  }}
                >
                  <SlidersHorizontal size={13} />
                  Inspector
                </button>
                <button
                  type="button"
                  className="dm-rail-toggle"
                  data-active={dockOpen && dockTab === 'ask'}
                  onClick={() => {
                    if (dockOpen && dockTab === 'ask') setDockOpen(false);
                    else {
                      setDockTab('ask');
                      setDockOpen(true);
                    }
                  }}
                >
                  <Sparkles size={13} />
                  Ask Dream
                </button>
                <button
                  type="button"
                  className="dm-rail-toggle"
                  data-active={dockOpen && dockTab === 'files'}
                  onClick={() => {
                    if (dockOpen && dockTab === 'files') setDockOpen(false);
                    else {
                      setDockTab('files');
                      setDockOpen(true);
                    }
                  }}
                >
                  <FolderOpen size={13} />
                  Files
                </button>
              </div>
            ) : null}
          </div>

          {stage === 'chat' ? (
            <div className="dm-chat-shell">
              <div className="dm-chat-stream">
                <div className="dm-chat-bubble dm-chat-user">
                  <div className="dm-chat-meta">You · Dream Chat (Turn 4)</div>
                  <p>{PROMOTED_CHAT_PROMPT}</p>
                </div>

                <div className="dm-chat-bubble dm-chat-agent">
                  <div className="dm-chat-meta">
                    <Sparkles size={13} />
                    Dream Agent · Brand: World War P · 9:16
                  </div>
                  <p>
                    Rendered the morning-desk teaser clip and inspected the auto-attached 4-frame
                    keyframe strip directly (no <code>ffmpeg</code> bash extraction needed):
                  </p>

                  <div className="dm-filmstrip" aria-label="Native 4-frame video keyframe inspection strip">
                    {KEYFRAMES.map((kf) => (
                      <div key={kf.ts} className="dm-kf-card">
                        <div className="dm-kf-thumb" style={{ background: kf.bg }}>
                          <span className="dm-kf-ts">{kf.ts}</span>
                          <Film size={14} className="dm-kf-icon" />
                        </div>
                        <div className="dm-kf-caption">
                          <strong>{kf.label}</strong>
                          <span>✓ {kf.note}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="dm-chat-actions">
                    <button
                      type="button"
                      className="dm-promote-btn"
                      onClick={() => {
                        setStage('canvas');
                        setSelectedNode('write-1');
                        setDockTab('inspector');
                        setDockOpen(true);
                      }}
                    >
                      <Repeat2 size={14} />
                      Promote to Batch Workflow (3 scenes)
                    </button>
                    <span className="dm-chat-hint">
                      Carries prompt, 9:16 ratio, brand guidelines &amp; auto-creates Write (List) → Repeat → Image → Approve
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="dm-workspace" data-dock-open={dockOpen}>
              {/* Spatial Dot-Grid Canvas */}
              <div className="dm-canvas-area">
                {/* Reserved left gutter toolbar — never overlaps Write */}
                <div className="dm-left-gutter">
                  <button
                    type="button"
                    className="dm-tool-btn"
                    data-active={paletteOpen}
                    title="Add step (12/12 nodes)"
                    aria-label="Open 12-node step palette"
                    onClick={() => setPaletteOpen((o) => !o)}
                  >
                    <Plus size={16} />
                  </button>
                  <button
                    type="button"
                    className="dm-tool-btn"
                    title="Reset demo state"
                    aria-label="Reset prototype state"
                    onClick={() => {
                      setOutputShape('list');
                      setFields(INITIAL_FIELDS);
                      setRepeatRef('@step:write-1');
                      setBatchSize(3);
                      setHasSpeech(false);
                      setHasApprove(true);
                      setApprovers(['LUONG DUC ANH (Owner)']);
                      setRunPhase('idle');
                      setActiveProposal(null);
                    }}
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>

                {/* Unified 12/12 Step Palette Popover */}
                {paletteOpen ? (
                  <div className="dm-palette-pop" role="dialog" aria-label="Unified 12-node step palette">
                    <div className="dm-palette-head">
                      <span>Add step — all 12/12 catalog nodes visible (zero clipping)</span>
                      <button
                        type="button"
                        className="dm-icon-x"
                        aria-label="Close palette"
                        onClick={() => setPaletteOpen(false)}
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="dm-palette-grid">
                      {ALL_12_NODES.map((n) => {
                        const isInteractive = n.id === 'speech' || n.id === 'approve';
                        return (
                          <button
                            key={n.id}
                            type="button"
                            className="dm-palette-item"
                            data-highlight={n.id === 'approve' || n.id === 'repeat'}
                            onClick={() => {
                              if (n.id === 'speech') {
                                setHasSpeech(true);
                                setSelectedNode('speech-1');
                                setDockOpen(true);
                                setDockTab('inspector');
                              } else if (n.id === 'approve') {
                                setHasApprove(true);
                                setSelectedNode('approve-1');
                                setDockOpen(true);
                                setDockTab('inspector');
                              } else if (n.id === 'write') {
                                setSelectedNode('write-1');
                              } else if (n.id === 'repeat') {
                                setSelectedNode('repeat-1');
                              } else if (n.id === 'image') {
                                setSelectedNode('image-1');
                              }
                              setPaletteOpen(false);
                            }}
                          >
                            <strong>{n.label}</strong>
                            <span>{isInteractive ? '+ Add to canvas' : n.tag}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {/* Horizontal spatial graph with real SVG bezier connectors */}
                <div className="dm-graph-scroll">
                  <div className="dm-graph-stage">
                    {/* Node 1: Write */}
                    <button
                      type="button"
                      className="dm-node dm-node-write"
                      data-selected={selectedNode === 'write-1'}
                      data-status={nodeStatus('write-1')}
                      onClick={() => {
                        setSelectedNode('write-1');
                        setDockTab('inspector');
                        setDockOpen(true);
                      }}
                    >
                      <div className="dm-node-head">
                        <span className="dm-node-icon" data-kind="write">
                          <Type size={13} />
                        </span>
                        <div className="dm-node-titles">
                          <span className="dm-node-title">Write</span>
                          <span className="dm-node-id">write-1 · Scene Plan</span>
                        </div>
                        <span className="dm-status-dot" data-status={nodeStatus('write-1')} />
                      </div>
                      <p className="dm-node-excerpt">{writePrompt}</p>
                      <div className="dm-node-foot">
                        <span
                          className="dm-shape-badge"
                          data-valid={outputShape === 'list' && fields.length > 0}
                        >
                          {outputShape === 'list'
                            ? `List · ${fields.length} fields (persisted)`
                            : outputShape === 'record'
                              ? 'Record (not a list)'
                              : 'Document (free text)'}
                        </span>
                      </div>
                      <span className="dm-port dm-port-out" aria-hidden="true" />
                    </button>

                    {/* Wire 1 -> 2 */}
                    <svg
                      className="dm-wire"
                      viewBox="0 0 38 44"
                      width="38"
                      height="44"
                      aria-hidden="true"
                    >
                      <path
                        d="M 2 22 C 14 22, 24 22, 35 22"
                        fill="none"
                        stroke={
                          validationIssues.some((i) => i.node === 'repeat-1' || i.node === 'write-1')
                            ? '#d9480f'
                            : '#0f766e'
                        }
                        strokeWidth="2.2"
                        strokeDasharray={
                          validationIssues.some((i) => i.node === 'repeat-1') ? '5 4' : undefined
                        }
                      />
                      <circle
                        cx="34"
                        cy="22"
                        r="3"
                        fill={
                          validationIssues.some((i) => i.node === 'repeat-1' || i.node === 'write-1')
                            ? '#d9480f'
                            : '#0f766e'
                        }
                      />
                    </svg>

                    {/* Node 2: Repeat Container with nested Image (+ optional Speech) */}
                    <div
                      className="dm-node dm-node-repeat"
                      data-selected={selectedNode === 'repeat-1'}
                      data-status={nodeStatus('repeat-1')}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setSelectedNode('repeat-1');
                        setDockTab('inspector');
                        setDockOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNode('repeat-1');
                          setDockTab('inspector');
                          setDockOpen(true);
                        }
                      }}
                    >
                      <span className="dm-port dm-port-in" aria-hidden="true" />
                      <div className="dm-node-head">
                        <span className="dm-node-icon" data-kind="repeat">
                          <Repeat2 size={13} />
                        </span>
                        <div className="dm-node-titles">
                          <span className="dm-node-title">Repeat</span>
                          <span className="dm-node-id">
                            repeat-1 · {batchSize}×{' '}
                            {runPhase === 'repeat' ? `(running ${runItemIdx}/${batchSize})` : 'per item'}
                          </span>
                        </div>
                        <span className="dm-status-dot" data-status={nodeStatus('repeat-1')} />
                      </div>

                      <div
                        className="dm-binding-bar"
                        data-error={validationIssues.some((i) => i.node === 'repeat-1')}
                      >
                        <code>over: {repeatRef || '(empty)'}</code>
                      </div>

                      <div className="dm-repeat-body">
                        <button
                          type="button"
                          className="dm-child-node"
                          data-selected={selectedNode === 'image-1'}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedNode('image-1');
                            setDockTab('inspector');
                            setDockOpen(true);
                          }}
                        >
                          <div className="dm-node-head">
                            <span className="dm-node-icon" data-kind="image">
                              <ImageIcon size={12} />
                            </span>
                            <div className="dm-node-titles">
                              <span className="dm-node-title">Image</span>
                              <span className="dm-node-id">9:16 · 4 cr/item</span>
                            </div>
                          </div>
                          <div className="dm-token-row">
                            {fields.slice(0, 4).map((f) => (
                              <span key={f.id} className="dm-token-chip">
                                @step:item.{f.name}
                              </span>
                            ))}
                          </div>
                        </button>

                        {hasSpeech ? (
                          <button
                            type="button"
                            className="dm-child-node"
                            data-selected={selectedNode === 'speech-1'}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedNode('speech-1');
                              setDockTab('inspector');
                              setDockOpen(true);
                            }}
                          >
                            <div className="dm-node-head">
                              <span className="dm-node-icon" data-kind="speech">
                                <Mic size={12} />
                              </span>
                              <div className="dm-node-titles">
                                <span className="dm-node-title">Speech</span>
                                <span className="dm-node-id">Voiceover · 2 cr/item</span>
                              </div>
                            </div>
                            <div className="dm-token-row">
                              <span className="dm-token-chip">@step:item.headline</span>
                            </div>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="dm-add-inside"
                            onClick={(e) => {
                              e.stopPropagation();
                              setHasSpeech(true);
                              setSelectedNode('speech-1');
                            }}
                          >
                            <Plus size={12} /> Add Speech inside Repeat
                          </button>
                        )}
                      </div>
                      {hasApprove ? <span className="dm-port dm-port-out" aria-hidden="true" /> : null}
                    </div>

                    {/* Wire 2 -> 3 + Approve */}
                    {hasApprove ? (
                      <>
                        <svg
                          className="dm-wire"
                          viewBox="0 0 38 44"
                          width="38"
                          height="44"
                          aria-hidden="true"
                        >
                          <path
                            d="M 2 22 C 14 22, 24 22, 35 22"
                            fill="none"
                            stroke={
                              validationIssues.some((i) => i.node === 'approve-1')
                                ? '#d9480f'
                                : '#0f766e'
                            }
                            strokeWidth="2.2"
                          />
                          <circle
                            cx="34"
                            cy="22"
                            r="3"
                            fill={
                              validationIssues.some((i) => i.node === 'approve-1')
                                ? '#d9480f'
                                : '#0f766e'
                            }
                          />
                        </svg>

                        <button
                          type="button"
                          className="dm-node dm-node-approve"
                          data-selected={selectedNode === 'approve-1'}
                          data-status={nodeStatus('approve-1')}
                          onClick={() => {
                            setSelectedNode('approve-1');
                            setDockTab('inspector');
                            setDockOpen(true);
                          }}
                        >
                          <span className="dm-port dm-port-in" aria-hidden="true" />
                          <div className="dm-node-head">
                            <span className="dm-node-icon" data-kind="approve">
                              <ShieldCheck size={13} />
                            </span>
                            <div className="dm-node-titles">
                              <span className="dm-node-title">Approve</span>
                              <span className="dm-node-id">approve-1 · 12/12 palette</span>
                            </div>
                            <span className="dm-status-dot" data-status={nodeStatus('approve-1')} />
                          </div>
                          <p className="dm-node-excerpt">
                            {approvers.length > 0
                              ? `Reviewer: ${approvers[0]}`
                              : 'No reviewers assigned (blocked)'}
                          </p>
                          <div className="dm-node-foot">
                            <span className="dm-shape-badge" data-valid={approvers.length > 0}>
                              {approvers.length > 0 ? 'Smart default prefilled' : 'approvers: []'}
                            </span>
                          </div>
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                {/* Live Preflight & Credit Gate Footer */}
                <div
                  className="dm-preflight-bar"
                  data-status={isBlocked ? 'blocked' : runPhase === 'done' ? 'done' : 'ready'}
                  role="status"
                >
                  <div className="dm-preflight-left">
                    {isBlocked ? (
                      <>
                        <CircleAlert size={15} className="dm-pf-icon" />
                        <div>
                          <strong>
                            Preflight blocked ({validationIssues.length}{' '}
                            {validationIssues.length === 1 ? 'issue' : 'issues'} · 32ms)
                          </strong>
                          <span>{validationIssues[0].message}</span>
                        </div>
                      </>
                    ) : runPhase === 'done' ? (
                      <>
                        <Check size={15} className="dm-pf-icon" />
                        <div>
                          <strong>
                            Dry-run complete · {batchSize} variants generated &amp; queued for approval
                          </strong>
                          <span>0 broken refs · exact spend: {totalCredits} credits</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <Layers size={15} className="dm-pf-icon" />
                        <div>
                          <strong>
                            Preflight passed (32ms) · Est. {totalCredits} credits
                          </strong>
                          <span>
                            1 cr Write + {batchSize} × {perItemCredits} cr/variant
                            {hasSpeech ? ' (Image + Speech)' : ' (Image)'}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="dm-preflight-actions">
                    {isBlocked && validationIssues[0].fix ? (
                      <button
                        type="button"
                        className="dm-fix-btn"
                        onClick={validationIssues[0].fix}
                      >
                        {validationIssues[0].fixLabel}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="dm-run-btn"
                      disabled={isBlocked || (runPhase !== 'idle' && runPhase !== 'done')}
                      onClick={() => {
                        setRunItemIdx(0);
                        setRunPhase('write');
                      }}
                    >
                      <Play size={13} />
                      {runPhase === 'idle' || runPhase === 'done'
                        ? `Run (${totalCredits} cr)`
                        : 'Running…'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Single-Rail Docked Inspector / Ask Dream / Files */}
              {dockOpen ? (
                <aside className="dm-dock" aria-label="Single-rail docked sidebar">
                  <div className="dm-dock-header">
                    <span className="dm-dock-title">
                      {dockTab === 'inspector'
                        ? selectedNode === 'write-1'
                          ? 'Write · Inspector'
                          : selectedNode === 'repeat-1'
                            ? 'Repeat · Inspector'
                            : selectedNode === 'image-1'
                              ? 'Image · Inspector'
                              : selectedNode === 'speech-1'
                                ? 'Speech · Inspector'
                                : 'Approve · Inspector'
                        : dockTab === 'ask'
                          ? 'Ask Dream · Graph Copilot'
                          : 'Files · Workspace Assets'}
                    </span>
                    <button
                      type="button"
                      className="dm-icon-x"
                      aria-label="Collapse right dock"
                      onClick={() => setDockOpen(false)}
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {dockTab === 'inspector' ? (
                    <div className="dm-dock-body">
                      {selectedNode === 'write-1' ? (
                        <>
                          <label className="dm-field-label" htmlFor="dm-write-prompt">
                            Prompt (always above the fold)
                          </label>
                          <textarea
                            id="dm-write-prompt"
                            className="dm-textarea"
                            rows={3}
                            value={writePrompt}
                            onChange={(e) => setWritePrompt(e.target.value)}
                          />

                          <button
                            type="button"
                            className="dm-disclosure-btn"
                            onClick={() => setShowSystemPrompt((v) => !v)}
                          >
                            {showSystemPrompt ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                            System prompt (optional — collapsed by default)
                          </button>
                          {showSystemPrompt ? (
                            <textarea
                              className="dm-textarea"
                              rows={2}
                              defaultValue="Follow World War P brand voice: punchy, zero filler."
                            />
                          ) : null}

                          <div className="dm-field-label">Output shape (persists immediately)</div>
                          <div className="dm-seg-group" role="group" aria-label="Write output shape">
                            {(['document', 'record', 'list'] as const).map((shape) => (
                              <button
                                key={shape}
                                type="button"
                                className="dm-seg-btn"
                                data-active={outputShape === shape}
                                onClick={() => setOutputShape(shape)}
                              >
                                {shape[0].toUpperCase() + shape.slice(1)}
                              </button>
                            ))}
                          </div>

                          {outputShape !== 'document' ? (
                            <div className="dm-schema-builder">
                              <div className="dm-field-label">
                                Visual fields (0 raw JSON required)
                              </div>
                              <div className="dm-chip-list">
                                {fields.map((f) => (
                                  <span key={f.id} className="dm-schema-chip">
                                    <strong>{f.name}</strong>
                                    <em>{f.type}</em>
                                    <button
                                      type="button"
                                      aria-label={`Remove field ${f.name}`}
                                      onClick={() =>
                                        setFields((prev) => prev.filter((item) => item.id !== f.id))
                                      }
                                    >
                                      <X size={11} />
                                    </button>
                                  </span>
                                ))}
                              </div>

                              <div className="dm-add-field-row">
                                <input
                                  type="text"
                                  className="dm-input"
                                  placeholder="Add field (e.g. cta)"
                                  value={newFieldName}
                                  onChange={(e) => setNewFieldName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleAddField();
                                    }
                                  }}
                                />
                                <select
                                  className="dm-select-sm"
                                  aria-label="New field type"
                                  value={newFieldType}
                                  onChange={(e) =>
                                    setNewFieldType(e.target.value as SchemaField['type'])
                                  }
                                >
                                  <option value="Text">Text</option>
                                  <option value="Number">Number</option>
                                  <option value="Boolean">Boolean</option>
                                </select>
                                <button
                                  type="button"
                                  className="dm-mini-btn"
                                  onClick={handleAddField}
                                >
                                  Add
                                </button>
                              </div>

                              <button
                                type="button"
                                className="dm-disclosure-btn"
                                onClick={() => setShowJsonPreview((v) => !v)}
                              >
                                {showJsonPreview ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                                Preview persisted outputSchema
                              </button>
                              {showJsonPreview ? (
                                <pre className="dm-code-preview">{persistedSchemaJson}</pre>
                              ) : null}
                            </div>
                          ) : (
                            <p className="dm-help-note">
                              Switching Write to Document immediately flags downstream Repeat in the
                              preflight bar instead of failing mid-run.
                            </p>
                          )}
                        </>
                      ) : selectedNode === 'repeat-1' ? (
                        <>
                          <label className="dm-field-label" htmlFor="dm-repeat-picker">
                            Repeat over (typed upstream List)
                          </label>
                          <input
                            id="dm-repeat-picker"
                            type="text"
                            className="dm-input dm-mono-input"
                            value={repeatRef}
                            onChange={(e) => setRepeatRef(e.target.value)}
                          />

                          <div className="dm-quick-refs">
                            <button
                              type="button"
                              className="dm-ref-pill"
                              data-tone="ok"
                              onClick={() => setRepeatRef('@step:write-1')}
                            >
                              ✓ @step:write-1
                            </button>
                            <button
                              type="button"
                              className="dm-ref-pill"
                              data-tone="bad"
                              onClick={() => setRepeatRef('@step:write-1.nonexistent')}
                            >
                              Test bug: .nonexistent
                            </button>
                            <button
                              type="button"
                              className="dm-ref-pill"
                              data-tone="bad"
                              onClick={() => setRepeatRef('@step:write-1/scenes')}
                            >
                              Test slash: /scenes
                            </button>
                          </div>

                          <label className="dm-field-label" htmlFor="dm-batch-slider">
                            Max items cap: {batchSize} variants ({totalCredits} est. credits)
                          </label>
                          <input
                            id="dm-batch-slider"
                            type="range"
                            min={1}
                            max={8}
                            value={batchSize}
                            onChange={(e) => setBatchSize(Number(e.target.value))}
                          />
                          <p className="dm-help-note">
                            Type any broken dot-path above — the fixed tokenizer blocks it in 32ms
                            instead of returning <code>issues: []</code>.
                          </p>
                        </>
                      ) : selectedNode === 'image-1' ? (
                        <>
                          <label className="dm-field-label" htmlFor="dm-img-prompt">
                            Image prompt (click any field chip to insert)
                          </label>
                          <textarea
                            id="dm-img-prompt"
                            className="dm-textarea"
                            rows={4}
                            value={imagePrompt}
                            onChange={(e) => setImagePrompt(e.target.value)}
                          />
                          <div className="dm-chip-list">
                            {fields.map((f) => (
                              <button
                                key={f.id}
                                type="button"
                                className="dm-insert-chip"
                                onClick={() =>
                                  setImagePrompt((p) => `${p.trim()} @step:item.${f.name}`)
                                }
                              >
                                + @step:item.{f.name}
                              </button>
                            ))}
                          </div>
                          <p className="dm-help-note">
                            Inherited 9:16 ratio and Brand Guidelines from Dream Chat turn #4.
                          </p>
                        </>
                      ) : selectedNode === 'speech-1' ? (
                        <>
                          <p className="dm-help-note">
                            <strong>Speech</strong> runs inside Repeat once per variant (+2 cr/item)
                            reading <code>@step:item.headline</code>.
                          </p>
                          <button
                            type="button"
                            className="dm-danger-btn"
                            onClick={() => {
                              setHasSpeech(false);
                              setSelectedNode('repeat-1');
                            }}
                          >
                            Remove Speech step
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="dm-field-label">Assigned reviewers</div>
                          <div className="dm-chip-list">
                            {approvers.map((person) => (
                              <span key={person} className="dm-schema-chip">
                                <strong>{person}</strong>
                                <button
                                  type="button"
                                  aria-label={`Remove ${person}`}
                                  onClick={() =>
                                    setApprovers((prev) => prev.filter((x) => x !== person))
                                  }
                                >
                                  <X size={11} />
                                </button>
                              </span>
                            ))}
                            {approvers.length === 0 ? (
                              <button
                                type="button"
                                className="dm-insert-chip"
                                onClick={() => setApprovers(['LUONG DUC ANH (Owner)'])}
                              >
                                + Re-assign Brand Owner
                              </button>
                            ) : null}
                          </div>
                          <p className="dm-help-note">
                            Restored to the 12/12 UI palette and pre-seeded with the Brand Owner so
                            dropping Approve never spawns an invalid <code>approvers: []</code> node.
                          </p>
                        </>
                      )}
                    </div>
                  ) : dockTab === 'ask' ? (
                    <div className="dm-dock-body">
                      <p className="dm-help-note" style={{ marginTop: 0 }}>
                        Ask Dream shares the full 12-node schema — <code>foreach</code> is unlocked
                        and every proposed diff passes <code>/workflows/validate</code> before you
                        approve.
                      </p>

                      <div className="dm-ask-suggestions">
                        <button
                          type="button"
                          className="dm-ask-chip"
                          onClick={() => triggerAskProposal('five-scenes')}
                        >
                          Scale Repeat to 5 variants + wire Approve
                        </button>
                        <button
                          type="button"
                          className="dm-ask-chip"
                          onClick={() => triggerAskProposal('add-speech')}
                        >
                          Add a Speech voiceover step inside Repeat
                        </button>
                        <button
                          type="button"
                          className="dm-ask-chip"
                          onClick={() => triggerAskProposal('fix-ref')}
                        >
                          Repair any broken @step: preflight errors
                        </button>
                      </div>

                      {activeProposal ? (
                        <div className="dm-diff-box">
                          <div className="dm-diff-badge">{activeProposal.badge}</div>
                          <strong>{activeProposal.prompt}</strong>
                          <ul>
                            {activeProposal.changes.map((c) => (
                              <li key={c}>
                                <code>{c}</code>
                              </li>
                            ))}
                          </ul>
                          <div className="dm-diff-actions">
                            <button
                              type="button"
                              className="dm-run-btn"
                              onClick={activeProposal.apply}
                            >
                              Approve &amp; apply
                            </button>
                            <button
                              type="button"
                              className="dm-mini-btn"
                              onClick={() => setActiveProposal(null)}
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      ) : null}

                      <form
                        className="dm-ask-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!askInput.trim()) return;
                          if (/speech|voice|audio/i.test(askInput)) triggerAskProposal('add-speech');
                          else if (/fix|bug|ref|error/i.test(askInput)) triggerAskProposal('fix-ref');
                          else triggerAskProposal('five-scenes');
                          setAskInput('');
                        }}
                      >
                        <input
                          type="text"
                          className="dm-input"
                          placeholder="Ask Dream to add Repeat, Speech, or fix..."
                          value={askInput}
                          onChange={(e) => setAskInput(e.target.value)}
                        />
                        <button type="submit" className="dm-mini-btn" aria-label="Send to Ask Dream">
                          <MessageSquare size={13} />
                        </button>
                      </form>

                      <div className="dm-ask-log">
                        {askHistory.slice(0, 3).map((entry, i) => (
                          <div key={i} className="dm-ask-log-item">
                            ✓ {entry}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="dm-dock-body">
                      <p className="dm-help-note" style={{ marginTop: 0 }}>
                        <strong>Files</strong> shares this single right rail with Inspector and Ask
                        Dream — zero vertical stacking, zero clipped suggestion buttons.
                      </p>
                      <div className="dm-file-list">
                        <div className="dm-file-row">
                          <span>Brand assets / espresso-can-hero.png</span>
                          <code>asset:88f2</code>
                        </div>
                        <div className="dm-file-row">
                          <span>This session / morning-teaser-9x16.mp4</span>
                          <code>artifact:41c9</code>
                        </div>
                        <div className="dm-file-row">
                          <span>Fonts / BricolageGrotesque-Bold.woff2</span>
                          <code>font:09a1</code>
                        </div>
                      </div>
                    </div>
                  )}
                </aside>
              ) : null}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
