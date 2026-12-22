import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium, type Browser, type Page } from 'playwright-core';

export interface PreRenderedDiagram {
  svg: string;
  source: string;
}

export interface Day1Diagrams {
  today: PreRenderedDiagram;
  proposed: PreRenderedDiagram;
}

export interface Day2Diagrams {
  topology: PreRenderedDiagram;
  sequence: PreRenderedDiagram;
}

const require = createRequire(import.meta.url);
const MERMAID_BUNDLE_PATH = require.resolve('mermaid/dist/mermaid.min.js');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter((p): p is string => Boolean(p));

function findChromeExecutable(): string {
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    `No Chromium/Chrome executable found for build-time Mermaid SSR. Checked: ${CHROME_CANDIDATES.join(', ')}`,
  );
}

interface RenderJob {
  id: string;
  source: string;
  themeVariables: Record<string, string>;
}

interface SharedMermaidSession {
  browser: Browser;
  page: Page;
}

const GLOBAL_CLOSE_KEY = '__vdfnCloseMermaidBrowser';
let sharedSessionPromise: Promise<SharedMermaidSession> | null = null;
let renderQueue: Promise<unknown> = Promise.resolve();

async function getSharedSession(): Promise<SharedMermaidSession> {
  if (!sharedSessionPromise) {
    sharedSessionPromise = (async () => {
      const executablePath = findChromeExecutable();
      const browser = await chromium.launch({
        executablePath,
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
      });

      const page = await browser.newPage({
        viewport: { width: 1600, height: 1200 },
        deviceScaleFactor: 2,
      });
      await page.setContent(
        '<!doctype html><html><head><meta charset="utf-8" /></head><body style="margin:0;background:#ffffff"></body></html>',
      );
      await page.addScriptTag({ path: MERMAID_BUNDLE_PATH });

      return { browser, page };
    })().catch((err) => {
      sharedSessionPromise = null;
      throw err;
    });

    (globalThis as Record<string, unknown>)[GLOBAL_CLOSE_KEY] = closeDiagramBrowser;
  }

  return sharedSessionPromise;
}

export async function closeDiagramBrowser(): Promise<void> {
  const pending = sharedSessionPromise;
  sharedSessionPromise = null;
  if (!pending) return;
  try {
    const { browser } = await pending;
    await browser.close();
  } catch {
    // Ignore close errors if launch failed or browser already exited.
  }
}

async function renderBatchWithMermaid(jobs: RenderJob[]): Promise<Record<string, string>> {
  const task = renderQueue.then(async () => {
    const { page } = await getSharedSession();
    const results: Record<string, string> = {};

    for (const job of jobs) {
      const svg = await page.evaluate(
        async ({ id, source, themeVariables }) => {
          const m = (window as unknown as {
            mermaid: {
              initialize: (cfg: Record<string, unknown>) => void;
              render: (id: string, text: string) => Promise<{ svg: string }>;
            };
          }).mermaid;

          m.initialize({
            startOnLoad: false,
            securityLevel: 'strict',
            theme: 'base',
            flowchart: {
              curve: 'basis',
              padding: 16,
              htmlLabels: true,
              useMaxWidth: false,
            },
            sequence: {
              mirrorActors: false,
              actorMargin: 44,
              boxMargin: 10,
              messageMargin: 30,
              useMaxWidth: false,
            },
            themeVariables,
          });

          const { svg: rendered } = await m.render(id, source.trim());
          return rendered;
        },
        job,
      );
      results[job.id] = svg;
    }

    return results;
  });

  renderQueue = task.catch(() => {});
  return task;
}

