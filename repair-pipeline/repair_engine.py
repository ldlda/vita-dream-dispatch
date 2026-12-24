"""3-tier self-correcting creative repair engine with monotonic regression guard.

Repair Tiers:
  Tier 1 — local             : Deterministic PIL/NumPy color grade, exposure recovery,
                               or unsharp mask (0 credits, <150 ms).
  Tier 2 — surgical_edit     : Artifact-anchored edit via Vita Dream `generate_image`
                               passing `refs: [artifact:<id>]` + delta-only prompt.
  Tier 3 — constrained_regen : Fresh regeneration dropping the broken artifact ref,
                               injecting failure-derived positive & negative constraints.
"""

from __future__ import annotations

import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageFilter

from detector import BrandKit, InspectionReport, SOLIS_BRAND_KIT, hex_to_rgb, inspect_creative
from mcp_client import VitaDreamClient


@dataclass
class CreativeBrief:
    case_id: str
    title: str
    channel: str
    aspect_ratio: str
    initial_prompt: str
    required_copy: list[str]
    target_intent: str


@dataclass
class IterationRecord:
    version: int
    action: str  # "initial_gen" | "local" | "surgical_edit" | "constrained_regen"
    status: str  # "accepted" | "rolled_back" | "passed" | "budget_exhausted"
    artifact_ref: str
    image_file: str
    diagnostic_file: str
    elapsed_s: float
    credits_est: int
    prompt_used: str
    report: dict[str, Any]
    triage_reason: str = ""


@dataclass
class CaseRunResult:
    brief: dict[str, Any]
    converged: bool
    final_version: int
    total_iterations: int
    total_model_calls: int
    total_credits_est: int
    total_elapsed_s: float
    rollback_count: int
    tiers_used: list[str]
    initial_defect_score: float
    final_defect_score: float
    defect_score_delta: float
    iterations: list[dict[str, Any]] = field(default_factory=list)


# ---------------------------------------------------------------------------
# Tier 1: Deterministic Local Pixel Repair (0 credits)
# ---------------------------------------------------------------------------

def apply_local_repair(
    src_path: Path,
    dst_path: Path,
    defects: list[dict[str, Any]],
    brand: BrandKit = SOLIS_BRAND_KIT,
) -> list[str]:
    """Apply deterministic local fixes for mild palette, exposure, or sharpness defects."""
    img = Image.open(src_path).convert("RGB")
    arr = np.asarray(img, dtype=np.float64)
    ops_applied: list[str] = []

    codes = {d["code"] for d in defects}

    if "EXPOSURE_CLIPPING" in codes:
        # Soft shoulder/toe compression into [10, 245]
        arr = 10.0 + (arr / 255.0) * 235.0
        ops_applied.append("tone_curve_compress")

    if "PALETTE_DRIFT_MILD" in codes:
        # Luminance-preserving chroma pull: shift RGB 28% toward nearest brand anchor,
        # then restore original Rec.709 luminance so WCAG text contrast never regresses.
        anchors = np.array([hex_to_rgb(hx) for hx in brand.palette.values()], dtype=np.float64)
        flat = arr.reshape(-1, 3)
        orig_luma = 0.2126 * flat[:, 0] + 0.7152 * flat[:, 1] + 0.0722 * flat[:, 2]
        dists = np.linalg.norm(flat[:, None, :] - anchors[None, :, :], axis=-1)
        nearest = anchors[np.argmin(dists, axis=1)]
        blended = flat * 0.72 + nearest * 0.28
        new_luma = 0.2126 * blended[:, 0] + 0.7152 * blended[:, 1] + 0.0722 * blended[:, 2]
        blended = blended + (orig_luma - new_luma)[:, None]
        arr = blended.reshape(arr.shape)
        ops_applied.append("luma_preserving_brand_lut")

    repaired = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB")

    if "LOW_SHARPNESS" in codes:
        repaired = repaired.filter(ImageFilter.UnsharpMask(radius=1.6, percent=140, threshold=2))
        ops_applied.append("unsharp_mask")

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    repaired.save(dst_path, format="PNG")
    return ops_applied


# ---------------------------------------------------------------------------
# Triage Router
# ---------------------------------------------------------------------------

