import { useState } from 'react';
import { DiagramViewer } from '@/components/DiagramViewer';
import type { Day1Diagrams } from './diagrams';

type CompareView = 'spec' | 'flow';

export interface ArchitectureCompareProps {
  diagrams: Day1Diagrams;
}

export function ArchitectureCompare({ diagrams }: ArchitectureCompareProps) {
  const [view, setView] = useState<CompareView>('spec');

  return (
    <div className="arch-compare-shell" aria-label="Architecture comparison: Today versus Proposed">
      <div className="arch-compare-bar">
        <div className="arch-compare-summary">
          <span className="arch-compare-label">Architecture comparison</span>
          <span className="arch-compare-sub">
            Switch between the wire-level specification and protocol flow diagrams.
          </span>
        </div>
        <div className="arch-segmented" role="tablist" aria-label="Comparison view mode">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'spec'}
            className={view === 'spec' ? 'arch-seg-btn active' : 'arch-seg-btn'}
            onClick={() => setView('spec')}
          >
            Side-by-side spec
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'flow'}
            className={view === 'flow' ? 'arch-seg-btn active' : 'arch-seg-btn'}
            onClick={() => setView('flow')}
          >
            Protocol flow
          </button>
        </div>
      </div>

      {view === 'spec' ? (
        <div className="arch-compare" role="tabpanel">
          <div className="arch-col arch-col-today">
            <h3 className="arch-heading">Dispatch today: remote-controlling the web UI</h3>
            <p className="arch-lead">
              An external agent acts like a human clicking around inside a browser tab.
            </p>
            <dl className="arch-list">
              <div className="arch-row">
                <dt>Tool surface</dt>
                <dd>
                  16 primitives hidden behind <code>search_operations</code> and per-call{' '}
                  <code>contractHash</code> tokens.
                </dd>
              </div>
              <div className="arch-row">
                <dt>Studio actions</dt>
                <dd>
                  Uploads, gallery browsing, and approvals require a 195 KB iframe (
                  <code>open_panel</code>) and <code>visibility: [&quot;app&quot;]</code>.
                </dd>
              </div>
              <div className="arch-row">
                <dt>Authorization</dt>
                <dd>
                  One blanket <code>mcp</code> scope claiming to manage members, billing, or
                  settings.
                </dd>
              </div>
            </dl>
          </div>

          <div className="arch-col arch-col-proposed">
            <h3 className="arch-heading">Proposed: compile workflows into typed tools</h3>
            <p className="arch-lead">
              Author pipelines in Dream (directly or with its dedicated workflow copilot). Dispatch
              compiles each published workflow into one credit-capped MCP tool.
            </p>
            <dl className="arch-list">
              <div className="arch-row">
                <dt>Tool surface</dt>
                <dd>
                  One-click Publish to Dispatch turns a workflow&apos;s <code>Ask</code> nodes into
                  a direct tool like <code>workflow_short_film_preprod</code>.
                </dd>
              </div>
              <div className="arch-row">
                <dt>Studio actions</dt>
                <dd>
                  Headless-first JSON job handles and signed URLs everywhere;{' '}
                  <code>open_panel</code> becomes optional progressive enhancement for chat hosts.
                </dd>
              </div>
              <div className="arch-row">
                <dt>Authorization</dt>
                <dd>
                  Per-workflow OAuth grants (<code>workflows:short_film_preprod:run</code>) paired
                  with a hard <code>maxCredits</code> ceiling.
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ) : (
        <div className="arch-mermaid-grid" role="tabpanel">
          <div className="arch-mermaid-pane arch-mermaid-today">
            <DiagramViewer
              bare
              svg={diagrams.today.svg}
              source={diagrams.today.source}
              title="Today: UI-Streaming Proxy"
              caption="Multi-hop discovery ending in a 194.8 KB iframe wall for headless hosts."
              className="arch-mermaid-fig"
            />
          </div>
          <div className="arch-mermaid-pane arch-mermaid-proposed">
            <DiagramViewer
              bare
              svg={diagrams.proposed.svg}
              source={diagrams.proposed.source}
              title="Proposed: Compiled Workflow Tool"
              caption="Direct typed MCP invocation with pre-flight credit guard and scoped OAuth."
              className="arch-mermaid-fig"
            />
          </div>
        </div>
      )}
    </div>
  );
}
