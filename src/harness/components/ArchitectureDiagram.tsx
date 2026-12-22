import { useState } from 'react';
import { MermaidDiagram } from '@/components/MermaidDiagram';
import type { ArchitectureLayer, ArchitectureNode } from '../data/harnessData';

interface ArchitectureDiagramProps {
  layers: ArchitectureLayer[];
  selectedLayerId: string;
  selectedNodeId: string | null;
  activeFilterLayerId: string | null;
  onSelectLayer: (layerId: string) => void;
  onSelectNode: (layerId: string, nodeId: string) => void;
  onFilterByLayer: (layerId: string) => void;
  onClearLayerFilter: () => void;
}

type ArchitectureView = 'schematic' | 'topology' | 'sequence';

const CONNECTOR_LABELS = [
  'HTTPS JSON + SSE / Streamable MCP JSON-RPC',
  'POSIX bash sandbox | MCP 3 meta-tools + 3 app-private tools',
  'Mounted brand FS, /memories/mine, verbatim ref handles',
  'Two-check safety, read scanner, hash-chained /audit, 4 HITL gates',
];

const MERMAID_BLUEPRINT_THEME: Record<string, string> = {
  background: '#ffffff',
  primaryColor: '#e8effd',
  primaryTextColor: '#0f172a',
  primaryBorderColor: '#1e4ed8',
  secondaryColor: '#e3f4f1',
  secondaryTextColor: '#0f172a',
  secondaryBorderColor: '#0d7a6f',
  tertiaryColor: '#fef3e2',
  tertiaryTextColor: '#0f172a',
  tertiaryBorderColor: '#b45309',
  lineColor: '#475569',
  textColor: '#0f172a',
  mainBkg: '#f8fafc',
  nodeBorder: '#cbd5e1',
  clusterBkg: '#f3f6fa',
  clusterBorder: '#cbd5e1',
  edgeLabelBackground: '#ffffff',
  actorBkg: '#e8effd',
  actorBorder: '#1e4ed8',
  actorTextColor: '#0f172a',
  actorLineColor: '#94a3b8',
  signalColor: '#1e4ed8',
  signalTextColor: '#0f172a',
  labelBoxBkgColor: '#f3f6fa',
  labelBoxBorderColor: '#cbd5e1',
  labelTextColor: '#0f172a',
  noteBkgColor: '#fef3e2',
  noteBorderColor: '#eab367',
  noteTextColor: '#0f172a',
  activationBkgColor: '#e8effd',
  activationBorderColor: '#1e4ed8',
  fontFamily: "'IBM Plex Mono', ui-monospace, monospace",
  fontSize: '12px',
};

const SYSTEM_TOPOLOGY_MERMAID = `flowchart TB
  subgraph S1["1. Entry Surfaces"]
    direction LR
    WC["Web Chat<br/>POST /api/v1/brands/:id/chat"]
    WF["Workflow Canvas + Ask Dream<br/>?assistantSid=..."]
    RT["Routines<br/>Fresh session per trigger"]
    DM["Dispatch MCP<br/>POST /api/mcp (2025-03-26)"]
  end

  subgraph S2["2. pam Orchestration Loop"]
    direction LR
    SSE["Sequenced SSE Turn Loop<br/>994 ms TTFT · 11 data-pam-seq"]
    PIPE["Pipelined Tool Dispatch<br/>Overlapping tool calls"]
    DAG["Dry-Run Graph Mutation<br/>/workflows/validate · /versions"]
    FAN["Async Render Fan-Out<br/>requestId polling -> finalize"]
  end

  subgraph S3["3. Bifurcated Tooling & Brand Context"]
    direction LR
    BASH["Dream Web POSIX bash<br/>INDEX.tsv · Guidelines · SKILL.md<br/>/memories/mine (0/30 cap)"]
    MCP3["Dispatch MCP 3 Model Meta-Tools<br/>search_operations (16 ops · 57,261 B · 79.7 ms)<br/>execute_operation (64-hex contractHash) · open_panel"]
    WIDGET["pam-widget 2.1.0 (194,799 B)<br/>mcp-app.html iframe · postMessage<br/>3 app-private: upload_image · unkeep · decide_connector_action"]
  end

  subgraph S4["4. Org-Governed 48-Model Router"]
    ROUTER["/api/v1/brands/:id/model-policy<br/>Video 14 · Images 12 · Voiceover 10<br/>Chat & Text 6 · Music 3 · Transcription 3"]
  end

  subgraph S5["5. Guardrails, Audit & HITL Gates"]
    direction LR
    SAFE["Content Safety & Read Scanner<br/>Two-check text · 7 image thresholds<br/>/content-findings · /content-policy"]
    AUDIT["Governance & Integrity<br/>Hash-chained /audit · OAuth S256 PKCE<br/>idempotencyKey (8-128 chars)"]
    HITL["Human-in-the-Loop Gates<br/>open_panel decisionToken · Workflow diffs<br/>finalize / unkeep shelf · /approval"]
  end

  WC --> SSE
  WF --> DAG
  RT --> SSE
  DM --> MCP3
  SSE --> PIPE
  DAG --> FAN
  PIPE --> BASH
  MCP3 <--> WIDGET
  BASH --> ROUTER
  MCP3 --> ROUTER
  FAN --> ROUTER
  ROUTER --> SAFE
  ROUTER --> AUDIT
  WIDGET --> HITL
  DAG --> HITL
  SAFE --> AUDIT`;