def choose_repair_tier(
    report: InspectionReport,
    escalated_from: set[str],
    has_artifact_ref: bool,
) -> tuple[str, str]:
    """Select the lowest-cost repair tier capable of fixing the active defects."""
    defects = report.defects
    tiers = {d["repair_tier"] for d in defects}
    codes = [d["code"] for d in defects]

    # Severe structural/palette failure -> Tier 3 directly
    if "constrained_regen" in tiers:
        return (
            "constrained_regen",
            f"Blocking structural/palette defect ({', '.join(codes)}) exceeds surgical edit scope; escalating to constrained regeneration.",
        )

    # Purely local defects (mild palette / exposure / sharpness) -> Tier 1
    if tiers == {"local"} and "local" not in escalated_from:
        return (
            "local",
            f"Only deterministic pixel defects ({', '.join(codes)}) detected; routing to 0-credit local repair.",
        )

    # Localized copy / safe-zone / contrast defect -> Tier 2 surgical edit if not already escalated
    if has_artifact_ref and "surgical_edit" not in escalated_from:
        return (
            "surgical_edit",
            f"Localized defect ({', '.join(codes)}) on otherwise usable composition; routing to artifact-anchored surgical edit.",
        )

    return (
        "constrained_regen",
        f"Previous repair tier failed to converge on ({', '.join(codes)}); escalating to constrained fresh regeneration.",
    )


def build_surgical_edit_prompt(report: InspectionReport, brief: CreativeBrief) -> str:
    instructions = [d["patch_instruction"] for d in report.defects]
    joined = " ".join(instructions)
    return (
        f"Surgical edit of the referenced {SOLIS_BRAND_KIT.brand_name} {brief.aspect_ratio} ad creative. "
        f"Keep the product, lighting, and overall visual style intact. Fix ONLY these detected defects: {joined} "
        f"Required visible text (exact spelling): {' | '.join(brief.required_copy)}."
    )


def build_constrained_regen_prompt(
    report: InspectionReport,
    brief: CreativeBrief,
    brand: BrandKit = SOLIS_BRAND_KIT,
) -> str:
    sz = brand.safe_zones.get(brief.aspect_ratio, brand.safe_zones["4:5"])
    constraints = [d["patch_instruction"] for d in report.defects]
    return (
        f"Commercial {brief.aspect_ratio} static ad creative for {brand.brand_name} — Yuzu Ginger Sparkling Tonic. "
        f"Intent: {brief.target_intent}. "
        f"MANDATORY BRAND PALETTE: deep botanical pine ({brand.palette['primary']}), sunlit yuzu gold ({brand.palette['accent']}), "
        f"warm ivory ({brand.palette['surface']}), deep slate ({brand.palette['ink']}). "
        f"MANDATORY COPY (render exact spelling, crisp bold sans-serif, high contrast >= 4.5:1): {' | '.join(brief.required_copy)}. "
        f"SAFE ZONE: keep all typography strictly inside the central safe area (top margin >={int(sz['top']*100)}%, "
        f"bottom margin >={int(sz['bottom']*100)}%, left/right margins >={int(max(sz['left'], sz['right'])*100)}%). "
        f"DEFECT GUARDS FROM PRIOR ATTEMPT: {' '.join(constraints)}"
    )


# ---------------------------------------------------------------------------
# Closed-Loop Pipeline Runner
# ---------------------------------------------------------------------------

