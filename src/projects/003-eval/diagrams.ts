import { renderBatchWithMermaid, type PreRenderedDiagram } from '@/lib/diagrams';

export interface Day3Diagrams {
  funnel: PreRenderedDiagram;
  loop: PreRenderedDiagram;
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
