import { renderMermaidSVG } from 'beautiful-mermaid';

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

const DAY1_TODAY_SOURCE = `flowchart TD
  A["External Agent<br/>(Claude Code, Cursor, n8n, Chat)"] --> B["POST /api/mcp<br/>Blanket mcp OAuth scope"]
  B --> C["search_operations<br/>57.3 KB catalog + SHA-256 contractHash"]
  C --> D["open_panel<br/>194.8 KB mcp-app.html iframe wall"]
  D --> E["visibility: app tools<br/>upload_image · unkeep · approve"]
  E --> F["Dead-end for headless hosts<br/>No widget runtime available"]`;

const DAY1_PROPOSED_SOURCE = `flowchart TD
  A["External Agent<br/>(Any MCP host: CLI, IDE, CI, Chat)"] --> B["workflow_* typed MCP tool<br/>1.8 KB schema from Ask nodes"]
  B --> C["Scoped OAuth token<br/>workflows:<id>:run"]
  C --> D{"maxCredits pre-flight guard<br/>0.08 ms local / server check"}
  D -- "Over budget" --> E["Blocked before render<br/>0 credits burned"]
  D -- "Within cap" --> F["Server-side async job handle<br/>Signed URLs + optional open_panel"]`;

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

export function renderDay1Diagrams(): Day1Diagrams {
  return {
    today: {
      source: DAY1_TODAY_SOURCE,
      svg: renderMermaidSVG(DAY1_TODAY_SOURCE, {
        bg: '#ffffff',
        fg: '#0f172a',
        accent: '#b91c1c',
        line: '#64748b',
        border: '#cbd5e1',
        surface: '#fef2f2',
        muted: '#475569',
        font: 'IBM Plex Sans',
        padding: 28,
      }),
    },
    proposed: {
      source: DAY1_PROPOSED_SOURCE,
      svg: renderMermaidSVG(DAY1_PROPOSED_SOURCE, {
        bg: '#ffffff',
        fg: '#0f172a',
        accent: '#1e40af',
        line: '#475569',
        border: '#bfdbfe',
        surface: '#eff4ff',
        muted: '#475569',
        font: 'IBM Plex Sans',
        padding: 28,
      }),
    },
  };
}

export function renderDay2Diagrams(): Day2Diagrams {
  return {
    topology: {
      source: DAY2_TOPOLOGY_SOURCE,
      svg: renderMermaidSVG(DAY2_TOPOLOGY_SOURCE, {
        bg: '#ffffff',
        fg: '#0f172a',
        accent: '#1e4ed8',
        line: '#475569',
        border: '#cbd5e1',
        surface: '#f8fafc',
        muted: '#475569',
        font: 'IBM Plex Mono',
        padding: 32,
      }),
    },
    sequence: {
      source: DAY2_SEQUENCE_SOURCE,
      svg: renderMermaidSVG(DAY2_SEQUENCE_SOURCE, {
        bg: '#ffffff',
        fg: '#0f172a',
        accent: '#1e4ed8',
        line: '#475569',
        border: '#cbd5e1',
        surface: '#f3f6fa',
        muted: '#475569',
        font: 'IBM Plex Mono',
        padding: 32,
      }),
    },
  };
}
