import { renderBatchWithMermaid, type PreRenderedDiagram } from '@/lib/diagrams';

export interface Day6Diagrams {
  loopComparison: PreRenderedDiagram;
  handoffArchitecture: PreRenderedDiagram;
}

const DAY6_THEME: Record<string, string> = {
  background: '#ffffff',
  primaryColor: '#eff6ff',
  primaryTextColor: '#0f172a',
  primaryBorderColor: '#0b5fff',
  secondaryColor: '#f0fdfa',
  secondaryTextColor: '#0f172a',
  secondaryBorderColor: '#0d9488',
  tertiaryColor: '#fef2f2',
  tertiaryTextColor: '#0f172a',
  tertiaryBorderColor: '#dc2626',
  lineColor: '#475569',
  textColor: '#0f172a',
  mainBkg: '#ffffff',
  nodeBorder: '#cbd5e1',
  clusterBkg: '#f8fafc',
  clusterBorder: '#cbd5e1',
  edgeLabelBackground: '#ffffff',
  fontFamily: "'Inter', system-ui, sans-serif",
  fontSize: '13px',
};

const LOOP_COMPARISON_SOURCE = `flowchart LR
  subgraph TODAY["Today: Incentivized Broadcast (Leaky)"]
    T1["Editor creates video<br/>in Dream"]
    T2["Downloads MP4<br/>sends in Zalo / Slack"]
    T3["Or posts TikTok<br/>for 50k credit bounty"]
    T4["Viewer has no recipe<br/>hits blank 60k Brand Doc"]
    T5["Burns welcome credits<br/>Churns solo"]
    T1 --> T2 --> T4 --> T5
    T1 --> T3 --> T4
  end

  subgraph LOOP["Proposed: Product-Pull Loop (Closed)"]
    P1["Editor shares live<br/>Review / Referral Link"]
    P2["Outsider tries live action<br/>(comment, edit, remix)"]
    P3["Lazy-Auth Intent Relay<br/>persists state -> 0-drop login"]
    P4["60s Brand Auto-Import<br/>URL / PDF -> Kit + 1st Video"]
    P5["Workspace Handoff +<br/>Calibrated 2-Sided Credits"]
    P1 --> P2 --> P3 --> P4 --> P5
    P5 -- "Sharer keeps sharing;<br/>new team ships next cut" --> P1
  end

  style T2 fill:#fef2f2,stroke:#dc2626,color:#0f172a
  style T3 fill:#fef2f2,stroke:#dc2626,color:#0f172a
  style T4 fill:#fef2f2,stroke:#dc2626,color:#0f172a
  style T5 fill:#fef2f2,stroke:#dc2626,color:#0f172a
  style P1 fill:#eff6ff,stroke:#0b5fff,color:#0f172a
  style P2 fill:#eff6ff,stroke:#0b5fff,color:#0f172a
  style P3 fill:#f0fdfa,stroke:#0d9488,color:#0f172a
  style P4 fill:#f0fdfa,stroke:#0d9488,color:#0f172a
  style P5 fill:#eff6ff,stroke:#0b5fff,color:#0f172a`;

const HANDOFF_ARCH_SOURCE = `flowchart TD
  AG["Agency / Power User Org<br/>Builds Brand Kit + Playbooks + Campaign"]
  RR["Public Review Room (/share/:token)<br/>Zero-login timecoded comments + Guest Approve"]
  CL["External Stakeholder<br/>Client CMO · Legal · Partner Brand"]
  IMP["60s Brand Auto-Import<br/>Website URL · Brand PDF · Figma -> Guidelines + Assets"]
  WS["Pre-Warmed Client Brand Workspace<br/>100k Welcome Grant + Locked Recipe + Audit Log"]
  CR["Activated-Team Credit Mint<br/>+150k to Sender & Receiver ONLY after 1st Approved Asset"]

  AG -- "Editor creates Review Link<br/>(no Admin gate)" --> RR
  RR -- "Approve / Comment<br/>inside Dream UI" --> CL
  CL -- "Path A: Remix this workflow" --> IMP
  CL -- "Path B: Claim Agency Brand Handoff" --> WS
  IMP -- "First on-brand video<br/>in < 2 minutes" --> WS
  WS -- "2+ seats active &<br/>1st approval logged" --> CR
  CR -. "Compounds next client<br/>or partner share" .-> AG

  style AG fill:#eff6ff,stroke:#0b5fff,color:#0f172a
  style RR fill:#eff6ff,stroke:#0b5fff,color:#0f172a
  style CL fill:#ffffff,stroke:#475569,color:#0f172a
  style IMP fill:#f0fdfa,stroke:#0d9488,color:#0f172a
  style WS fill:#f0fdfa,stroke:#0d9488,color:#0f172a
  style CR fill:#eff6ff,stroke:#0b5fff,color:#0f172a`;

export async function renderDay6Diagrams(): Promise<Day6Diagrams> {
  const rendered = await renderBatchWithMermaid([
    { id: 'vdfn_day6_loop', source: LOOP_COMPARISON_SOURCE, themeVariables: DAY6_THEME },
    { id: 'vdfn_day6_handoff', source: HANDOFF_ARCH_SOURCE, themeVariables: DAY6_THEME },
  ]);

  return {
    loopComparison: {
      source: LOOP_COMPARISON_SOURCE,
      svg: rendered.vdfn_day6_loop,
    },
    handoffArchitecture: {
      source: HANDOFF_ARCH_SOURCE,
      svg: rendered.vdfn_day6_handoff,
    },
  };
}
