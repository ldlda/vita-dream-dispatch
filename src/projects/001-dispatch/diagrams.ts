import { renderBatchWithMermaid, type PreRenderedDiagram } from '@/lib/diagrams';

export interface Day1Diagrams {
  today: PreRenderedDiagram;
  proposed: PreRenderedDiagram;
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
