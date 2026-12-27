import type { Day2Diagrams } from '@/lib/diagrams';
import { ARCHITECTURE_LAYERS, HYPOTHESES } from '../data/harnessData';
import { harnessActions, useHarnessState } from '../harnessStore';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { HypothesisLedger } from './HypothesisLedger';
import { TelemetryCharts } from './TelemetryCharts';

export function ArchitectureDiagramIsland({ diagrams }: { diagrams: Day2Diagrams }) {
  const { selectedLayerId, selectedNodeId, activeFilterLayerId } = useHarnessState();

  return (
    <ArchitectureDiagram
      layers={ARCHITECTURE_LAYERS}
      diagrams={diagrams}
      selectedLayerId={selectedLayerId}
      selectedNodeId={selectedNodeId}
      activeFilterLayerId={activeFilterLayerId}
      onSelectLayer={harnessActions.selectLayer}
      onSelectNode={harnessActions.selectNode}
      onFilterByLayer={harnessActions.filterByLayer}
      onClearLayerFilter={harnessActions.clearLayerFilter}
    />
  );
}

export function TelemetryChartsIsland() {
  const { activeSubsystem } = useHarnessState();

  return (
    <TelemetryCharts
      activeSubsystem={activeSubsystem}
      onSelectSubsystemAndScroll={harnessActions.selectSubsystemFromChart}
      onResetSubsystem={() => harnessActions.selectSubsystem('all')}
    />
  );
}

export function HypothesisLedgerIsland() {
  const {
    selectedLayerId,
    activeFilterLayerId,
    activeSubsystem,
    activeConfidence,
  } = useHarnessState();

  const activeLayer = activeFilterLayerId
    ? (ARCHITECTURE_LAYERS.find((l) => l.id === activeFilterLayerId) ?? null)
    : null;

  return (
    <HypothesisLedger
      hypotheses={HYPOTHESES}
      activeSubsystem={activeSubsystem}
      activeConfidence={activeConfidence}
      activeLayer={activeLayer}
      highlightedLayerId={selectedLayerId}
      onSelectSubsystem={harnessActions.selectSubsystem}
      onSelectConfidence={harnessActions.selectConfidence}
      onClearLayerFilter={harnessActions.clearLayerFilter}
    />
  );
}
