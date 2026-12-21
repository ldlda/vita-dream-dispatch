import { useState } from 'react';
import {
  SUBSYSTEM_LABELS,
  type ArchitectureLayer,
  type ConfidenceLevel,
  type Hypothesis,
  type SubsystemId,
} from '../data/harnessData';

interface HypothesisLedgerProps {
  hypotheses: Hypothesis[];
  activeSubsystem: SubsystemId | 'all';
  activeConfidence: ConfidenceLevel | 'all';
  activeLayer: ArchitectureLayer | null;
  highlightedLayerId: string;
  onSelectSubsystem: (subsystem: SubsystemId | 'all') => void;
  onSelectConfidence: (confidence: ConfidenceLevel | 'all') => void;
  onClearLayerFilter: () => void;
}

const SUBSYSTEM_ORDER: (SubsystemId | 'all')[] = [
  'all',
  'orchestration',
  'tool-interface',
  'context-memory',
  'guardrails',
  'hitl',
];

const CONFIDENCE_OPTIONS: (ConfidenceLevel | 'all')[] = [
  'all',
  'Observed directly',
  'Inferred from wire & UI',
];

export function HypothesisLedger({
  hypotheses,
  activeSubsystem,
  activeConfidence,
  activeLayer,
  highlightedLayerId,
  onSelectSubsystem,
  onSelectConfidence,
  onClearLayerFilter,
}: HypothesisLedgerProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleReceipt = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filtered = hypotheses.filter((item) => {
    if (activeLayer && !item.layerIds.includes(activeLayer.id)) {
      return false;
    }
    if (activeSubsystem !== 'all' && item.subsystem !== activeSubsystem) {
      return false;
    }
    if (activeConfidence !== 'all' && item.confidence !== activeConfidence) {
      return false;
    }
    return true;
  });

  return (
    <div>
      {activeLayer ? (
        <div className="active-layer-banner">
          <span>
            Filtered by diagram layer <strong>{activeLayer.title}</strong> (
            {filtered.length} of {hypotheses.length} hypotheses shown)
          </span>
          <button
            type="button"
            className="btn-secondary"
            onClick={onClearLayerFilter}
          >
            Clear layer filter
          </button>
        </div>
      ) : null}

      <div className="ledger-controls">
        <div
          className="filter-group"
          role="group"
          aria-label="Filter hypotheses by subsystem"
        >
          {SUBSYSTEM_ORDER.map((sub) => {
            const label =
              sub === 'all' ? `All (${hypotheses.length})` : SUBSYSTEM_LABELS[sub];
            return (
              <button
                key={sub}
                type="button"
                className={`filter-btn${activeSubsystem === sub ? ' is-active' : ''}`}
                onClick={() => onSelectSubsystem(sub)}
                aria-pressed={activeSubsystem === sub}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div
          className="filter-group"
          role="group"
          aria-label="Filter hypotheses by evidence confidence"
        >
          {CONFIDENCE_OPTIONS.map((conf) => (
            <button
              key={conf}
              type="button"
              className={`filter-btn${activeConfidence === conf ? ' is-active' : ''}`}
              onClick={() => onSelectConfidence(conf)}
              aria-pressed={activeConfidence === conf}
            >
              {conf === 'all' ? 'All confidence' : conf}
            </button>
          ))}
        </div>
      </div>

      <div className="ledger-table">
        {filtered.length === 0 ? (
          <div className="ledger-row">
            <div className="ledger-rail">
              <span className="hyp-id">No match</span>
            </div>
            <div className="ledger-body">
              <p className="ledger-claim">
                No hypotheses match the active combination of layer, subsystem,
                and confidence filters. Reset one filter to view the ledger.
              </p>
            </div>
          </div>
        ) : (
          filtered.map((item) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            const isHighlighted =
              !activeLayer && item.layerIds.includes(highlightedLayerId);
            const confidenceClass =
              item.confidence === 'Observed directly' ? 'observed' : 'inferred';

            return (
              <article
                key={item.id}
                className={`ledger-row${isHighlighted ? ' is-highlighted' : ''}`}
              >
                <div className="ledger-rail">
                  <span className="hyp-id">{item.id}</span>
                  <span className="subsystem-badge">{item.subsystemLabel}</span>
                  <span className={`confidence-badge ${confidenceClass}`}>
                    {item.confidence}
                  </span>
                </div>

                <div className="ledger-body">
                  <h3>{item.title}</h3>
                  <p className="ledger-claim">{item.claim}</p>

                  <div className="evidence-tag-list">
                    {item.evidenceTags.map((tag) => (
                      <span key={tag} className="evidence-tag">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="receipt-toggle"
                    onClick={() => toggleReceipt(item.id)}
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? 'Hide raw receipt' : 'Inspect raw receipt'}
                  </button>

                  {isExpanded ? (
                    <div className="receipt-drawer">
                      <div className="receipt-source">
                        {item.receipt.source} — {item.receipt.locator}
                      </div>
                      <dl className="receipt-dl">
                        {item.receipt.entries.map((entry) => (
                          <div key={entry.key} style={{ display: 'contents' }}>
                            <dt>{entry.key}</dt>
                            <dd>{entry.value}</dd>
                          </div>
                        ))}
                      </dl>
                      {item.receipt.qualification ? (
                        <p className="receipt-qualification">
                          Scope note: {item.receipt.qualification}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
