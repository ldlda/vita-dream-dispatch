import { renderBatchWithMermaid, type PreRenderedDiagram } from '@/lib/diagrams';

export interface Day4Diagrams {
  loop: PreRenderedDiagram;
  triage: PreRenderedDiagram;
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
