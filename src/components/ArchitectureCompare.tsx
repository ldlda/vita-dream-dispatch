export function ArchitectureCompare() {
  return (
    <div className="arch-compare" aria-label="Architecture comparison: Today versus Proposed">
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
              <code>open_panel</code>) and <code>visibility: ["app"]</code>.
            </dd>
          </div>
          <div className="arch-row">
            <dt>Authorization</dt>
            <dd>
              One blanket <code>mcp</code> scope claiming to manage members, billing, or settings.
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
              One-click Publish to Dispatch turns a workflow&apos;s <code>Ask</code> nodes into a
              direct tool like <code>workflow_short_film_preprod</code>.
            </dd>
          </div>
          <div className="arch-row">
            <dt>Studio actions</dt>
            <dd>
              Headless-first JSON job handles and signed URLs everywhere; <code>open_panel</code>{' '}
              becomes optional progressive enhancement for chat hosts.
            </dd>
          </div>
          <div className="arch-row">
            <dt>Authorization</dt>
            <dd>
              Per-workflow OAuth grants (<code>workflows:short_film_preprod:run</code>) paired with
              a hard <code>maxCredits</code> ceiling.
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
