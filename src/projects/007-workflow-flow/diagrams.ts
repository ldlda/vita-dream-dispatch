import { renderBatchWithMermaid, type PreRenderedDiagram } from '@/lib/diagrams';

export interface Day7Diagrams {
  flowRedesign: PreRenderedDiagram;
}

const THEME_VARS: Record<string, string> = {
  background: '#ffffff',
  primaryColor: '#f2f2ee',
  primaryTextColor: '#18181b',
  primaryBorderColor: '#18181b',
  lineColor: '#52525b',
  secondaryColor: '#fff4ed',
  tertiaryColor: '#ecfdf5',
  textColor: '#18181b',
  mainBkg: '#ffffff',
  nodeBorder: '#a1a196',
  clusterBkg: '#fafaf7',
  clusterBorder: '#d4d4cc',
  edgeLabelBackground: '#ffffff',
  fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
  fontSize: '13px',
};

const FLOW_COMPARISON_MERMAID = `flowchart LR
  subgraph TODAY["Today on Dream — 5 friction walls"]
    direction TB
    T1["1. Dream Chat<br/>(working prompt)"] --> T2["2. Cold switch to<br/>blank Workflow"]
    T2 --> T3["3. Ask Dream blocks<br/>Repeat (repeat_not_allowed)"]
    T3 --> T4["4. Write stays Document;<br/>Edit as JSON wall"]
    T4 --> T5["5. @step:write-1.items<br/>passes validate -> fails at run"]
  end

  subgraph FIXED["Redesigned Flow — 3 steps, 0 JSON"]
    direction TB
    F1["1. Dream Chat<br/>(1-click Promote to Batch)"] --> F2["2. Auto-drafted Graph<br/>Write (List) -> Repeat -> Image -> Approve"]
    F2 --> F3["3. Typed @step picker +<br/>Preflight credit & schema gate"]
  end

  TODAY -.->|"Redesign"| FIXED

  style TODAY fill:#fff7f3,stroke:#d9480f,stroke-width:1.5px,color:#7c2d12
  style FIXED fill:#f0fdfa,stroke:#0f766e,stroke-width:1.5px,color:#115e59
  style T3 fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
  style T5 fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
  style F2 fill:#ccfbf1,stroke:#0f766e,color:#134e4a
  style F3 fill:#ccfbf1,stroke:#0f766e,color:#134e4a`;

export async function renderDay7Diagrams(): Promise<Day7Diagrams> {
  const rendered = await renderBatchWithMermaid([
    {
      id: 'vdfn_day7_flow',
      source: FLOW_COMPARISON_MERMAID,
      themeVariables: THEME_VARS,
    },
  ]);

  return {
    flowRedesign: {
      source: FLOW_COMPARISON_MERMAID,
      svg: rendered.vdfn_day7_flow,
    },
  };
}
