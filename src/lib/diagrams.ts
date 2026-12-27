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

export interface Day3Diagrams {
  funnel: PreRenderedDiagram;
  loop: PreRenderedDiagram;
}

export interface Day4Diagrams {
  loop: PreRenderedDiagram;
  triage: PreRenderedDiagram;
}

export interface Day5Diagrams {
  flywheel: PreRenderedDiagram;
  governance: PreRenderedDiagram;
}

export interface BonusWorkflowAuthoringDiagrams {
  todaySplit: PreRenderedDiagram;
  proposedSplit: PreRenderedDiagram;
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

const DAY3_THEME: Record<string, string> = {
  background: '#ffffff',
  primaryColor: '#e6f4f1',
  primaryTextColor: '#14191f',
  primaryBorderColor: '#0f766e',
  secondaryColor: '#fef3e2',
  secondaryTextColor: '#14191f',
  secondaryBorderColor: '#b45309',
  tertiaryColor: '#fff1f2',
  tertiaryTextColor: '#881337',
  tertiaryBorderColor: '#be123c',
  lineColor: '#4d5966',
  textColor: '#14191f',
  mainBkg: '#ffffff',
  nodeBorder: '#cbd5e1',
  clusterBkg: '#f6f7f5',
  clusterBorder: '#d2d8dc',
  edgeLabelBackground: '#ffffff',
  fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
  fontSize: '13px',
};

const DAY3_FUNNEL_SOURCE = `flowchart TD
  IN["Generated 9:16 Branded Video<br/>MP4 + Brand Kit JSON"] --> T1

  subgraph T1["Tier 1 — Deterministic Hard Gates (~0.4s CPU, $0 VLM)"]
    direction LR
    G1["Format & Timing<br/>9:16, >=24fps, 3.5–15s"]
    G2["Brand Palette ΔE<br/>CIELAB <= 24.0"]
    G3["UI Safe-Zone Mask<br/>Bottom 20% <= 5% ink"]
    G4["Broadcast Audio<br/>-14 ±3.0 LUFS, <= -1 dBTP"]
  end

  T1 -- "Any gate fails" --> REJ1["Hard Reject + Failure Code<br/>(BRAND_PALETTE_DRIFT / SAFE_ZONE / AUDIO)"]
  T1 -- "All gates pass" --> T2

  subgraph T2["Tier 2 — Anchored Bradley-Terry Arena (Position-Debiased)"]
    direction LR
    PAIR["A/B + B/A Swapped Pairs<br/>vs. Publish Floor (1500) & Gold (2005)"]
    BT["Iterative MM Solver<br/>+ Bootstrap 95% CI"]
    PAIR --> BT
  end

  T2 -- "Elo < 1500 Anchor" --> REJ2["Creative Reject<br/>(WEAK_HOOK_PACING)"]
  T2 -- "Elo >= 1500 Anchor" --> PUB["Publish-Ready Queue<br/>100% Precision@Publish"]

  PUB --> T3["Tier 3 — Weekly Human CD Audit<br/>Cohen's κ >= 0.80 & Anchor Drift Check"]
  REJ1 --> KNOB["Agent-Knob Attribution Router"]
  REJ2 --> KNOB

  style IN fill:#f6f7f5,stroke:#94a3b8,color:#14191f
  style REJ1 fill:#fff1f2,stroke:#be123c,color:#881337
  style REJ2 fill:#fef3e2,stroke:#b45309,color:#78350f
  style PUB fill:#ecfdf5,stroke:#15803d,color:#14532d
  style T3 fill:#e6f4f1,stroke:#0f766e,color:#14191f
  style KNOB fill:#e6f4f1,stroke:#0f766e,color:#14191f`;

const DAY3_LOOP_SOURCE = `flowchart LR
  subgraph FAIL["Measured Failure Codes (Real AI Corpus)"]
    F1["BRAND_PALETTE_DRIFT<br/>ΔE = 84.1 + Coca-Cola logo"]
    F2["SAFE_ZONE_OCCLUSION<br/>22.2% bottom rail"]
    F3["AUDIO_LOUDNESS_CLIP<br/>-3.0 LUFS / +2.7 dBTP"]
    F4["WEAK_HOOK_PACING<br/>3.47 energy, 1292.5 Elo"]
  end

  subgraph KNOBS["Target Agent Subsystems"]
    K1["Brand-Kit RAG & firstFrame<br/>(Prompt + Keyframe Lock)"]
    K2["Layout Safe-Zone Mask<br/>(Compositor Coordinates)"]
    K3["Two-Pass EBU R128 Bus<br/>(ffmpeg loudnorm)"]
    K4["First-2s Hook Policy<br/>(Storyboard Shot Router)"]
  end

  subgraph VER["Release Verification (Fixed Anchor Ladder)"]
    V1["v1 -> v2: Palette + Safe-Zone<br/>T1 Pass 0% -> 50%"]
    V2["v2 -> v3: R128 + Veo Native SFX<br/>Clears 1500 Anchor (1541 Elo)"]
    V3["v3 -> v4: Kinetic Macro Hook<br/>1971 Elo (vs 2005 Gold Anchor)"]
  end

  F1 --> K1 --> V1
  F2 --> K2 --> V1
  F3 --> K3 --> V2
  F4 --> K4 --> V2
  V1 --> V2 --> V3

  style F1 fill:#fff1f2,stroke:#be123c,color:#881337
  style F2 fill:#fff1f2,stroke:#be123c,color:#881337
  style F3 fill:#fff1f2,stroke:#be123c,color:#881337
  style F4 fill:#fef3e2,stroke:#b45309,color:#78350f
  style V2 fill:#ecfdf5,stroke:#15803d,color:#14532d
  style V3 fill:#ecfdf5,stroke:#15803d,color:#14532d`;

export async function renderDay3Diagrams(): Promise<Day3Diagrams> {
  const rendered = await renderBatchWithMermaid([
    { id: 'vdfn_day3_funnel', source: DAY3_FUNNEL_SOURCE, themeVariables: DAY3_THEME },
    { id: 'vdfn_day3_loop', source: DAY3_LOOP_SOURCE, themeVariables: DAY3_THEME },
  ]);

  return {
    funnel: {
      source: DAY3_FUNNEL_SOURCE,
      svg: rendered.vdfn_day3_funnel,
    },
    loop: {
      source: DAY3_LOOP_SOURCE,
      svg: rendered.vdfn_day3_loop,
    },
  };
}

const DAY4_THEME: Record<string, string> = {
  background: '#ffffff',
  primaryColor: '#eef0ff',
  primaryTextColor: '#0f172a',
  primaryBorderColor: '#3b49df',
  secondaryColor: '#ecfdf5',
  secondaryTextColor: '#0f172a',
  secondaryBorderColor: '#059669',
  tertiaryColor: '#fffbeb',
  tertiaryTextColor: '#0f172a',
  tertiaryBorderColor: '#d97706',
  lineColor: '#475569',
  textColor: '#0f172a',
  mainBkg: '#ffffff',
  nodeBorder: '#cbd5e1',
  clusterBkg: '#f7f8fa',
  clusterBorder: '#dce1e8',
  edgeLabelBackground: '#ffffff',
  fontFamily: "'DM Sans', system-ui, sans-serif",
  fontSize: '13px',
};

const DAY4_LOOP_SOURCE = `flowchart LR
  BRIEF["Brief + Brand Kit<br/>Copy · Ratio · Safe Zones"] --> GEN["Vita Dream<br/>generate_image"]
  GEN --> DET["5 CPU Defect Gates ($0)<br/>D1 Brand ΔE <= 24 · D2 4-pass OCR<br/>D3 Safe Zone · D4 WCAG >= 3.5:1<br/>D5 Exposure & Sharpness"]

  DET -- "0 defects" --> SHIP["Ship Creative<br/>Zero human touch"]
  DET -- "Defects" --> ROUTER{"3-Tier Triage"}

  ROUTER -- "Mild ΔE / clip" --> T1["Tier 1 · Local LUT<br/>0 credits · <150 ms"]
  ROUTER -- "Localized copy / zone" --> T2["Tier 2 · Surgical Edit<br/>refs:[artifact] · 1 cr"]
  ROUTER -- "Severe ΔE / structural" --> T3["Tier 3 · Constrained Regen<br/>Drop ref + guards · 1 cr"]

  T1 --> GUARD["Re-check All 5 Gates<br/>+ Monotonic Guard"]
  T2 --> GUARD
  T3 --> GUARD

  GUARD -- "0 defects" --> SHIP
  GUARD -- "Regressed" --> RB["Rollback v(t)<br/>Escalate tier"]
  RB --> ROUTER
  GUARD -- "Cap reached" --> ESC["Human CD Review<br/>Best candidate"]

  style BRIEF fill:#f7f8fa,stroke:#94a3b8,color:#0f172a
  style DET fill:#eef0ff,stroke:#3b49df,color:#0f172a
  style SHIP fill:#ecfdf5,stroke:#059669,color:#064e3b
  style T1 fill:#ecfdf5,stroke:#059669,color:#064e3b
  style T2 fill:#eef0ff,stroke:#3b49df,color:#1e1b4b
  style T3 fill:#fffbeb,stroke:#d97706,color:#78350f
  style RB fill:#fef2f2,stroke:#dc2626,color:#7f1d1d
  style ESC fill:#fffbeb,stroke:#d97706,color:#78350f`;

const DAY4_TRIAGE_SOURCE = `flowchart LR
  subgraph CASES["5 Live Vita Dream Cases (v0 -> vFinal)"]
    C1["Case 01: Palette Drift<br/>v0 ΔE 35.0 · Score 53.42"]
    C2["Case 02: Reels 9:16 Safe Zone<br/>v0 3 UI overlaps · Score 56.98"]
    C3["Case 03: Sunlit Copy Contrast<br/>v0 Recall 0.33 · Score 30.17"]
    C4["Case 04: Brand Hero Control<br/>v0 ΔE 24.46 · Score 0.64"]
    C5["Case 05: Copy Typo & Margin<br/>v0 ΔE 21.21 · Score 28.0"]
  end

  subgraph ROUTE["Autonomous Action Taken"]
    R1["Tier 3 Constrained Regen<br/>1 call · 22.8s · 1 credit"]
    R2["Tier 3 x2 + Regression Rollback<br/>v1 blocking 2->3 rolled back; v2 accepted"]
    R3["Tier 3 Constrained Regen x2<br/>2 calls · 53.1s · 2 credits"]
    R4["Tier 1 Local Luma-Preserving LUT<br/>0 calls · 0.14s · 0 credits"]
    R5["Tier 2 Artifact-Anchored Surgical Edit<br/>refs:[artifact] · 1 call · 1 credit"]
  end

  subgraph OUT["Verified Outcome"]
    O1["PASSED · Score 0.0<br/>ΔE 22.0 · Recall 1.0"]
    O2["ESCALATED · Score 46.24<br/>Blocked broken CTA from shipping"]
    O3["PASSED · Score 0.0<br/>WCAG 10.02:1 · Recall 1.0"]
    O4["PASSED · Score 0.0<br/>ΔE 20.85 · Contrast 13.0:1"]
    O5["PASSED · Score 0.0<br/>Shot preserved (ΔE 21.33)"]
  end

  C1 --> R1 --> O1
  C2 --> R2 --> O2
  C3 --> R3 --> O3
  C4 --> R4 --> O4
  C5 --> R5 --> O5

  style O1 fill:#ecfdf5,stroke:#059669,color:#064e3b
  style O2 fill:#fffbeb,stroke:#d97706,color:#78350f
  style O3 fill:#ecfdf5,stroke:#059669,color:#064e3b
  style O4 fill:#ecfdf5,stroke:#059669,color:#064e3b
  style O5 fill:#ecfdf5,stroke:#059669,color:#064e3b
  style R4 fill:#ecfdf5,stroke:#059669,color:#064e3b
  style R5 fill:#eef0ff,stroke:#3b49df,color:#1e1b4b`;

export async function renderDay4Diagrams(): Promise<Day4Diagrams> {
  const rendered = await renderBatchWithMermaid([
    { id: 'vdfn_day4_loop', source: DAY4_LOOP_SOURCE, themeVariables: DAY4_THEME },
    { id: 'vdfn_day4_triage', source: DAY4_TRIAGE_SOURCE, themeVariables: DAY4_THEME },
  ]);

  return {
    loop: {
      source: DAY4_LOOP_SOURCE,
      svg: rendered.vdfn_day4_loop,
    },
    triage: {
      source: DAY4_TRIAGE_SOURCE,
      svg: rendered.vdfn_day4_triage,
    },
  };
}

const DAY5_THEME: Record<string, string> = {
  background: '#ffffff',
  primaryColor: '#fdf2f2',
  primaryTextColor: '#141518',
  primaryBorderColor: '#9e1b24',
  secondaryColor: '#faf5eb',
  secondaryTextColor: '#141518',
  secondaryBorderColor: '#8a6d3b',
  tertiaryColor: '#edf7f2',
  tertiaryTextColor: '#141518',
  tertiaryBorderColor: '#176246',
  lineColor: '#5c5b57',
  textColor: '#141518',
  mainBkg: '#ffffff',
  nodeBorder: '#d9d6ce',
  clusterBkg: '#faf9f6',
  clusterBorder: '#e4e2dc',
  edgeLabelBackground: '#ffffff',
  fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
  fontSize: '13px',
};

const DAY5_FLYWHEEL_SOURCE = `flowchart LR
  P1["Phase 1 · Days 1-30<br/>1 Flagship Mega Mall Wedge<br/>Master KV -> 40 assets in 48h<br/>Starter 500K cr/mo"]
  P2["Phase 2 · Days 31-90<br/>12-Mall Regional Cluster<br/>3 Weekly/Weather Routines<br/>Pro 2M -> Advanced 5M cr/mo"]
  P3["Phase 3 · Months 4-12<br/>All 88 Malls · 4 Format Brands<br/>DOOH Reels + Tenant Co-Op<br/>Enterprise 10M+ cr/mo"]
  HALO["Vingroup Halo Expansion<br/>Vinhomes Townships + GSM Xanh SM<br/>Shared Audit & Compliance Sign-Off"]

  P1 -- "0 off-brand rejections<br/>10d -> 48h proof" --> P2
  P2 -- "80%+ WAU via Routines<br/>Gallery lock-in" --> P3
  P3 -- "CMO warm intro +<br/>Tenant co-op ROI" --> HALO
  P3 -. "New Playbooks & Assets<br/>compound switching cost" .-> P2

  style P1 fill:#fdf2f2,stroke:#9e1b24,color:#141518
  style P2 fill:#faf5eb,stroke:#8a6d3b,color:#141518
  style P3 fill:#edf7f2,stroke:#176246,color:#141518
  style HALO fill:#f2f0eb,stroke:#141518,color:#141518`;

const DAY5_GOVERNANCE_SOURCE = `flowchart LR
  ORG["Vincom Retail Org Pool<br/>10M+ cr/mo · Per-Mall Caps<br/>48-Model Policy"]

  subgraph BRANDS["4 Format-Tiered Brands"]
    B1["Vincom Center (6)<br/>Luxury Guidelines"]
    B2["Vincom Mega Mall (7)<br/>Events + DOOH Video"]
    B3["Vincom Plaza (61)<br/>Locked Localization DAG"]
    B4["Vincom+ (14)<br/>Weekly Routine Packs"]
  end

  subgraph ROLES["RBAC & Sequential Approval"]
    ADM["HQ Brand Ops (Admin)<br/>Guidelines, Playbooks, Safety"]
    EDT["Local Mall Staff (Editor)<br/>Ask -> Repeat Workflows"]
    VWR["Mall Directors & Tenants (Viewer)<br/>Sequential Sign-Off · 0 Spend Risk"]
  end

  OUT["Approved Gallery +<br/>Off-by-Default Ad Connectors<br/>Hash-chained /audit"]

  ORG --> BRANDS
  BRANDS --> ADM
  ADM -- "@Brand guidelines<br/>+ SKILL.md" --> EDT
  EDT -- "One after another" --> VWR
  VWR --> OUT

  style ORG fill:#fdf2f2,stroke:#9e1b24,color:#141518
  style ADM fill:#faf5eb,stroke:#8a6d3b,color:#141518
  style EDT fill:#ffffff,stroke:#5c5b57,color:#141518
  style VWR fill:#edf7f2,stroke:#176246,color:#141518
  style OUT fill:#edf7f2,stroke:#176246,color:#141518`;

export async function renderDay5Diagrams(): Promise<Day5Diagrams> {
  const rendered = await renderBatchWithMermaid([
    { id: 'vdfn_day5_flywheel', source: DAY5_FLYWHEEL_SOURCE, themeVariables: DAY5_THEME },
    { id: 'vdfn_day5_governance', source: DAY5_GOVERNANCE_SOURCE, themeVariables: DAY5_THEME },
  ]);

  return {
    flywheel: {
      source: DAY5_FLYWHEEL_SOURCE,
      svg: rendered.vdfn_day5_flywheel,
    },
    governance: {
      source: DAY5_GOVERNANCE_SOURCE,
      svg: rendered.vdfn_day5_governance,
    },
  };
}

const BONUS_WA_THEME: Record<string, string> = {
  background: '#ffffff',
  primaryColor: '#fdf3ec',
  primaryTextColor: '#161c24',
  primaryBorderColor: '#c2591a',
  secondaryColor: '#edf7f2',
  secondaryTextColor: '#161c24',
  secondaryBorderColor: '#1b6b4a',
  tertiaryColor: '#f3f5f7',
  tertiaryTextColor: '#161c24',
  tertiaryBorderColor: '#64748b',
  lineColor: '#475569',
  textColor: '#161c24',
  mainBkg: '#ffffff',
  nodeBorder: '#cbd5e1',
  clusterBkg: '#f8fafc',
  clusterBorder: '#d4dce3',
  edgeLabelBackground: '#ffffff',
  fontFamily: "'Space Grotesk', system-ui, sans-serif",
  fontSize: '13px',
};

const BONUS_WA_TODAY_SOURCE = `flowchart LR
  subgraph WEB["Inside dream.vita.day (Private Cookie Session)"]
    direction TB
    UI["Workflow Canvas + Ask Dream<br/>POST /workflows/:id/assistant"]
    TOOLS["4 Private Tools<br/>read_node_catalog (2020-12 Schema)<br/>search_workspace_resources<br/>check_changes (92 ms) · propose_changes"]
    LIVE["/live SSE CRDT Stream<br/>node.put · edge.put · auto-layout"]
    REST["Existing Stateless Endpoints<br/>POST /workflows/validate (42 ms)<br/>PUT /workflows/:id (revision lock)<br/>Import / Export JSON (UI only)"]
    UI --> TOOLS --> LIVE
    TOOLS -. "Same validation engine" .-> REST
  end

  subgraph EXT["External Coding Agents (Claude Code · Cursor · CI)"]
    direction TB
    MCP["POST /api/mcp (OAuth scope: mcp)<br/>0/16 workflow ops · no model param<br/>57.3 KB catalog + 194.8 KB iframe"]
    WALL["Blocked from Workflow Authoring<br/>Cannot pull schema, validate, or push"]
    MCP --> WALL
  end

  WEB -. "Hard wall: private session only" .-x EXT

  style UI fill:#fdf3ec,stroke:#c2591a,color:#161c24
  style TOOLS fill:#fdf3ec,stroke:#c2591a,color:#161c24
  style REST fill:#edf7f2,stroke:#1b6b4a,color:#161c24
  style MCP fill:#fff1f2,stroke:#b91c1c,color:#7f1d1d
  style WALL fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d`;

const BONUS_WA_PROPOSED_SOURCE = `flowchart TB
  subgraph AUTH["Surface A — Authoring (Local-First + Thin Sync)"]
    direction LR
    A1["Coding Agent / IDE / Git<br/>write · edit · jq · git diff"] --> A2["Local workflow.json<br/>Published 2020-12 Schema<br/>Canonical { target, path } bindings"] --> A3["Thin Sync (CLI / SDK / Code-mode MCP)<br/>pull · POST /validate (42 ms) · PUT (revision)"]
  end

  REG["Vita Dream Publish Gate · Versioned Workflow Artifact (vN)<br/>Source Drift & Policy Check · Deployment Binding Contract"]

  subgraph EXEC["Surface B — Compiled Execution MCP (Day 1)"]
    direction LR
    E1["Compiled workflow_&lt;id&gt; Tool<br/>Ask nodes -> strict input schema"] --> E2["Scoped OAuth + maxCredits Cap<br/>Zero edit surface · Headless JSON"] --> E3["External Hosts<br/>Claude · Slack · n8n · Shopify · CI"]
  end

  AUTH -- "PUT revision + Publish vN" --> REG
  REG -- "Compile Ask nodes" --> EXEC

  style A1 fill:#f3f5f7,stroke:#64748b,color:#161c24
  style A2 fill:#fdf3ec,stroke:#c2591a,color:#161c24
  style A3 fill:#edf7f2,stroke:#1b6b4a,color:#161c24
  style REG fill:#ffffff,stroke:#161c24,color:#161c24
  style E1 fill:#edf7f2,stroke:#1b6b4a,color:#161c24
  style E2 fill:#edf7f2,stroke:#1b6b4a,color:#161c24
  style E3 fill:#f3f5f7,stroke:#64748b,color:#161c24`;

export async function renderBonusWorkflowAuthoringDiagrams(): Promise<BonusWorkflowAuthoringDiagrams> {
  const rendered = await renderBatchWithMermaid([
    { id: 'vdfn_bonus_wa_today', source: BONUS_WA_TODAY_SOURCE, themeVariables: BONUS_WA_THEME },
    {
      id: 'vdfn_bonus_wa_proposed',
      source: BONUS_WA_PROPOSED_SOURCE,
      themeVariables: BONUS_WA_THEME,
    },
  ]);

  return {
    todaySplit: {
      source: BONUS_WA_TODAY_SOURCE,
      svg: rendered.vdfn_bonus_wa_today,
    },
    proposedSplit: {
      source: BONUS_WA_PROPOSED_SOURCE,
      svg: rendered.vdfn_bonus_wa_proposed,
    },
  };
}
