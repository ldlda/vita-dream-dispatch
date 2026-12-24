"""Independent deterministic defect detector for branded static ad creatives.

Checks five orthogonal quality gates using PIL, NumPy, and Tesseract OCR:
  D1 PALETTE_DRIFT        — Perceptual CIELAB ΔE against brand palette
  D2 COPY_INTEGRITY       — Multi-pass OCR + Levenshtein check vs. required copy
  D3 SAFE_ZONE_COLLISION  — OCR text bounding boxes vs. platform UI safe zones
  D4 TEXT_CONTRAST        — WCAG 2.1 luminance contrast around detected text
  D5 EXPOSURE_SHARPNESS   — Clipped highlights/shadows + Laplacian sharpness
"""

from __future__ import annotations

import csv
import io
import math
import subprocess
import tempfile
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps


@dataclass
class BrandKit:
    brand_name: str
    palette: dict[str, str]
    safe_zones: dict[str, dict[str, float]]
    max_palette_delta_e: float = 24.0
    severe_palette_delta_e: float = 30.0
    min_copy_similarity: float = 0.80
    min_text_contrast: float = 3.5
    max_clip_ratio: float = 0.14
    min_sharpness: float = 45.0


SOLIS_BRAND_KIT = BrandKit(
    brand_name="Solis Botanicals",
    palette={
        "primary": "#1A4D3E",
        "accent": "#E8A838",
        "surface": "#FAF8F4",
        "ink": "#14191F",
    },
    safe_zones={
        "9:16": {"top": 0.12, "bottom": 0.20, "left": 0.06, "right": 0.14},
        "4:5": {"top": 0.06, "bottom": 0.08, "left": 0.06, "right": 0.06},
        "1:1": {"top": 0.06, "bottom": 0.06, "left": 0.06, "right": 0.06},
    },
)


@dataclass
class Defect:
    code: str
    gate: str
    severity: str  # "blocking" | "warn"
    measured: float
    threshold: float
    unit: str
    repair_tier: str  # "local" | "surgical_edit" | "constrained_regen"
    summary: str
    patch_instruction: str
    bbox: list[int] | None = None


@dataclass
class OcrWord:
    text: str
    conf: float
    x: int
    y: int
    w: int
    h: int
    in_safe_zone: bool
    contrast_ratio: float


@dataclass
class InspectionReport:
    image_path: str
    width: int
    height: int
    aspect_ratio: str
    passed: bool
    blocking_count: int
    warn_count: int
    composite_defect_score: float
    metrics: dict[str, Any]
    dominant_colors: list[dict[str, Any]]
    ocr_words: list[dict[str, Any]]
    defects: list[dict[str, Any]] = field(default_factory=list)


# ---------------------------------------------------------------------------
# Color math (sRGB -> CIE Lab -> ΔE76)
# ---------------------------------------------------------------------------

def hex_to_rgb(hx: str) -> tuple[int, int, int]:
    hx = hx.lstrip("#")
    return (int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16))


def rgb_to_hex(rgb: tuple[int, int, int]) -> str:
    return "#{:02X}{:02X}{:02X}".format(*rgb)


def rgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    """Convert RGB array (..., 3) in [0, 255] to CIE L*a*b* (D65)."""
    srgb = np.asarray(rgb, dtype=np.float64) / 255.0
    mask = srgb > 0.04045
    lin = np.where(mask, np.power((srgb + 0.055) / 1.055, 2.4), srgb / 12.92)

    r, g, b = lin[..., 0], lin[..., 1], lin[..., 2]
    x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047
    y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.00000
    z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883

    eps = 0.008856
    kappa = 903.3

    def f(t: np.ndarray) -> np.ndarray:
        return np.where(t > eps, np.cbrt(np.maximum(t, 0.0)), (kappa * t + 16.0) / 116.0)

    fx, fy, fz = f(x), f(y), f(z)
    L = 116.0 * fy - 16.0
    a = 500.0 * (fx - fy)
    bb = 200.0 * (fy - fz)
    return np.stack([L, a, bb], axis=-1)


