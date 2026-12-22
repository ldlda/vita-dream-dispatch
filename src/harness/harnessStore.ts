import { useSyncExternalStore } from 'react';
import {
  ARCHITECTURE_LAYERS,
  type ConfidenceLevel,
  type SubsystemId,
} from './data/harnessData';

export interface HarnessState {
  selectedLayerId: string;
  selectedNodeId: string | null;
  activeFilterLayerId: string | null;
  activeSubsystem: SubsystemId | 'all';
  activeConfidence: ConfidenceLevel | 'all';
}

let state: HarnessState = {
  selectedLayerId: ARCHITECTURE_LAYERS[0].id,
  selectedNodeId: ARCHITECTURE_LAYERS[0].nodes[0].id,
  activeFilterLayerId: null,
  activeSubsystem: 'all',
  activeConfidence: 'all',
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function setState(patch: Partial<HarnessState>) {
  state = { ...state, ...patch };
  emit();
}

function scrollToHypotheses() {
  if (typeof document === 'undefined') return;
  const target = document.getElementById('hypotheses');
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function useHarnessState(): HarnessState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
}

export const harnessActions = {
  selectLayer(layerId: string) {
    setState({ selectedLayerId: layerId, selectedNodeId: null });
  },
  selectNode(layerId: string, nodeId: string) {
    setState({ selectedLayerId: layerId, selectedNodeId: nodeId });
  },
  filterByLayer(layerId: string) {
    setState({ activeFilterLayerId: layerId, activeSubsystem: 'all' });
    scrollToHypotheses();
  },
  clearLayerFilter() {
    setState({ activeFilterLayerId: null });
  },
  selectSubsystem(subsystem: SubsystemId | 'all') {
    setState({ activeSubsystem: subsystem });
  },
  selectSubsystemFromChart(subsystem: SubsystemId) {
    setState({ activeFilterLayerId: null, activeSubsystem: subsystem });
    scrollToHypotheses();
  },
  selectConfidence(confidence: ConfidenceLevel | 'all') {
    setState({ activeConfidence: confidence });
  },
};
