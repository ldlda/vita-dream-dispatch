import { renderBatchWithMermaid, type PreRenderedDiagram } from '@/lib/diagrams';

export interface Day5Diagrams {
  flywheel: PreRenderedDiagram;
  governance: PreRenderedDiagram;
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