def delta_e(lab1: np.ndarray, lab2: np.ndarray) -> float:
    return float(np.linalg.norm(lab1 - lab2))


def relative_luminance(rgb: np.ndarray) -> np.ndarray:
    srgb = np.asarray(rgb, dtype=np.float64) / 255.0
    lin = np.where(srgb <= 0.03928, srgb / 12.92, np.power((srgb + 0.055) / 1.055, 2.4))
    return 0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2]


def extract_dominant_colors(img: Image.Image, k: int = 6) -> list[dict[str, Any]]:
    small = img.convert("RGB").resize((160, 160), Image.Resampling.BILINEAR)
    quant = small.quantize(colors=k, method=Image.Quantize.MEDIANCUT)
    palette = quant.getpalette() or []
    counts = sorted(quant.getcolors() or [], reverse=True)
    total = sum(c for c, _ in counts) or 1
    out: list[dict[str, Any]] = []
    for count, idx in counts[:k]:
        rgb = (palette[idx * 3], palette[idx * 3 + 1], palette[idx * 3 + 2])
        out.append(
            {
                "hex": rgb_to_hex(rgb),
                "rgb": list(rgb),
                "share": round(count / total, 4),
            }
        )
    return out


# ---------------------------------------------------------------------------
# OCR + fuzzy copy matching
# ---------------------------------------------------------------------------

def levenshtein_similarity(a: str, b: str) -> float:
    a, b = a.upper().strip(), b.upper().strip()
    if not a and not b:
        return 1.0
    if not a or not b:
        return 0.0
    m, n = len(a), len(b)
    dp = list(range(n + 1))
    for i in range(1, m + 1):
        prev = dp[0]
        dp[0] = i
        for j in range(1, n + 1):
            cur = dp[j]
            cost = 0 if a[i - 1] == b[j - 1] else 1
            dp[j] = min(dp[j] + 1, dp[j - 1] + 1, prev + cost)
            prev = cur
    return round(1.0 - dp[n] / max(m, n), 4)


def _run_tesseract_tsv(img: Image.Image, psm: int = 11) -> list[dict[str, Any]]:
    with tempfile.NamedTemporaryFile(suffix=".png", delete=True) as tmp:
        img.save(tmp.name)
        proc = subprocess.run(
            ["tesseract", tmp.name, "stdout", "--psm", str(psm), "tsv"],
            capture_output=True,
            text=True,
            check=False,
        )
    rows: list[dict[str, Any]] = []
    if proc.returncode != 0:
        return rows
    reader = csv.DictReader(io.StringIO(proc.stdout), delimiter="\t")
    for r in reader:
        txt = (r.get("text") or "").strip()
        if not txt or not any(ch.isalnum() for ch in txt):
            continue
        try:
            conf = float(r.get("conf") or -1)
            x, y, w, h = int(r["left"]), int(r["top"]), int(r["width"]), int(r["height"])
        except (ValueError, KeyError):
            continue
        if conf >= 35 and w >= 8 and h >= 8:
            rows.append({"text": txt, "conf": conf, "x": x, "y": y, "w": w, "h": h})
    return rows


