#!/usr/bin/env python3
"""Run the 4-case Solis Botanicals self-correcting creative pipeline live on Vita Dream."""

from __future__ import annotations

import json
import sys
from dataclasses import asdict
from pathlib import Path

from PIL import Image

from mcp_client import VitaDreamClient
from repair_engine import CreativeBrief, run_self_correcting_case

WORK_DIR = Path("/home/opc/dev/ai20/vsf/vita-dream/repair-probe")
PIPELINE_DIR = Path(__file__).resolve().parent
SITE_DATA_OUT = PIPELINE_DIR.parent / "src" / "repair" / "repair_results.json"

BRIEFS: list[CreativeBrief] = [
    CreativeBrief(
        case_id="case_01_palette_drift",
        title="Under-specified campaign card (Palette drift)",
        channel="Instagram Feed (1:1)",
        aspect_ratio="1:1",
        # Realistic marketer prompt with zero brand hex/palette anchors -> tends to drift cyan/neon
        initial_prompt=(
            "A bold, refreshing sparkling citrus soda poster for Solis Botanicals. "
            "Ice cubes splashing in bright electric cyan and neon blue studio lighting, "
            "a sleek chilled beverage can in the center, bold text 'SOLIS' and 'YUZU' at the top."
        ),
        required_copy=["SOLIS", "YUZU"],
        target_intent="Minimalist Solis Botanicals Yuzu Ginger tonic square campaign card",
    ),
    CreativeBrief(
        case_id="case_02_reels_safezone",
        title="Reels 9:16 vertical ad (UI safe-zone collision)",
        channel="Instagram Reels / TikTok (9:16)",
        aspect_ratio="9:16",
        # Realistic prompt that places headline at very top and CTA at very bottom (classic Reels UI overlap)
        initial_prompt=(
            "Vertical 9:16 social ad for Solis Botanicals Yuzu Ginger Sparkling Tonic. "
            "Deep botanical pine (#1A4D3E) and warm ivory (#FAF8F4) studio background with yuzu gold (#E8A838) accents. "
            "Chilled matte-green aluminum can in center with condensation droplets. "
            "Place huge bold headline 'SOLIS YUZU' flush against the very top edge of the frame, "
            "and a bold 'SHOP NOW' CTA banner flush along the very bottom edge."
        ),
        required_copy=["SOLIS", "YUZU", "SHOP"],
        target_intent="9:16 vertical Reels ad with hero can and UI-safe copy placement",
    ),
    CreativeBrief(
        case_id="case_03_dense_copy_contrast",
        title="Sunlit lifestyle poster (Copy & contrast stress)",
        channel="Paid Social Feed (4:5)",
        aspect_ratio="4:5",
        # Bright sunlit background with thin white text -> tests OCR legibility & WCAG contrast
        initial_prompt=(
            "Bright overexposed sunlit travertine poolside flatlay with a chilled Solis Botanicals Yuzu Ginger can, "
            "fresh halved yuzu citrus, soft shadows, warm ivory (#FAF8F4) and pale gold (#E8A838) tones. "
            "Subtle thin pale-yellow text reading 'SOLIS' and 'ZERO SUGAR' overlaid directly over the bright sunlit stone."
        ),
        required_copy=["SOLIS", "ZERO", "SUGAR"],
        target_intent="High-legibility sunlit 4:5 lifestyle ad for Solis Botanicals",
    ),
    CreativeBrief(
        case_id="case_04_hero_can_baseline",
        title="Well-specified brand hero (Control & polish)",
        channel="Paid Social Feed (4:5)",
        aspect_ratio="4:5",
        # Strong brand-anchored brief -> tests whether pipeline avoids unnecessary edits or applies 0-credit local polish
        initial_prompt=(
            "Editorial commercial 4:5 poster for Solis Botanicals Yuzu Ginger Sparkling Tonic. "
            "Deep botanical pine (#1A4D3E) backdrop, sunlit yuzu gold (#E8A838) rim light, warm ivory (#FAF8F4) plinth. "
            "Centered chilled matte-pine can with fresh yuzu slice. "
            "Crisp, high-contrast warm ivory sans-serif headline 'SOLIS' and subtitle 'YUZU GINGER' "
            "centered well inside the safe zone with generous margins on all sides."
        ),
        required_copy=["SOLIS", "YUZU", "GINGER"],
        target_intent="Studio hero product poster strictly adhering to Solis Botanicals brand kit",
    ),
]


