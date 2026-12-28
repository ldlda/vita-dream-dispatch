import { renderBatchWithMermaid, type PreRenderedDiagram } from '@/lib/diagrams';

export interface BonusWorkflowBugsDiagrams {
  rootCauseMap: PreRenderedDiagram;
}

const BUG_DOSSIER_THEME: Record<string, string> = {
  background: '#ffffff',
  primaryColor: '#fef2f2',
  primaryTextColor: '#0f172a',
  primaryBorderColor: '#be123c',
  secondaryColor: '#eff6ff',
  secondaryTextColor: '#0f172a',
  secondaryBorderColor: '#1d4ed8',
  tertiaryColor: '#f8fafc',
  tertiaryTextColor: '#0f172a',
  tertiaryBorderColor: '#64748b',
  lineColor: '#475569',
  textColor: '#0f172a',
  mainBkg: '#ffffff',
  nodeBorder: '#cbd5e1',
  clusterBkg: '#f8fafc',
  clusterBorder: '#cbd5e1',
  edgeLabelBackground: '#ffffff',
  fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
  fontSize: '13px',
};

const ROOT_CAUSE_SOURCE = `flowchart TB
  subgraph PARSER["BUG-01: @step: Reference Extractor Stops at '.' (28–96 ms)"]
    direction LR
    IN["Input ref:<br/>@step:write-1.nonexistent<br/>@step:write-1.title (string)"] --> TOK["Tokenizer stops at '.'<br/>Extracts @step:write-1"]
    TOK --> LOOKUP{"Step exists?"}
    LOOKUP -- "No" --> ERR["Unresolved reference:<br/>@step:ghost-step"]
    LOOKUP -- "Yes" --> BYPASS["Silent Pass: issues: []<br/>Skips field &amp; list check"]
    SLASH["Slash: @step:write-1/steps"] --> REJ["84 ms Hard Reject:<br/>Invalid result path"]
  end

  subgraph SPLIT["BUG-02 &amp; BUG-05/06: Three Drifting Registries"]
    direction LR
    UI["UI Canvas + Dialog<br/>11 nodes · Has Repeat (L)<br/>Missing Approve"]
    CAT["read_node_catalog<br/>12 nodes · 0 edge schemas<br/>Self-failing defaults ([])"]
    CHAT["Ask Dream check_changes<br/>11/12 · Has Approve<br/>Bans Repeat"]
    VAL["POST /workflows/validate<br/>Accepts Repeat (33 ms)<br/>Accepts bool outputSchema"]
    UI -. "missing approval" .- CAT
    CAT -. "drifts from" .- CHAT
    CHAT -. "contradicts" .- VAL
  end

  PARSER ~~~ SPLIT

  style IN fill:#f8fafc,stroke:#64748b,color:#0f172a
  style TOK fill:#fff7ed,stroke:#c2410c,color:#0f172a
  style BYPASS fill:#ffe4e6,stroke:#be123c,color:#881337
  style REJ fill:#eff6ff,stroke:#1d4ed8,color:#1e3a8a
  style ERR fill:#f1f5f9,stroke:#475569,color:#0f172a
  style UI fill:#fff7ed,stroke:#c2410c,color:#0f172a
  style CAT fill:#eff6ff,stroke:#1d4ed8,color:#0f172a
  style CHAT fill:#ffe4e6,stroke:#be123c,color:#881337
  style VAL fill:#ecfdf5,stroke:#0f766e,color:#064e3b`;

export async function renderBonusWorkflowBugsDiagrams(): Promise<BonusWorkflowBugsDiagrams> {
  const rendered = await renderBatchWithMermaid([
    {
      id: 'vdfn_bonus_wb_root_cause',
      source: ROOT_CAUSE_SOURCE,
      themeVariables: BUG_DOSSIER_THEME,
    },
  ]);

  return {
    rootCauseMap: {
      source: ROOT_CAUSE_SOURCE,
      svg: rendered.vdfn_bonus_wb_root_cause,
    },
  };
}
