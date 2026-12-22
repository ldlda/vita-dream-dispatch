import { useState } from 'react';
import { MermaidDiagram } from '@/components/MermaidDiagram';

type CompareView = 'spec' | 'mermaid';

const MERMAID_LIGHT_THEME: Record<string, string> = {
  primaryColor: '#eff4ff',
  primaryTextColor: '#0f172a',
  primaryBorderColor: '#1e40af',
  secondaryColor: '#f8fafc',
  secondaryTextColor: '#0f172a',
  secondaryBorderColor: '#cbd5e1',
  tertiaryColor: '#ffffff',
  tertiaryTextColor: '#0f172a',
  tertiaryBorderColor: '#cbd5e1',
  lineColor: '#475569',
  textColor: '#0f172a',
  mainBkg: '#ffffff',
  nodeBorder: '#cbd5e1',
  clusterBkg: '#f8fafc',
  clusterBorder: '#cbd5e1',
  edgeLabelBackground: '#ffffff',
  fontFamily: 'IBM Plex Sans, system-ui, sans-serif',
  fontSize: '13px',
};

const TODAY_FLOW_CHART = `flowchart TD
  A["External Agent<br/>(Claude Code, Cursor, n8n, Chat)"] --> B["POST /api/mcp<br/>Blanket mcp OAuth scope"]
  B --> C["search_operations<br/>57.3 KB catalog + SHA-256 contractHash"]
  C --> D["open_panel<br/>194.8 KB mcp-app.html iframe wall"]
  D --> E["visibility: app tools<br/>upload_image · unkeep · approve"]
  E --> F["Dead-end for headless hosts<br/>No widget runtime available"]

  style A fill:#f8fafc,stroke:#cbd5e1,color:#0f172a
  style B fill:#ffffff,stroke:#cbd5e1,color:#0f172a
  style C fill:#ffffff,stroke:#cbd5e1,color:#0f172a
  style D fill:#fef2f2,stroke:#b91c1c,color:#7f1d1d
  style E fill:#fef2f2,stroke:#b91c1c,color:#7f1d1d
  style F fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
`;

const PROPOSED_FLOW_CHART = `flowchart TD
  A["External Agent<br/>(Any MCP host: CLI, IDE, CI, Chat)"] --> B["workflow_* typed MCP tool<br/>1.8 KB schema from Ask nodes"]
  B --> C["Scoped OAuth token<br/>workflows:&lt;id&gt;:run"]
  C --> D{"maxCredits pre-flight guard<br/>0.08 ms local / server check"}
  D -- "Over budget" --> E["Blocked before render<br/>0 credits burned"]
  D -- "Within cap" --> F["Server-side async job handle<br/>Signed URLs + optional open_panel"]

  style A fill:#f8fafc,stroke:#cbd5e1,color:#0f172a
  style B fill:#eff4ff,stroke:#1e40af,color:#0f172a
  style C fill:#eff4ff,stroke:#1e40af,color:#0f172a
  style D fill:#ffffff,stroke:#1e40af,color:#0f172a
  style E fill:#fffbeb,stroke:#b45309,color:#78350f
  style F fill:#ecfdf5,stroke:#047857,color:#064e3b
`;

export function ArchitectureCompare() {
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
            aria-selected={view === 'mermaid'}
            className={view === 'mermaid' ? 'arch-seg-btn active' : 'arch-seg-btn'}
            onClick={() => setView('mermaid')}
          >
            Protocol flow (Mermaid)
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
              Humans author visual pipelines in Dream. Dispatch compiles each one into a single
              credit-capped MCP tool.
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
            <MermaidDiagram
              chart={TODAY_FLOW_CHART}
              title="Today: UI-Streaming Proxy"
              caption="Multi-hop discovery ending in a 194.8 KB iframe wall for headless hosts."
              themeVariables={MERMAID_LIGHT_THEME}
              className="arch-mermaid-fig"
            />
          </div>
          <div className="arch-mermaid-pane arch-mermaid-proposed">
            <MermaidDiagram
              chart={PROPOSED_FLOW_CHART}
              title="Proposed: Compiled Workflow Tool"
              caption="Direct typed MCP invocation with pre-flight credit guard and scoped OAuth."
              themeVariables={MERMAID_LIGHT_THEME}
              className="arch-mermaid-fig"
            />
          </div>
        </div>
      )}
    </div>
  );
}