const DAY1_THEME: Record<string, string> = {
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

const DAY1_TODAY_SOURCE = `flowchart TD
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
  style F fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d`;

const DAY1_PROPOSED_SOURCE = `flowchart TD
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
  style F fill:#ecfdf5,stroke:#047857,color:#064e3b`;

const DAY2_THEME: Record<string, string> = {
  background: '#ffffff',
  primaryColor: '#e8effd',
  primaryTextColor: '#0f172a',
  primaryBorderColor: '#1e4ed8',
  secondaryColor: '#e3f4f1',
  secondaryTextColor: '#0f172a',
  secondaryBorderColor: '#0d7a6f',
  tertiaryColor: '#fef3e2',
  tertiaryTextColor: '#0f172a',
  tertiaryBorderColor: '#b45309',
  lineColor: '#475569',
  textColor: '#0f172a',
  mainBkg: '#f8fafc',
  nodeBorder: '#cbd5e1',
  clusterBkg: '#f3f6fa',
  clusterBorder: '#cbd5e1',
  edgeLabelBackground: '#ffffff',
  actorBkg: '#e8effd',
  actorBorder: '#1e4ed8',
  actorTextColor: '#0f172a',
  actorLineColor: '#94a3b8',
  signalColor: '#1e4ed8',
  signalTextColor: '#0f172a',
  labelBoxBkgColor: '#f3f6fa',
  labelBoxBorderColor: '#cbd5e1',
  labelTextColor: '#0f172a',
  noteBkgColor: '#fef3e2',
  noteBorderColor: '#eab367',
  noteTextColor: '#0f172a',
  activationBkgColor: '#e8effd',
  activationBorderColor: '#1e4ed8',
  fontFamily: "'IBM Plex Mono', ui-monospace, monospace",
  fontSize: '12px',
};

const DAY2_TOPOLOGY_SOURCE = `flowchart TB
  subgraph S1["1. Entry Surfaces"]
    direction LR
    WC["Web Chat<br/>POST /api/v1/brands/:id/chat"]
    WF["Workflow Canvas + Ask Dream<br/>?assistantSid=..."]
    RT["Routines<br/>Fresh session per trigger"]
    DM["Dispatch MCP<br/>POST /api/mcp (2025-03-26)"]
  end

  subgraph S2["2. pam Orchestration Loop"]
    direction LR
    SSE["Sequenced SSE Turn Loop<br/>994 ms TTFT · 11 data-pam-seq"]
    PIPE["Pipelined Tool Dispatch<br/>Overlapping tool calls"]
    DAG["Dry-Run Graph Mutation<br/>/workflows/validate · /versions"]
    FAN["Async Render Fan-Out<br/>requestId polling -> finalize"]
  end

  subgraph S3["3. Bifurcated Tooling & Brand Context"]
    direction LR
    BASH["Dream Web POSIX bash<br/>INDEX.tsv · Guidelines · SKILL.md<br/>/memories/mine (0/30 cap)"]
    MCP3["Dispatch MCP 3 Model Meta-Tools<br/>search_operations (16 ops · 57,261 B · 79.7 ms)<br/>execute_operation (64-hex contractHash) · open_panel"]
    WIDGET["pam-widget 2.1.0 (194,799 B)<br/>mcp-app.html iframe · postMessage<br/>3 app-private: upload_image · unkeep · decide_connector_action"]
  end

  subgraph S4["4. Org-Governed 48-Model Router"]
    ROUTER["/api/v1/brands/:id/model-policy<br/>Video 14 · Images 12 · Voiceover 10<br/>Chat & Text 6 · Music 3 · Transcription 3"]
  end

  subgraph S5["5. Guardrails, Audit & HITL Gates"]
    direction LR
    SAFE["Content Safety & Read Scanner<br/>Two-check text · 7 image thresholds<br/>/content-findings · /content-policy"]
    AUDIT["Governance & Integrity<br/>Hash-chained /audit · OAuth S256 PKCE<br/>idempotencyKey (8-128 chars)"]
    HITL["Human-in-the-Loop Gates<br/>open_panel decisionToken · Workflow diffs<br/>finalize / unkeep shelf · /approval"]
  end

  WC --> SSE
  WF --> DAG
  RT --> SSE
  DM --> MCP3
  SSE --> PIPE
  DAG --> FAN
  PIPE --> BASH
  MCP3 <--> WIDGET
  BASH --> ROUTER
  MCP3 --> ROUTER
  FAN --> ROUTER
  ROUTER --> SAFE
  ROUTER --> AUDIT
  WIDGET --> HITL
  DAG --> HITL
  SAFE --> AUDIT`;

const DAY2_SEQUENCE_SOURCE = `sequenceDiagram
  autonumber
  participant C as Client / Assistant
  participant P as pam Orchestrator
  participant B as POSIX bash Sandbox
  participant W as pam-widget 2.1.0 (194,799 B)

  rect rgb(232, 239, 253)
    Note over C,B: Phase 1 — Captured Web Chat SSE Turn (12,242 ms total)
    C->>P: POST /api/v1/brands/:id/chat (0 ms)
    P-->>C: 200 text/event-stream · data-pam-turn + data-pam-queue (994 ms TTFT)
    P->>B: bash #1 tool-input-available (4,073 ms)
    P->>B: bash #2 tool-input-available (4,452 ms — overlaps #1 by 384 ms)
    B-->>P: bash #1 tool-output-available (4,836 ms · 763 ms)
    B-->>P: bash #2 tool-output-available (4,945 ms · 493 ms)
    P->>B: bash #3 inspect INDEX.tsv & memory (6,724 ms)
    B-->>P: bash #3 tool-output-available (6,808 ms · 84 ms)
    P-->>C: 83 text-delta chunks (11,444–12,242 ms · 798 ms) + 11 data-pam-seq + [DONE]
  end

  rect rgb(254, 243, 226)
    Note over C,W: Phase 2 — Dispatch MCP Connector HITL Approval Gate
    C->>P: execute_operation (operation + 64-hex contractHash)
    P-->>C: openPanel directive (approval view)
    C->>W: open_panel mounts mcp-app.html iframe (postMessage ui/initialize)
    P-->>W: ui/notifications/tool-result with result._meta.decisionToken
    Note over W: Human inspects exact connector payload and approves
    W->>P: decide_connector_action (approvalId, decision, decisionToken)
    C->>P: poll connector_action_result (pending -> running -> done)
    P-->>C: Terminal action result recorded to hash-chained /audit
  end`;

export async function renderDay1Diagrams(): Promise<Day1Diagrams> {
  const rendered = await renderBatchWithMermaid([
    { id: 'vdfn_day1_today', source: DAY1_TODAY_SOURCE, themeVariables: DAY1_THEME },
    { id: 'vdfn_day1_proposed', source: DAY1_PROPOSED_SOURCE, themeVariables: DAY1_THEME },
  ]);

  return {
    today: {
      source: DAY1_TODAY_SOURCE,
      svg: rendered.vdfn_day1_today,
    },
    proposed: {
      source: DAY1_PROPOSED_SOURCE,
      svg: rendered.vdfn_day1_proposed,
    },
  };
}

export async function renderDay2Diagrams(): Promise<Day2Diagrams> {
  const rendered = await renderBatchWithMermaid([
    { id: 'vdfn_day2_topology', source: DAY2_TOPOLOGY_SOURCE, themeVariables: DAY2_THEME },
    { id: 'vdfn_day2_sequence', source: DAY2_SEQUENCE_SOURCE, themeVariables: DAY2_THEME },
  ]);

  return {
    topology: {
      source: DAY2_TOPOLOGY_SOURCE,
      svg: rendered.vdfn_day2_topology,
    },
    sequence: {
      source: DAY2_SEQUENCE_SOURCE,
      svg: rendered.vdfn_day2_sequence,
    },
  };
}