def extract_ocr_words(img: Image.Image) -> list[dict[str, Any]]:
    """Multi-pass OCR to catch display headlines, dark-on-light, light-on-dark, and gold-on-light text."""
    w, h = img.size
    rgb = img.convert("RGB")
    gray = ImageOps.autocontrast(rgb.convert("L"))
    inv_gray = ImageOps.invert(gray)
    half = rgb.resize((max(1, w // 2), max(1, h // 2)), Image.Resampling.BILINEAR)
    half_inv = ImageOps.invert(half)
    passes = [
        (rgb, 11, 1.0),
        (inv_gray, 11, 1.0),
        (half, 11, 0.5),
        (half_inv, 11, 0.5),
    ]
    merged: list[dict[str, Any]] = []
    for variant, psm, scale in passes:
        for row in _run_tesseract_tsv(variant, psm=psm):
            rx = int(row["x"] / scale)
            ry = int(row["y"] / scale)
            rw = int(row["w"] / scale)
            rh = int(row["h"] / scale)
            # Filter out tiny noise or full-frame artifacts
            if rw > w * 0.96 or rh > h * 0.45:
                continue
            # Deduplicate overlapping boxes keeping highest confidence
            dup_idx = None
            for idx, ex in enumerate(merged):
                ix1 = max(rx, ex["x"])
                iy1 = max(ry, ex["y"])
                ix2 = min(rx + rw, ex["x"] + ex["w"])
                iy2 = min(ry + rh, ex["y"] + ex["h"])
                inter = max(0, ix2 - ix1) * max(0, iy2 - iy1)
                area = min(rw * rh, ex["w"] * ex["h"]) or 1
                if inter / area > 0.55:
                    dup_idx = idx
                    break
            entry = {
                "text": row["text"],
                "conf": round(row["conf"], 1),
                "x": rx,
                "y": ry,
                "w": rw,
                "h": rh,
            }
            if dup_idx is None:
                merged.append(entry)
            elif entry["conf"] > merged[dup_idx]["conf"]:
                merged[dup_idx] = entry
    return merged


def measure_box_contrast(arr: np.ndarray, x: int, y: int, w: int, h: int) -> float:
    H, W, _ = arr.shape
    pad = max(4, int(min(w, h) * 0.25))
    x1, y1 = max(0, x - pad), max(0, y - pad)
    x2, y2 = min(W, x + w + pad), min(H, y + h + pad)
    patch = arr[y1:y2, x1:x2]
    if patch.size == 0:
        return 7.0
    lum = relative_luminance(patch).ravel()
    lo = float(np.percentile(lum, 10))
    hi = float(np.percentile(lum, 90))
    return round((hi + 0.05) / (lo + 0.05), 2)


# ---------------------------------------------------------------------------
# Main inspector
# ---------------------------------------------------------------------------

def inspect_creative(
    image_path: Path | str,
    required_copy: list[str],
    aspect_ratio: str = "4:5",
    brand: BrandKit = SOLIS_BRAND_KIT,
    annotate_path: Path | None = None,
) -> InspectionReport:
    path = Path(image_path)
    img = Image.open(path).convert("RGB")
    W, H = img.size
    arr = np.asarray(img, dtype=np.float64)

    defects: list[Defect] = []

    # ---- D1: Brand Palette Fidelity (CIELAB ΔE) ----
    dominant = extract_dominant_colors(img, k=6)
    brand_labs = [rgb_to_lab(np.array(hex_to_rgb(hx))) for hx in brand.palette.values()]
    weighted_de = 0.0
    total_w = 0.0
    for c in dominant:
        c_lab = rgb_to_lab(np.array(c["rgb"]))
        min_d = min(delta_e(c_lab, b_lab) for b_lab in brand_labs)
        c["min_brand_delta_e"] = round(min_d, 2)
        weighted_de += min_d * c["share"]
        total_w += c["share"]
    brand_delta_e = round(weighted_de / (total_w or 1.0), 2)

    if brand_delta_e > brand.severe_palette_delta_e:
        defects.append(
            Defect(
                code="PALETTE_DRIFT",
                gate="D1 Brand Palette",
                severity="blocking",
                measured=brand_delta_e,
                threshold=brand.max_palette_delta_e,
                unit="ΔE",
                repair_tier="constrained_regen",
                summary=f"Severe brand palette drift (weighted ΔE {brand_delta_e} > {brand.severe_palette_delta_e}); off-brand dominant hues detected.",
                patch_instruction=(
                    f"Rebuild scene strictly in {brand.brand_name} palette: "
                    f"deep botanical pine ({brand.palette['primary']}), sunlit yuzu gold ({brand.palette['accent']}), "
                    f"warm ivory ({brand.palette['surface']}), and deep slate ({brand.palette['ink']}). "
                    "Eliminate off-brand cyan, neon blue, magenta, or cold fluorescent color casts."
                ),
            )
        )
    elif brand_delta_e > brand.max_palette_delta_e:
        defects.append(
            Defect(
                code="PALETTE_DRIFT_MILD",
                gate="D1 Brand Palette",
                severity="warn",
                measured=brand_delta_e,
                threshold=brand.max_palette_delta_e,
                unit="ΔE",
                repair_tier="local",
                summary=f"Mild palette drift (weighted ΔE {brand_delta_e} > {brand.max_palette_delta_e}); recoverable via local color grade.",
                patch_instruction="Apply deterministic warm-ivory / pine-yuzu LUT pull toward Solis Botanicals palette.",
            )
        )

    # ---- D2: Copy & Spelling Integrity (OCR) ----
    raw_words = extract_ocr_words(img)
    sz = brand.safe_zones.get(aspect_ratio, brand.safe_zones["4:5"])
    sx1, sy1 = int(W * sz["left"]), int(H * sz["top"])
    sx2, sy2 = int(W * (1.0 - sz["right"])), int(H * (1.0 - sz["bottom"]))

    ocr_words: list[OcrWord] = []
    for rw in raw_words:
        in_sz = (
            rw["x"] >= sx1
            and rw["y"] >= sy1
            and (rw["x"] + rw["w"]) <= sx2
            and (rw["y"] + rw["h"]) <= sy2
        )
        cr = measure_box_contrast(arr, rw["x"], rw["y"], rw["w"], rw["h"])
        ocr_words.append(
            OcrWord(
                text=rw["text"],
                conf=rw["conf"],
                x=rw["x"],
                y=rw["y"],
                w=rw["w"],
                h=rw["h"],
                in_safe_zone=in_sz,
                contrast_ratio=cr,
            )
        )

    detected_tokens = [
        "".join(ch for ch in ow.text.upper() if ch.isalnum()) for ow in ocr_words if ow.conf >= 40
    ]
    detected_tokens = [t for t in detected_tokens if len(t) >= 2]

    token_matches: dict[str, dict[str, Any]] = {}
    missing_or_garbled: list[str] = []
    for req in required_copy:
        clean_req = "".join(ch for ch in req.upper() if ch.isalnum())
        best_sim = 0.0
        best_tok = ""
        for tok in detected_tokens:
            sim = levenshtein_similarity(clean_req, tok)
            if sim > best_sim:
                best_sim = sim
                best_tok = tok
        token_matches[req] = {"best_match": best_tok, "similarity": best_sim}
        if best_sim < brand.min_copy_similarity:
            missing_or_garbled.append(f"{req} (saw '{best_tok or 'none'}', sim={best_sim:.2f})")

    copy_recall = (
        round(
            sum(1 for m in token_matches.values() if m["similarity"] >= brand.min_copy_similarity)
            / len(required_copy),
            3,
        )
        if required_copy
        else 1.0
    )

    if missing_or_garbled:
        defects.append(
            Defect(
                code="COPY_INTEGRITY",
                gate="D2 Copy & Spelling",
                severity="blocking",
                measured=copy_recall,
                threshold=1.0,
                unit="recall",
                repair_tier="surgical_edit",
                summary=f"Required copy missing or misspelled: {', '.join(missing_or_garbled)}.",
                patch_instruction=(
                    f"Preserve the product, lighting, and overall composition. Fix ONLY the typography so the exact words "
                    f"{', '.join(repr(t) for t in required_copy)} are spelled crisply, legibly, and accurately in clean sans-serif lettering with zero garbled characters."
                ),
            )
        )

    # ---- D3: Safe-Zone Collision ----
    # Only flag verified multi-character typography (len >= 3, conf >= 65) to avoid foliage/texture false positives.
    def _is_verified_text(ow: OcrWord) -> bool:
        alnum = "".join(ch for ch in ow.text if ch.isalnum())
        return len(alnum) >= 3 and ow.conf >= 65.0 and ow.h >= int(H * 0.024)

    significant_violations = [ow for ow in ocr_words if not ow.in_safe_zone and _is_verified_text(ow)]
    safe_zone_violation_count = len(significant_violations)
    if significant_violations:
        worst = max(significant_violations, key=lambda o: o.w * o.h)
        zone_hint = []
        if worst.y < sy1:
            zone_hint.append(f"top {int(sz['top']*100)}% header zone")
        if worst.y + worst.h > sy2:
            zone_hint.append(f"bottom {int(sz['bottom']*100)}% UI caption zone")
        if worst.x + worst.w > sx2:
            zone_hint.append(f"right {int(sz['right']*100)}% action-rail zone")
        if worst.x < sx1:
            zone_hint.append(f"left {int(sz['left']*100)}% margin")
        defects.append(
            Defect(
                code="SAFE_ZONE_COLLISION",
                gate="D3 Safe-Zone Margins",
                severity="blocking",
                measured=float(safe_zone_violation_count),
                threshold=0.0,
                unit="boxes",
                repair_tier="surgical_edit",
                summary=(
                    f"{safe_zone_violation_count} text element(s) intrude into platform UI danger zone "
                    f"({', '.join(zone_hint)}): e.g. '{worst.text}'."
                ),
                patch_instruction=(
                    f"Keep the hero can, palette, and lighting intact, but reposition all headline and CTA text "
                    f"strictly inside the center safe zone (at least {int(sz['top']*100)}% below the top edge, "
                    f"{int(sz['bottom']*100)}% above the bottom edge, and {int(sz['right']*100)}% inside the right edge) "
                    "so platform UI overlays never cover the copy."
                ),
                bbox=[worst.x, worst.y, worst.w, worst.h],
            )
        )

    # ---- D4: Text Contrast (WCAG) ----
    large_words = [ow for ow in ocr_words if _is_verified_text(ow)]
    min_contrast = min((ow.contrast_ratio for ow in large_words), default=7.0)
    low_contrast_words = [ow for ow in large_words if ow.contrast_ratio < brand.min_text_contrast]
    if low_contrast_words:
        worst_c = min(low_contrast_words, key=lambda o: o.contrast_ratio)
        defects.append(
            Defect(
                code="TEXT_CONTRAST",
                gate="D4 Text Contrast",
                severity="blocking",
                measured=worst_c.contrast_ratio,
                threshold=brand.min_text_contrast,
                unit=":1",
                repair_tier="surgical_edit",
                summary=f"Low WCAG text contrast ({worst_c.contrast_ratio}:1 < {brand.min_text_contrast}:1) on '{worst_c.text}'.",
                patch_instruction=(
                    "Keep the scene composition, but increase contrast behind the headline and CTA text "
                    "(e.g. deeper botanical pine backdrop or crisp dark slate text on warm ivory) so every word exceeds 4.5:1 legibility."
                ),
                bbox=[worst_c.x, worst_c.y, worst_c.w, worst_c.h],
            )
        )

    # ---- D5: Exposure & Sharpness ----
    gray = 0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]
    highlight_clip = round(float(np.mean(gray >= 252.0)), 4)
    shadow_clip = round(float(np.mean(gray <= 6.0)), 4)
    lap = (
        -4.0 * gray[1:-1, 1:-1]
        + gray[:-2, 1:-1]
        + gray[2:, 1:-1]
        + gray[1:-1, :-2]
        + gray[1:-1, 2:]
    )
    sharpness = round(float(np.var(lap)), 2)

    if highlight_clip > brand.max_clip_ratio or shadow_clip > brand.max_clip_ratio:
        defects.append(
            Defect(
                code="EXPOSURE_CLIPPING",
                gate="D5 Exposure & Sharpness",
                severity="warn",
                measured=max(highlight_clip, shadow_clip),
                threshold=brand.max_clip_ratio,
                unit="ratio",
                repair_tier="local",
                summary=f"Exposure clipping detected (highlights={highlight_clip:.1%}, shadows={shadow_clip:.1%}).",
                patch_instruction="Apply deterministic tone-curve compression to recover clipped highlights/shadows.",
            )
        )
    if sharpness < brand.min_sharpness:
        defects.append(
            Defect(
                code="LOW_SHARPNESS",
                gate="D5 Exposure & Sharpness",
                severity="warn",
                measured=sharpness,
                threshold=brand.min_sharpness,
                unit="lap-var",
                repair_tier="local",
                summary=f"Soft/muddy focus (Laplacian variance {sharpness} < {brand.min_sharpness}).",
                patch_instruction="Apply local unsharp mask and micro-contrast restoration.",
            )
        )

    # ---- Composite Defect Score (0 = perfect, lower is better) ----
    score = 0.0
    score += max(0.0, brand_delta_e - brand.max_palette_delta_e) * 1.4
    score += (1.0 - copy_recall) * 45.0
    score += safe_zone_violation_count * 14.0
    if min_contrast < brand.min_text_contrast:
        score += (brand.min_text_contrast - min_contrast) * 8.0
    if max(highlight_clip, shadow_clip) > brand.max_clip_ratio:
        score += (max(highlight_clip, shadow_clip) - brand.max_clip_ratio) * 60.0
    if sharpness < brand.min_sharpness:
        score += (brand.min_sharpness - sharpness) * 0.25
    score = round(score, 2)

    blocking_count = sum(1 for d in defects if d.severity == "blocking")
    warn_count = sum(1 for d in defects if d.severity == "warn")

    if annotate_path is not None:
        render_diagnostic_overlay(img, ocr_words, (sx1, sy1, sx2, sy2), annotate_path)

    return InspectionReport(
        image_path=str(path),
        width=W,
        height=H,
        aspect_ratio=aspect_ratio,
        passed=(blocking_count == 0 and warn_count == 0),
        blocking_count=blocking_count,
        warn_count=warn_count,
        composite_defect_score=score,
        metrics={
            "brand_delta_e": brand_delta_e,
            "copy_recall": copy_recall,
            "token_matches": token_matches,
            "safe_zone_violations": safe_zone_violation_count,
            "min_text_contrast": min_contrast,
            "highlight_clip_ratio": highlight_clip,
            "shadow_clip_ratio": shadow_clip,
            "sharpness_lap_var": sharpness,
        },
        dominant_colors=dominant,
        ocr_words=[asdict(ow) for ow in ocr_words],
        defects=[asdict(d) for d in defects],
    )


def render_diagnostic_overlay(
    img: Image.Image,
    ocr_words: list[OcrWord],
    safe_box: tuple[int, int, int, int],
    out_path: Path,
) -> None:
    """Save an annotated diagnostic overlay with safe-zone frame and OCR pass/fail boxes."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas = img.convert("RGBA")
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    W, H = canvas.size
    sx1, sy1, sx2, sy2 = safe_box

    # Shade danger margins lightly
    danger_fill = (190, 18, 60, 42)
    draw.rectangle([0, 0, W, sy1], fill=danger_fill)
    draw.rectangle([0, sy2, W, H], fill=danger_fill)
    draw.rectangle([0, sy1, sx1, sy2], fill=danger_fill)
    draw.rectangle([sx2, sy1, W, sy2], fill=danger_fill)

    # Safe-zone dashed border (solid crisp stroke)
    draw.rectangle([sx1, sy1, sx2, sy2], outline=(232, 168, 56, 220), width=max(2, W // 300))

    # OCR bounding boxes
    for ow in ocr_words:
        if ow.conf < 45:
            continue
        bad = (not ow.in_safe_zone) or (ow.contrast_ratio < 3.5)
        color = (225, 29, 72, 235) if bad else (16, 185, 129, 220)
        draw.rectangle(
            [ow.x, ow.y, ow.x + ow.w, ow.y + ow.h],
            outline=color,
            width=max(2, W // 320),
        )

    composed = Image.alpha_composite(canvas, overlay).convert("RGB")
    composed.save(out_path, format="WEBP", quality=84)