const WIRE_HITL_SEQUENCE_MERMAID = `sequenceDiagram
  autonumber
  participant C as Client / Assistant
  participant P as pam Orchestrator
  participant B as POSIX bash Sandbox
  participant W as pam-widget 2.1.0 (194,799 B)

  rect rgb(232, 239, 253)
    Note over C,B: Phase 1 — Captured Web Chat SSE Turn (12,242 ms total)
    C->>P: POST /api/v1/brands/:id/chat (0 ms)
    P-->>C: 200 text/event-stream · data-pam-turn + data-pam-queue (994 ms TTFT)
    P->>B: bash #1 tool-input-available (4,073 ms)
    P->>B: bash #2 tool-input-available (4,452 ms — overlaps #1 by 384 ms)
    B-->>P: bash #1 tool-output-available (4,836 ms · 763 ms)
    B-->>P: bash #2 tool-output-available (4,945 ms · 493 ms)
    P->>B: bash #3 inspect INDEX.tsv & memory (6,724 ms)
    B-->>P: bash #3 tool-output-available (6,808 ms · 84 ms)
    P-->>C: 83 text-delta chunks (11,444–12,242 ms · 798 ms) + 11 data-pam-seq + [DONE]
  end

  rect rgb(254, 243, 226)
    Note over C,W: Phase 2 — Dispatch MCP Connector HITL Approval Gate
    C->>P: execute_operation (operation + 64-hex contractHash)
    P-->>C: openPanel directive (approval view)
    C->>W: open_panel mounts mcp-app.html iframe (postMessage ui/initialize)
    P-->>W: ui/notifications/tool-result with result._meta.decisionToken
    Note over W: Human inspects exact connector payload and approves
    W->>P: decide_connector_action (approvalId, decision, decisionToken)
    C->>P: poll connector_action_result (pending -> running -> done)
    P-->>C: Terminal action result recorded to hash-chained /audit
  end`;

