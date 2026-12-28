import { useState } from 'react';
import { DiagramViewer } from '@/components/DiagramViewer';
import type { Day2Diagrams } from '../diagrams';
import type { ArchitectureLayer, ArchitectureNode } from '../data/harnessData';

interface ArchitectureDiagramProps {
  layers: ArchitectureLayer[];
  diagrams: Day2Diagrams;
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

export function ArchitectureDiagram({
  layers,
  diagrams,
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
          System topology
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'sequence'}
          className={`arch-view-tab${activeView === 'sequence' ? ' is-active' : ''}`}
          onClick={() => setActiveView('sequence')}
        >
          Wire &amp; HITL sequence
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
          <DiagramViewer
            bare
            svg={diagrams.topology.svg}
            source={diagrams.topology.source}
            title="Vita Dream (pam) system topology"
            caption="End-to-end flow from four entry surfaces through sequenced orchestration, bifurcated Web bash vs. Dispatch MCP tooling (pam-widget 2.1.0), the 48-model router, and safety/HITL gates."
          />
        </div>
      ) : (
        <div className="mermaid-plate">
          <DiagramViewer
            bare
            svg={diagrams.sequence.svg}
            source={diagrams.sequence.source}
            title="Live SSE wire turn and Dispatch HITL approval sequence"
            caption="Measured 12,242 ms web chat turn (994 ms TTFT, overlapping bash #1/#2, 83 text-delta chunks) paired with the open_panel decisionToken approval gate."
          />
        </div>
      )}
    </div>
  );
}
