import { renderBatchWithMermaid, type PreRenderedDiagram } from '@/lib/diagrams';

export interface BonusWorkflowAuthoringDiagrams {
  todaySplit: PreRenderedDiagram;
  proposedSplit: PreRenderedDiagram;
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
