import { ArchitectureCompare } from './components/ArchitectureCompare';
import { FieldEvidence } from './components/FieldEvidence';
import { WorkflowCompiler } from './components/WorkflowCompiler';

const SHIM_REPO_URL = 'https://github.com/ldlda/vita-dream-dispatch/tree/main/shim';
const REPO_URL = 'https://github.com/ldlda/vita-dream-dispatch';

export default function App() {
  return (
    <div className="page">
      <header className="site-header">
        <div className="stage header-inner">
          <a className="brand-mark" href="#top">
            Vita Dream Dispatch
          </a>
          <nav className="header-nav" aria-label="Page sections">
            <a href="#thesis">Thesis</a>
            <a href="#compiler-workbench">Compiler workbench</a>
            <a href="#field-evidence">Field evidence</a>
            <a
              className="nav-action"
              href={SHIM_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Python bridge on GitHub
            </a>
          </nav>
        </div>
      </header>

      <main id="top">
        <article className="essay">
          {/* Hero / Thesis */}
          <section id="thesis" className="hero prose-band">
            <h1>Compile workflows, don&apos;t stream UI.</h1>
            <p className="hero-lead">
              Dispatch today asks an external AI to behave like a human clicking through Vita
              Dream&apos;s web app — discovering 16 render primitives behind{' '}
              <code>search_operations</code>, passing per-call <code>contractHash</code> tokens,
              and opening a 195 KB iframe just to upload a reference frame or approve an action.
            </p>
            <p className="hero-lead">
              There is a sharper architecture for a creative studio: keep visual pipeline
              authoring inside Dream, and compile each published workflow into one typed,
              credit-capped, headless-first MCP tool.
            </p>
            <div className="hero-actions">
              <a className="btn-primary" href="#compiler-workbench">
                Try the workflow compiler
              </a>
              <a
                className="btn-secondary"
                href={SHIM_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Read the runnable stdio bridge
              </a>
            </div>
          </section>

          <section className="stage compare-band">
            <ArchitectureCompare />
          </section>

          {/* The Assumption We Drop */}
          <section className="prose-band section-space">
            <h2>Drop two assumptions about AI and studio tools</h2>
            <p>
              When teams talk about bringing workflows to Dispatch, two assumptions sneak into the
              room unchallenged. The first is that an external model like Claude or ChatGPT should
              wire and edit node graphs over chat. The second is that MCP integration means
              embedding Vita Dream&apos;s web interface inside a chat sidebar.
            </p>
            <p>
              Drop both. External agents are clumsy visual graph editors, and most high-value
              automation hosts — Claude Code, Cursor, Slack bots, n8n, and production CI pipelines
              — cannot render a 195 KB HTML widget at all. Meanwhile, filmmakers and brand
              directors already know how to build 13-step pre-production pipelines and 16:9 color
              grades visually in Dream.
            </p>

            <h2>One button: Publish to Dispatch</h2>
            <p>
              Instead of exposing raw primitives or streaming UI chrome, give studio authors a
              single <strong>Publish to Dispatch</strong> action on any Dream workflow. Publishing
              walks the graph, extracts its <code>Ask</code> nodes into a strict JSON schema, and
              registers one direct MCP tool — such as <code>workflow_short_film_preprod</code> or{' '}
              <code>workflow_cinematic_color_grade</code>.
            </p>
            <p>
              The external AI sends structured inputs plus a hard <code>maxCredits</code> budget.
              Dispatch validates the estimated spend before burning a single render credit, executes
              the graph server-side, and returns an async job handle with signed artifact URLs.
            </p>
            <p>
              Under this model, <code>open_panel</code> turns into optional progressive enhancement:
              chat hosts like Claude.ai can render a rich progress view when available, while
              headless hosts keep moving with plain JSON and <code>check_render_status</code>. Just
              as importantly, OAuth shrinks from a blanket <code>mcp</code> grant claiming to
              manage members, billing, or settings down to a scoped, spend-capped token for the
              exact workflow being run.
            </p>

            <h2>What about uploads and &ldquo;must-be-human&rdquo; actions?</h2>
            <p>
              The obvious pushback is that Vita Dream locked <code>upload_image</code>,{' '}
              <code>unkeep</code>, and <code>decide_connector_action</code> to{' '}
              <code>visibility: [&quot;app&quot;]</code> for a reason. Look closer, though, and
              the iframe is conflating two very different problems:
            </p>
            <dl className="mechanism-list">
              <div className="mechanism-row">
                <dt>File uploads (payload size, not security)</dt>
                <dd>
                  You can&apos;t push a 10 MB PNG through an LLM tool call as base64. The standard
                  fix is a short-lived presigned S3 <code>PUT</code> URL from{' '}
                  <code>request_upload_url</code> (plus <code>ingest_asset(url)</code> for files
                  already in Drive, Figma, or S3). Claude Code or n8n uploads straight from disk
                  and calls <code>confirm_upload</code>; Claude.ai still renders the drag-and-drop
                  widget on top of that exact same endpoint.
                </dd>
              </div>
              <div className="mechanism-row">
                <dt>True human approvals (publishing ads, spend over cap)</dt>
                <dd>
                  Keeping an agent from clicking Approve on a live Meta Ads publish is genuine
                  security — and it was solved a decade ago without iframes. Return an out-of-band{' '}
                  <code>approvalUrl</code> (<code>https://dream.vita.day/approvals/&lt;id&gt;</code>)
                  alongside <code>openPanel</code>, and keep polling{' '}
                  <code>connector_action_result</code> (which Dispatch already has). Claude Code
                  prints a link, Slack pings a creative director, and the human approves inside
                  Dream&apos;s own authenticated session.
                </dd>
              </div>
            </dl>
            <blockquote className="irony-note">
              <strong>The auth irony:</strong> Dispatch is cautious enough to lock{' '}
              <code>upload_image</code> behind a 195 KB iframe, yet its single <code>mcp</code>{' '}
              OAuth consent screen still asks for{' '}
              <em>&ldquo;Manage members, billing or settings&rdquo;</em> with no per-call credit
              cap. Real auth is least-privilege per-workflow scopes, server-side{' '}
              <code>maxCredits</code> limits, and out-of-band approval links — not an iframe wall.
            </blockquote>

            <h2>What this unclogs</h2>
            <ul className="unclog-list">
              <li>
                <strong>Build once, dispatch safely anywhere:</strong> creative directors QA a
                13-step workflow in Dream once, and PMs, marketers, or agents run it by passing
                brief inputs — zero prompt drift, zero node-wiring in chat.
              </li>
              <li>
                <strong>Escape the two-app walled garden:</strong> headless fallback + loopback
                OAuth turns Dispatch from a Claude.ai/ChatGPT sidebar into programmable creative
                infrastructure for Claude Code, Cursor, Slack bots, n8n, and Shopify/CMS pipelines.
              </li>
              <li>
                <strong>Enterprise rollout without security blockers:</strong> brand admins can
                issue an agency or automation a token scoped to one workflow and a hard credit cap
                instead of handing over an all-or-nothing account grant.
              </li>
            </ul>

            <h2>Beyond the user: the LLM, the business, and the skeptic</h2>
            <dl className="mechanism-list">
              <div className="mechanism-row">
                <dt>The LLM&apos;s view — stop making agents solve puzzles</dt>
                <dd>
                  For an agent-first protocol, Dispatch is surprisingly hostile to LLMs. Before it
                  can do anything, a model has to pull a <code>57.2 KB</code> catalog via{' '}
                  <code>search_operations</code>, copy a 64-character SHA-256{' '}
                  <code>contractHash</code> verbatim without a single slip, mint an{' '}
                  <code>idempotencyKey</code>, and then stop dead whenever a file upload or
                  gallery check demands <code>open_panel</code>. Even the official docs
                  (<code>/docs/reference/capabilities-and-models</code>) mark Music and Transcribe
                  as unsupported while <code>operations.json</code> exposes both{' '}
                  <code>generate_music</code> and <code>transcribe_audio</code>. Every extra
                  indirection burns context and craters reliability on smaller, faster models.
                </dd>
              </div>
              <div className="mechanism-row">
                <dt>The business case — credit velocity needs safe automation</dt>
                <dd>
                  Vita Dream monetizes credits. One marketer clicking through an iframe inside
                  Claude.ai burns a handful of renders a day; a published workflow compiled into a
                  headless MCP tool and wired into Shopify, a CMS, Slack, or an agency pipeline
                  drives orders-of-magnitude higher credit volume — <em>if</em> security and
                  finance teams can hand out per-workflow, spend-capped tokens instead of a
                  blanket grant over the entire brand pool.
                </dd>
              </div>
              <div className="mechanism-row">
                <dt>The skeptic&apos;s question — should chat-MCP work this way at all?</dt>
                <dd>
                  If a human has to upload files, watch progress bars, browse a gallery, and click
                  Approve inside a <code>195 KB</code> embedded UI, why are they inside Claude.ai
                  instead of <code>dream.vita.day</code>? Rebuilding a cramped version of Dream
                  inside another company&apos;s chat window is the worst of both worlds: clunkier
                  than the web app for humans, and unusable by headless agents. Dispatch only
                  earns its keep when it does what the web app cannot — reliable, headless
                  execution of vetted creative pipelines from wherever work already happens.
                </dd>
              </div>
            </dl>
          </section>

          {/* The One Memorable Interactive Centerpiece */}
          <div className="stage workbench-band">
            <WorkflowCompiler />
          </div>

          {/* Supporting Field Evidence */}
          <section id="field-evidence" className="prose-band section-space">
            <h2>What we found when we actually connected</h2>
            <p>
              This proposal did not start from theory. We authenticated against the live endpoint
              at <code>https://dream.vita.day/api/mcp</code>, recorded every wire payload across
              OAuth discovery, <code>tools/list</code>, <code>search_operations</code>, and{' '}
              <code>mcp-app.html</code>, and ran a read-only stdio bridge against production. Five
              measurements on the wire explain why the UI-remote model stalls out for external
              agents.
            </p>
          </section>

          <section className="stage evidence-band">
            <FieldEvidence />
          </section>

          {/* Closing */}
          <section className="prose-band section-space closing-band">
            <h2>Proof you can run right now</h2>
            <p>
              Rather than stop at a diagram, we built{' '}
              <a href={SHIM_REPO_URL} target="_blank" rel="noopener noreferrer">
                <code>shim/dispatch_bridge.py</code>
              </a>
              — a zero-dependency Python 3 stdio MCP server that sits in front of{' '}
              <code>dream.vita.day/api/mcp</code> today. It flattens all 16 operations with cached{' '}
              <code>contractHash</code> tokens, compiles the two workflow JSON specs above into
              direct tools with a pre-flight <code>maxCredits</code> guard, answers{' '}
              <code>prompts/list</code> in <code>0.07 ms</code> instead of waiting 40 seconds,
              attaches headless fallback URLs to panel responses, and retries transient 502/504
              responses without duplicating renders.
            </p>
            <p>
              Moving those same four behaviors natively onto Dispatch turns Vita Dream from a web
              app that an AI has to puppet into a creative production engine that any agent can
              safely call.
            </p>
          </section>
        </article>
      </main>

      <footer className="site-footer">
        <div className="stage footer-inner">
          <span>Vita Dream Dispatch architecture proposal and live stdio bridge</span>
          <div className="footer-links">
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              Repository
            </a>
            <a href={SHIM_REPO_URL} target="_blank" rel="noopener noreferrer">
              Python bridge (shim/)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
