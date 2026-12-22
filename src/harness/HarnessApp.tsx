import { useState } from 'react';
import { ArchitectureDiagram } from './components/ArchitectureDiagram';
import { HypothesisLedger } from './components/HypothesisLedger';
import { LiveTraceTimeline } from './components/LiveTraceTimeline';
import { TelemetryCharts } from './components/TelemetryCharts';
import type { Day2Diagrams } from '@/lib/diagrams';
import {
  ARCHITECTURE_LAYERS,
  CAPTURE_METADATA,
  HYPOTHESES,
  type ConfidenceLevel,
  type SubsystemId,
} from './data/harnessData';

export interface HarnessAppProps {
  diagrams: Day2Diagrams;
}

export function HarnessApp({ diagrams }: HarnessAppProps) {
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

  const handleSelectSubsystemFromChart = (subsystem: SubsystemId) => {
    setActiveFilterLayerId(null);
    setActiveSubsystem(subsystem);
    const target = document.getElementById('hypotheses');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div>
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
            diagrams={diagrams}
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

        <section id="telemetry" className="section-block">
          <div className="section-header">
            <div>
              <h2>Captured telemetry &amp; coverage</h2>
              <p className="section-lead">
                Quantitative breakdown of the 48-model org policy, all captured
                SSE frames from the live turn, and evidence coverage across the
                five harness subsystems.
              </p>
            </div>
          </div>

          <TelemetryCharts
            activeSubsystem={activeSubsystem}
            onSelectSubsystemAndScroll={handleSelectSubsystemFromChart}
            onResetSubsystem={() => setActiveSubsystem('all')}
          />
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