def run_self_correcting_case(
    client: VitaDreamClient,
    brief: CreativeBrief,
    work_dir: Path,
    max_repairs: int = 2,
    trace_events: list[dict[str, Any]] | None = None,
) -> CaseRunResult:
    case_dir = work_dir / brief.case_id
    case_dir.mkdir(parents=True, exist_ok=True)

    def emit(event: str, **payload: Any) -> None:
        if trace_events is not None:
            trace_events.append(
                {
                    "ts": round(time.time(), 3),
                    "case_id": brief.case_id,
                    "event": event,
                    **payload,
                }
            )

    iterations: list[IterationRecord] = []
    tiers_used: list[str] = []
    escalated_from: set[str] = set()
    rollback_count = 0
    total_model_calls = 0
    total_credits = 0
    t_start = time.monotonic()

    # ---- Step 0: Initial Generation ----
    v0_img = case_dir / "v0.png"
    v0_diag = case_dir / "v0_diag.webp"
    emit("generate_start", version=0, action="initial_gen")
    gen0 = client.generate_image_and_download(
        prompt=brief.initial_prompt,
        out_path=v0_img,
        aspect_ratio=brief.aspect_ratio,
    )
    total_model_calls += 1
    total_credits += 1  # ~1 image render credit unit

    rep0 = inspect_creative(
        v0_img,
        required_copy=brief.required_copy,
        aspect_ratio=brief.aspect_ratio,
        annotate_path=v0_diag,
    )
    emit(
        "inspect_complete",
        version=0,
        passed=rep0.passed,
        blocking=rep0.blocking_count,
        warn=rep0.warn_count,
        score=rep0.composite_defect_score,
        defects=[d["code"] for d in rep0.defects],
    )

    active_version = 0
    active_img = v0_img
    active_ref = gen0["artifact_ref"]
    active_report = rep0

    iterations.append(
        IterationRecord(
            version=0,
            action="initial_gen",
            status="passed" if rep0.passed else "accepted",
            artifact_ref=active_ref,
            image_file=v0_img.name,
            diagnostic_file=v0_diag.name,
            elapsed_s=gen0["elapsed_s"],
            credits_est=1,
            prompt_used=brief.initial_prompt,
            report=asdict(rep0),
            triage_reason="Initial generation from marketer brief.",
        )
    )

    # ---- Closed-Loop Repair Iterations ----
    for step in range(1, max_repairs + 1):
        if active_report.passed:
            break

        tier, reason = choose_repair_tier(
            active_report,
            escalated_from=escalated_from,
            has_artifact_ref=bool(active_ref),
        )
        tiers_used.append(tier)
        emit("triage_decision", version=step, tier=tier, reason=reason)

        cand_img = case_dir / f"v{step}.png"
        cand_diag = case_dir / f"v{step}_diag.webp"
        cand_ref = active_ref
        prompt_used = ""
        credits_step = 0

        t_step = time.monotonic()
        if tier == "local":
            ops = apply_local_repair(active_img, cand_img, active_report.defects)
            prompt_used = f"local_ops: {', '.join(ops)}"
            elapsed_step = round(time.monotonic() - t_step, 3)
        elif tier == "surgical_edit":
            prompt_used = build_surgical_edit_prompt(active_report, brief)
            refs = [
                {
                    "ref": active_ref,
                    "caption": "Current creative with detected defect(s) to repair",
                    "role": "base image to preserve except for targeted defect fix",
                }
            ]
            gen = client.generate_image_and_download(
                prompt=prompt_used,
                out_path=cand_img,
                aspect_ratio=brief.aspect_ratio,
                refs=refs,
            )
            cand_ref = gen["artifact_ref"]
            elapsed_step = gen["elapsed_s"]
            total_model_calls += 1
            credits_step = 1
            total_credits += 1
        else:
            prompt_used = build_constrained_regen_prompt(active_report, brief)
            gen = client.generate_image_and_download(
                prompt=prompt_used,
                out_path=cand_img,
                aspect_ratio=brief.aspect_ratio,
            )
            cand_ref = gen["artifact_ref"]
            elapsed_step = gen["elapsed_s"]
            total_model_calls += 1
            credits_step = 1
            total_credits += 1

        cand_report = inspect_creative(
            cand_img,
            required_copy=brief.required_copy,
            aspect_ratio=brief.aspect_ratio,
            annotate_path=cand_diag,
        )

        # ---- Monotonic Regression Guard ----
        regressed = (
            cand_report.blocking_count > active_report.blocking_count
            or (
                cand_report.blocking_count == active_report.blocking_count
                and cand_report.composite_defect_score > active_report.composite_defect_score + 2.0
            )
        )

        if regressed:
            rollback_count += 1
            escalated_from.add(tier)
            status = "rolled_back"
            emit(
                "regression_rollback",
                version=step,
                tier=tier,
                prev_score=active_report.composite_defect_score,
                cand_score=cand_report.composite_defect_score,
            )
        else:
            status = "passed" if cand_report.passed else "accepted"
            if not cand_report.passed:
                # If same tier didn't clear all defects, allow escalation on next pass
                escalated_from.add(tier)
            active_version = step
            active_img = cand_img
            active_ref = cand_ref
            active_report = cand_report
            emit(
                "repair_accepted",
                version=step,
                tier=tier,
                passed=cand_report.passed,
                score=cand_report.composite_defect_score,
            )

        iterations.append(
            IterationRecord(
                version=step,
                action=tier,
                status=status,
                artifact_ref=cand_ref,
                image_file=cand_img.name,
                diagnostic_file=cand_diag.name,
                elapsed_s=elapsed_step,
                credits_est=credits_step,
                prompt_used=prompt_used,
                report=asdict(cand_report),
                triage_reason=reason,
            )
        )

    total_elapsed = round(time.monotonic() - t_start, 2)
    init_score = rep0.composite_defect_score
    final_score = active_report.composite_defect_score

    return CaseRunResult(
        brief=asdict(brief),
        converged=active_report.passed,
        final_version=active_version,
        total_iterations=len(iterations),
        total_model_calls=total_model_calls,
        total_credits_est=total_credits,
        total_elapsed_s=total_elapsed,
        rollback_count=rollback_count,
        tiers_used=tiers_used,
        initial_defect_score=init_score,
        final_defect_score=final_score,
        defect_score_delta=round(final_score - init_score, 2),
        iterations=[asdict(it) for it in iterations],
    )