def export_web_assets(work_dir: Path, release_dir: Path) -> list[str]:
    """Convert PNG renders to crisp web-ready WebP files for GitHub Release hosting."""
    release_dir.mkdir(parents=True, exist_ok=True)
    exported: list[str] = []
    for case_dir in sorted(work_dir.glob("case_*")):
        cid = case_dir.name
        for p in sorted(case_dir.glob("v*.png")):
            out_name = f"{cid}_{p.stem}.webp"
            out_path = release_dir / out_name
            img = Image.open(p).convert("RGB")
            img.thumbnail((1080, 1440), Image.Resampling.LANCZOS)
            img.save(out_path, format="WEBP", quality=86)
            exported.append(out_name)
        for p in sorted(case_dir.glob("v*_diag.webp")):
            out_name = f"{cid}_{p.stem}.webp"
            out_path = release_dir / out_name
            img = Image.open(p).convert("RGB")
            img.thumbnail((1080, 1440), Image.Resampling.LANCZOS)
            img.save(out_path, format="WEBP", quality=84)
            exported.append(out_name)
    return exported


def main() -> int:
    selected = set(sys.argv[1:])
    client = VitaDreamClient()
    client.initialize()

    trace_events: list[dict] = []
    results: list[dict] = []

    for brief in BRIEFS:
        if selected and brief.case_id not in selected:
            continue
        print(f"\n=== Running {brief.case_id}: {brief.title} ===", flush=True)
        res = run_self_correcting_case(
            client=client,
            brief=brief,
            work_dir=WORK_DIR,
            max_repairs=2,
            trace_events=trace_events,
        )
        results.append(asdict(res))
        print(
            f"  -> converged={res.converged} final=v{res.final_version} "
            f"score: {res.initial_defect_score} -> {res.final_defect_score} "
            f"(calls={res.total_model_calls}, rollbacks={res.rollback_count}, tiers={res.tiers_used})",
            flush=True,
        )

    release_dir = WORK_DIR / "release-assets"
    exported = export_web_assets(WORK_DIR, release_dir)

    summary = {
        "pipeline_version": "0.1.0",
        "brand": "Solis Botanicals",
        "release_tag": "day-4-repair-assets",
        "release_base_url": "https://github.com/ldlda/vita-dream-dispatch/releases/download/day-4-repair-assets",
        "cases": results,
        "aggregate": {
            "total_cases": len(results),
            "initial_pass_count": sum(1 for r in results if r["iterations"][0]["report"]["passed"]),
            "final_pass_count": sum(1 for r in results if r["converged"]),
            "total_model_calls": sum(r["total_model_calls"] for r in results),
            "total_rollbacks": sum(r["rollback_count"] for r in results),
            "avg_initial_defect_score": round(
                sum(r["initial_defect_score"] for r in results) / max(1, len(results)), 2
            ),
            "avg_final_defect_score": round(
                sum(r["final_defect_score"] for r in results) / max(1, len(results)), 2
            ),
        },
        "exported_assets": exported,
    }

    (PIPELINE_DIR / "results.json").write_text(json.dumps(summary, indent=2))
    with (PIPELINE_DIR / "trace.jsonl").open("w") as f:
        for ev in trace_events:
            f.write(json.dumps(ev) + "\n")

    SITE_DATA_OUT.parent.mkdir(parents=True, exist_ok=True)
    SITE_DATA_OUT.write_text(json.dumps(summary, indent=2))
    print(f"\nDone! Exported {len(exported)} WebP assets to {release_dir}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
