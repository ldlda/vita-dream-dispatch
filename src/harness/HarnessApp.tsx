import { useState } from 'react';
import { ArchitectureDiagram } from './components/ArchitectureDiagram';
import { HypothesisLedger } from './components/HypothesisLedger';
import { LiveTraceTimeline } from './components/LiveTraceTimeline';
import {
  ARCHITECTURE_LAYERS,
  CAPTURE_METADATA,
  HYPOTHESES,
  type ConfidenceLevel,
  type SubsystemId,
} from './data/harnessData';

export function HarnessApp() {
  const [selectedLayerId, setSelectedLayerId] = useState<string>(
    ARCHITECTURE_LAYERS[0].id,
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    ARCHITECTURE_LAYERS[0].nodes[0].id,
  );
  const [activeFilterLayerId, setActiveFilterLayerId] = useState<string | null>(
    null,
  );
  const [activeSubsystem, setActiveSubsystem] = useState<SubsystemId | 'all'>(
    'all',
  );
  const [activeConfidence, setActiveConfidence] = useState<
    ConfidenceLevel | 'all'
  >('all');

  const activeLayer = activeFilterLayerId
    ? (ARCHITECTURE_LAYERS.find((l) => l.id === activeFilterLayerId) ?? null)
    : null;

  const handleSelectLayer = (layerId: string) => {
    setSelectedLayerId(layerId);
    setSelectedNodeId(null);
  };

  const handleSelectNode = (layerId: string, nodeId: string) => {
    setSelectedLayerId(layerId);
    setSelectedNodeId(nodeId);
  };

  const handleFilterByLayer = (layerId: string) => {
    setActiveFilterLayerId(layerId);
    setActiveSubsystem('all');
    const target = document.getElementById('hypotheses');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleClearLayerFilter = () => {
    setActiveFilterLayerId(null);
  };

  return (
    <div>
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand-mark">
            <span className="brand-pip" aria-hidden="true" />
            <span>Vita Dream Harness Forensics</span>
          </div>
          <nav className="top-nav" aria-label="Page sections">
            <a href="#architecture">Architecture</a>
            <a href="#trace">Live trace</a>
            <a href="#hypotheses">Hypotheses (13)</a>
            <a href="../" className="nav-back">
              Challenge 1 proposal
            </a>
          </nav>
        </div>
      </header>

      <main className="page-shell">
        <section className="hero">
          <h1>Reverse engineering Vita Dream&apos;s agent harness</h1>
          <p className="hero-thesis">
            An evidence-backed architectural teardown of Vita Dream (
            <code>{CAPTURE_METADATA.serverName}</code>) reconstructed from live
            web session SSE traces, brand settings and workflow API inspection,
            official documentation, and read-only Dispatch MCP protocol
            captures.
          </p>
          <div className="provenance-strip">
            <span className="provenance-item">
              <strong>Origin</strong> <code>{CAPTURE_METADATA.origin}</code>
            </span>
            <span className="provenance-item">
              <strong>MCP</strong> <code>{CAPTURE_METADATA.mcpProtocol}</code>
            </span>
            <span className="provenance-item">
              <strong>Widget</strong>{' '}
              <code>{CAPTURE_METADATA.widgetVersion}</code>
            </span>
            <span className="provenance-item">
              <strong>Sampled</strong> {CAPTURE_METADATA.observedDate}
            </span>
          </div>
        </section>

        <section id="architecture" className="section-block">
          <div className="section-header">
            <div>
              <h2>Five-layer harness schematic</h2>
              <p className="section-lead">
                How requests move from four client surfaces through sequenced
                orchestration, bifurcated web/MCP tooling, tiered brand memory,
                and safety plus human-in-the-loop gates.
              </p>
            </div>
          </div>

          <ArchitectureDiagram
            layers={ARCHITECTURE_LAYERS}
            selectedLayerId={selectedLayerId}
            selectedNodeId={selectedNodeId}
            activeFilterLayerId={activeFilterLayerId}
            onSelectLayer={handleSelectLayer}
            onSelectNode={handleSelectNode}
            onFilterByLayer={handleFilterByLayer}
            onClearLayerFilter={handleClearLayerFilter}
          />
        </section>

        <section id="trace" className="section-block">
          <div className="section-header">
            <div>
              <h2>Live chat turn waterfall</h2>
              <p className="section-lead">
                Measured wire timing from a real 12,242 ms Dream chat turn
                inspecting brand assets, playbooks, and memory with zero media
                generation. Click any span to inspect its frame behavior.
              </p>
            </div>
          </div>

          <LiveTraceTimeline />
        </section>

        <section id="hypotheses" className="section-block">
          <div className="section-header">
            <div>
              <h2>Evidence-tagged hypothesis ledger</h2>
              <p className="section-lead">
                Thirteen falsifiable claims spanning orchestration, tool
                interfaces, context and memory, guardrails, and human handoffs.
                Each entry separates direct wire observations from inferences
                and opens its captured receipt.
              </p>
            </div>
          </div>

          <HypothesisLedger
            hypotheses={HYPOTHESES}
            activeSubsystem={activeSubsystem}
            activeConfidence={activeConfidence}
            activeLayer={activeLayer}
            highlightedLayerId={selectedLayerId}
            onSelectSubsystem={setActiveSubsystem}
            onSelectConfidence={setActiveConfidence}
            onClearLayerFilter={handleClearLayerFilter}
          />
        </section>

        <footer className="page-footer">
          <span>
            Built from read-only captures of <code>dream.vita.day</code> (brand{' '}
            {CAPTURE_METADATA.brandSampled}) and official docs. Zero
            credentials stored.
          </span>
          <a href="../">Back to Challenge 1</a>
        </footer>
      </main>
    </div>
  );
}