export function ArchitectureDiagram({
  layers,
  selectedLayerId,
  selectedNodeId,
  activeFilterLayerId,
  onSelectLayer,
  onSelectNode,
  onFilterByLayer,
  onClearLayerFilter,
}: ArchitectureDiagramProps) {
  const [activeView, setActiveView] = useState<ArchitectureView>('schematic');

  const selectedLayer =
    layers.find((layer) => layer.id === selectedLayerId) ?? layers[0];
  const selectedNode: ArchitectureNode | undefined = selectedNodeId
    ? selectedLayer.nodes.find((node) => node.id === selectedNodeId)
    : undefined;
  const isFilteringThisLayer = activeFilterLayerId === selectedLayer.id;

  return (
    <div>
      <div
        className="arch-view-tabs"
        role="tablist"
        aria-label="Architecture diagram views"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'schematic'}
          className={`arch-view-tab${activeView === 'schematic' ? ' is-active' : ''}`}
          onClick={() => setActiveView('schematic')}
        >
          Interactive 5-Layer Schematic
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'topology'}
          className={`arch-view-tab${activeView === 'topology' ? ' is-active' : ''}`}
          onClick={() => setActiveView('topology')}
        >
          System Topology (Mermaid)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'sequence'}
          className={`arch-view-tab${activeView === 'sequence' ? ' is-active' : ''}`}
          onClick={() => setActiveView('sequence')}
        >
          Wire &amp; HITL Sequence (Mermaid)
        </button>
      </div>

      {activeView === 'schematic' ? (
        <div className="schematic-layout">
          <div
            className="schematic-board"
            role="region"
            aria-label="Five-layer Vita Dream harness architecture diagram"
          >
            <div className="schematic-legend">
              <span>Click any layer or node to inspect routes.</span>
              <div className="legend-keys" aria-hidden="true">
                <span className="legend-key">
                  <span className="legend-swatch cobalt" />
                  Selected path
                </span>
                <span className="legend-key">
                  <span className="legend-swatch signal" />
                  Observed route
                </span>
                <span className="legend-key">
                  <span className="legend-swatch amber" />
                  HITL / drift
                </span>
              </div>
            </div>

            <div className="layer-stack">
              {layers.map((layer, index) => {
                const isSelected = layer.id === selectedLayer.id;
                return (
                  <div key={layer.id}>
                    <div
                      className={`arch-layer${isSelected ? ' is-selected' : ''}`}
                    >
                      <div className="arch-layer-head">
                        <button
                          type="button"
                          className="arch-layer-trigger"
                          onClick={() => onSelectLayer(layer.id)}
                          aria-pressed={isSelected}
                        >
                          <span className="arch-layer-title">{layer.title}</span>
                          <span className="arch-layer-tag">
                            {layer.subsystemLabel}
                          </span>
                        </button>
                        <span className="arch-layer-count">
                          {layer.hypothesisIds.length} hypotheses
                        </span>
                      </div>

                      <div className="node-grid">
                        {layer.nodes.map((node) => {
                          const isActive =
                            isSelected && selectedNodeId === node.id;
                          return (
                            <button
                              key={node.id}
                              type="button"
                              className={`arch-node${isActive ? ' is-active' : ''}`}
                              onClick={() => onSelectNode(layer.id, node.id)}
                              aria-pressed={isActive}
                            >
                              <span className="arch-node-label">
                                {node.label}
                              </span>
                              <span className="arch-node-detail">
                                {node.detail}
                              </span>
                              {node.route ? (
                                <span className="arch-node-route">
                                  {node.route}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {index < layers.length - 1 ? (
                      <div className="layer-connector" aria-hidden="true">
                        <svg
                          width="18"
                          height="24"
                          viewBox="0 0 18 24"
                          fill="none"
                        >
                          <line
                            x1="9"
                            y1="0"
                            x2="9"
                            y2="18"
                            stroke={isSelected ? '#1E4ED8' : '#8FA3BC'}
                            strokeWidth="1.75"
                          />
                          <path
                            d="M4.5 14.5L9 19.5L13.5 14.5"
                            stroke={isSelected ? '#1E4ED8' : '#8FA3BC'}
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="connector-caption">
                          {CONNECTOR_LABELS[index]}
                        </span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <aside
            className="inspector-panel"
            aria-label="Selected layer inspector"
          >
            <div className="inspector-kicker">
              {selectedLayer.subsystemLabel}
            </div>
            <h3>{selectedLayer.title}</h3>
            <p className="inspector-summary">{selectedLayer.summary}</p>

            {selectedNode ? (
              <div className="inspector-focus-box">
                <div className="inspector-focus-title">
                  {selectedNode.label}
                </div>
                <div className="inspector-focus-detail">
                  {selectedNode.detail}
                </div>
                {selectedNode.route ? (
                  <div className="arch-node-route">{selectedNode.route}</div>
                ) : null}
              </div>
            ) : null}

            <div className="inspector-group">
              <h4>Wire transport</h4>
              <ul className="endpoint-list">
                <li>{selectedLayer.wireTransport}</li>
              </ul>
            </div>

            <div className="inspector-group">
              <h4>Observed endpoints</h4>
              <ul className="endpoint-list">
                {selectedLayer.endpoints.map((ep) => (
                  <li key={ep}>{ep}</li>
                ))}
              </ul>
            </div>

            <div className="inspector-group">
              <h4>Observable signals</h4>
              <ul className="signal-list">
                {selectedLayer.signals.map((sig) => (
                  <li key={sig}>{sig}</li>
                ))}
              </ul>
            </div>

            <div className="inspector-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => onFilterByLayer(selectedLayer.id)}
              >
                {isFilteringThisLayer
                  ? `Showing ${selectedLayer.hypothesisIds.length} linked hypotheses`
                  : `Filter ledger (${selectedLayer.hypothesisIds.join(', ')})`}
              </button>
              {activeFilterLayerId ? (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onClearLayerFilter}
                >
                  Show all 13
                </button>
              ) : null}
            </div>
          </aside>
        </div>
      ) : activeView === 'topology' ? (
        <div className="mermaid-plate">
          <MermaidDiagram
            chart={SYSTEM_TOPOLOGY_MERMAID}
            title="Vita Dream (pam) system topology"
            caption="End-to-end flow from four entry surfaces through sequenced orchestration, bifurcated Web bash vs. Dispatch MCP tooling (pam-widget 2.1.0), the 48-model router, and safety/HITL gates."
            themeVariables={MERMAID_BLUEPRINT_THEME}
          />
        </div>
      ) : (
        <div className="mermaid-plate">
          <MermaidDiagram
            chart={WIRE_HITL_SEQUENCE_MERMAID}
            title="Live SSE wire turn and Dispatch HITL approval sequence"
            caption="Measured 12,242 ms web chat turn (994 ms TTFT, overlapping bash #1/#2, 83 text-delta chunks) paired with the open_panel decisionToken approval gate."
            themeVariables={MERMAID_BLUEPRINT_THEME}
          />
        </div>
      )}
    </div>
  );
}
