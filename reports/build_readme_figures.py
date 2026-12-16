"""Draw the README images from the dashboard's committed data, so their numbers can't drift from the results.

    .venv\\Scripts\\python.exe reports\\build_readme_figures.py

Each figure is laid out as a small HTML page, then rendered by Edge or Chrome in four versions
(light/dark, desktop/phone) into reports/figures/readme/. The README picks one with <picture>.
Needs an internet connection the first time, for the Plus Jakarta Sans font.
"""

from __future__ import annotations

import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "dashboard" / "src" / ".observablehq" / "cache" / "data"
OUT = ROOT / "reports" / "figures" / "readme"

WIDTH = {"desktop": 880, "phone": 390}
AGE_LABELS = {
    "pre1919": "Pre-1919",
    "1919-1944": "1919–44",
    "1945-1964": "1945–64",
    "1965-1980": "1965–80",
    "1981-1990": "1981–90",
    "post1990": "Post-1990",
}
# Low to high risk. On dark backgrounds the order of lightness flips, so high risk still stands out most.
RAMP = {
    "light": ["#FBE3CF", "#F6C199", "#EE9A5C", "#DB6E2A", "#9F430D"],
    "dark": ["#4A2C1A", "#7A4020", "#AE5722", "#E5752A", "#FFB27A"],
}
CSS = """
@import url("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap");
* { box-sizing: border-box; margin: 0; }
html, body { background: transparent; }
body { font-family: "Plus Jakarta Sans", "Segoe UI", sans-serif; line-height: 1.35; color: var(--text);
  width: var(--w); -webkit-font-smoothing: antialiased; }
.light { --text: #1B1D21; --muted: #5A5F68; --panel: #E9EBF0; --card: #FFFFFF; --line: #D5D9E1; --track: #E6E8ED;
  --accent: #F07B2B; --accent-text: #A94C0C; --cool: #8E9BF5; --cool-text: #4553BE; --ink: #1B1D21; --edge: transparent;
  --bar: #C3C8D1; --mark: #1B1D21; }
.dark { --text: #F2F3F5; --muted: #A9AFB9; --panel: #161A20; --card: #20252D; --line: #39404B; --track: #343B46;
  --accent: #F58A3E; --accent-text: #FFB27A; --cool: #8E9BF5; --cool-text: #B4BDFA; --ink: #2B313B; --edge: #2B313B;
  --bar: #7A8392; --mark: #FFFFFF; }
.panel { background: var(--panel); border: 1px solid var(--edge); border-radius: 24px; padding: 16px; display: grid; gap: 14px; }
.card { background: var(--card); border-radius: 18px; padding: 22px 24px; }
.ink { background: var(--ink); color: #FFFFFF; }
h1, h2, p, .sub { text-wrap: pretty; }
h2 { font-size: 19px; font-weight: 700; letter-spacing: -.02em; line-height: 1.2; }
.sub { font-size: 14px; color: var(--muted); margin-top: 4px; }
.ink .sub { color: #C9CDD4; }
svg { display: block; width: 100%; overflow: visible; }
svg text { font-family: inherit; fill: var(--text); }

.hero { grid-template-columns: 1fr 350px; padding: 34px 30px 30px 38px; gap: 24px; align-items: stretch; }
.hero .copy { display: flex; flex-direction: column; }
.hero .kick { font-size: 15px; font-weight: 600; color: var(--accent-text); }
.hero h1 { font-size: 42px; line-height: 1.1; letter-spacing: -.04em; font-weight: 700; margin: 12px 0 14px; }
.hero p { font-size: 16.5px; color: var(--muted); max-width: 400px; }
.stats { display: flex; gap: 28px; margin-top: auto; padding-top: 28px; }
.stats b { display: block; font-size: 27px; letter-spacing: -.03em; line-height: 1.15; }
.stats span { font-size: 14px; color: var(--muted); }
.key { display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: var(--muted); margin-top: 6px; justify-content: center; }
.keytitle { font-size: 13.5px; color: var(--muted); text-align: center; margin-top: 12px; }
.key i { width: 26px; height: 9px; display: block; }
.key .sw { display: flex; border-radius: 5px; overflow: hidden; }

.findings { grid-template-columns: 1.38fr 1fr; }
.gain { margin-top: 20px; display: grid; gap: 15px; }
.gain .g { display: flex; justify-content: space-between; align-items: baseline; font-size: 15px; font-weight: 500; }
.gain b { font-size: 25px; letter-spacing: -.03em; }
.gain .hl b { color: #FFA25E; font-size: 38px; line-height: 1; }
.gain .t { height: 10px; border-radius: 5px; background: rgba(255,255,255,.14); margin-top: 6px; overflow: hidden; }
.gain .f { height: 100%; border-radius: 5px; background: #A9AFB9; }
.gain .hl .f { background: #F58A3E; }

.method { grid-template-columns: 1fr 26px 1fr 26px 1fr; gap: 8px; align-items: center; }
.method .in { display: grid; gap: 10px; }
.method .card { padding: 18px 20px; }
.method .stack { align-self: stretch; display: flex; flex-direction: column; }
.method h2 { font-size: 17px; }
.method .sub { font-size: 14px; }
.method .tag { font-size: 13px; font-weight: 600; color: var(--accent-text); margin-bottom: 5px; }
.method .ink .tag { color: #FFB27A; }
.method .foot { margin-top: auto; padding-top: 16px; font-size: 14px; }
.method .foot b { display: block; font-size: 15px; }
.method .foot span { color: var(--muted); }
.method .ink .foot span { color: #C9CDD4; }
.dark .method .ink { box-shadow: inset 0 0 0 1.5px var(--accent); }
.arrow { color: var(--muted); width: 22px; justify-self: center; }

.ages { display: grid; gap: 12px; margin-top: 18px; }
.ages div { display: grid; grid-template-columns: 84px 1fr 54px; gap: 10px; align-items: center; font-size: 16px; }
.ages i { display: block; height: 18px; border-radius: 6px; }
.ages b { text-align: right; }

.rows { display: grid; gap: 13px; margin-top: 18px; }
.group { font-size: 14px; font-weight: 600; margin-top: 6px; }
.check { display: grid; grid-template-columns: 130px 1fr 224px; gap: 16px; align-items: center; font-size: 15px; }
.check .bar { position: relative; height: 14px; border-radius: 7px; background: var(--track); }
.check .fill { position: absolute; inset: 0 auto 0 0; border-radius: 7px; background: var(--bar); }
.check.good .fill { background: var(--cool); }
.check .tick { position: absolute; top: -5px; bottom: -5px; width: 3px; margin-left: -1.5px; border-radius: 2px; background: var(--mark); }
.check .verdict { font-weight: 600; color: var(--muted); font-size: 14px; }
.check.good .verdict { color: var(--cool-text); }
.check .verdict small { font-size: inherit; font-weight: 500; color: var(--muted); margin-right: 10px; }
.legend { display: flex; flex-wrap: wrap; gap: 6px 20px; font-size: 14px; color: var(--muted); margin-top: 18px; }
.legend span { display: flex; align-items: center; gap: 7px; }
.legend i { display: block; width: 18px; height: 10px; border-radius: 5px; }
.legend i.tick { width: 3px; height: 16px; background: var(--mark); }

.phone .panel { padding: 12px; gap: 12px; border-radius: 22px; }
.phone .card { padding: 20px; }
.phone h2 { font-size: 20px; }
.phone .sub, .phone .key, .phone .keytitle, .phone .legend, .phone .group { font-size: 15.5px; }
.phone .hero { grid-template-columns: 1fr; padding: 24px 22px; gap: 18px; }
.phone .hero h1 { font-size: 34px; }
.phone .hero .kick, .phone .hero p { font-size: 16.5px; }
.phone .hero .map { width: 270px; justify-self: center; }
.phone .stats { gap: 14px; justify-content: space-between; padding-top: 22px; }
.phone .stats b { font-size: 25px; }
.phone .stats span { font-size: 14.5px; }
.phone .findings { grid-template-columns: 1fr; }
.phone .gain .g { font-size: 16px; }
.phone .method { grid-template-columns: 1fr; }
.phone .method h2 { font-size: 19px; }
.phone .method .sub, .phone .method .tag, .phone .method .foot, .phone .method .foot b { font-size: 15.5px; }
.phone .arrow { transform: rotate(90deg); }
.phone .check { grid-template-columns: 1fr auto; gap: 8px 12px; font-size: 16px; }
.phone .check .bar { grid-column: 1 / -1; grid-row: 2; }
.phone .check .verdict { font-size: 15.5px; }
.phone .rows { gap: 17px; }
"""
ARROW = (
    '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" '
    'stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17M13 5l7 7-7 7"/></svg>'
)


def load(name: str) -> dict:
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


# ---------------------------------------------------------------------- figures
def hex_map(overview: dict, theme: str) -> tuple[str, str, str]:
    """One hexagon per council, coloured like the dashboard. Returns (svg, lowest label, highest label)."""
    risk = {c["lad24cd"]: c["risk"] for c in overview["councils"]}
    values = [v for v in risk.values() if v is not None]
    low, high = min(values), float(np.quantile(values, 0.98))  # the top 2% share the darkest colour
    shapes = []
    for f in load("la_hex")["features"]:
        ring = f["geometry"]["coordinates"][0]
        points = [(math.radians(lon), -math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))) for lon, lat in ring]
        shapes.append((risk.get(f["properties"]["lad24cd"]), np.array(points)))
    everything = np.vstack([p for _, p in shapes])
    origin, size = everything.min(axis=0), np.ptp(everything, axis=0)
    scale = 300 / size[0]
    paths = []
    for value, points in shapes:
        step = 0 if value is None else min(4, max(0, int((value - low) / (high - low) * 5)))
        fill = "var(--line)" if value is None else RAMP[theme][step]
        path = "L".join(f"{x:.1f},{y:.1f}" for x, y in (points - origin) * scale)
        paths.append(f'<path d="M{path}Z" fill="{fill}" stroke="var(--panel)" stroke-width="1.3"/>')
    svg = f'<svg viewBox="0 0 300 {size[1] * scale:.1f}">{"".join(paths)}</svg>'
    return svg, f"{low:.1f}%", f"{high:.1f}%+"


def hero(theme: str) -> str:
    overview = load("overview")
    eng = overview["england"]
    svg, low, high = hex_map(overview, theme)
    swatches = "".join(f'<i style="background:{c}"></i>' for c in RAMP[theme])
    return f"""<div class="panel hero"><div class="copy">
      <div class="kick">Social housing in England</div>
      <h1>About 1 in {100 / eng["risk"]:.0f} social homes is estimated to have damp</h1>
      <p>The risk isn't spread evenly. A home's age and energy rating matter most.</p>
      <div class="stats"><div><b>{eng["n_homes"] / 1e6:.2f}m</b><span>homes scored</span></div>
        <div><b>{eng["n_msoas"]:,}</b><span>neighbourhoods</span></div><div><b>{eng["n_las"]}</b><span>councils</span></div></div>
      </div><div class="map">{svg}<div class="keytitle">Estimated damp risk by council</div><div class="key">{low}<div class="sw">{swatches}</div>{high}</div></div></div>"""


def age_chart(rows: list[dict], phone: bool) -> str:
    """Estimated risk by build year: columns, or horizontal bars on phones, where six columns would be cramped."""
    top = max(r["risk"] for r in rows)
    fills = ["var(--accent)"] + ["var(--bar)"] * (len(rows) - 2) + ["var(--cool)"]
    if phone:
        bars = (
            f"<div><span>{AGE_LABELS[r['age_band']]}</span>"
            f'<i style="width:{r["risk"] / top * 100:.1f}%;background:{fill}"></i><b>{r["risk"]:.1f}%</b></div>'
            for r, fill in zip(rows, fills, strict=True)
        )
        return f'<div class="ages">{"".join(bars)}</div>'
    w, h, base, gap = 450, 232, 200, 12
    bar = (w - gap * (len(rows) - 1)) / len(rows)
    parts = []
    for i, (r, fill) in enumerate(zip(rows, fills, strict=True)):
        x, height = i * (bar + gap), r["risk"] / top * (base - 30)
        mid = x + bar / 2
        parts.append(
            f'<rect x="{x:.1f}" y="{base - height:.1f}" width="{bar:.1f}" height="{height:.1f}" rx="7" fill="{fill}"/>'
            f'<text x="{mid:.1f}" y="{base - height - 8:.1f}" text-anchor="middle" font-size="16" '
            f'font-weight="700">{r["risk"]:.1f}%</text>'
            f'<text x="{mid:.1f}" y="{base + 21}" text-anchor="middle" font-size="14" '
            f'style="fill:var(--muted)">{AGE_LABELS[r["age_band"]]}</text>'
        )
    return f'<svg viewBox="0 0 {w} {h}" style="margin-top:14px">{"".join(parts)}</svg>'


def findings(theme: str, phone: bool = False) -> str:
    overview = load("overview")
    rows, gain = overview["by_age"], overview["england"]["targeting"]
    share = gain["share_inspected"]
    lines = [
        ("Riskiest homes", gain["homes"], "hl"),
        ("Riskiest neighbourhoods", gain["neighbourhoods"], ""),
        ("At random", share, ""),
    ]
    bars = "".join(
        f'<div class="{cls}"><div class="g"><span>{label}</span><b>{value:.0f}%</b></div>'
        f'<div class="t"><div class="f" style="width:{value / 25 * 100:.0f}%"></div></div></div>'
        for label, value, cls in lines
    )
    return f"""<div class="panel findings"><div class="card"><h2>Older homes carry the most risk</h2>
      <div class="sub">% of social homes estimated to have damp, by year built</div>{age_chart(rows, phone)}</div>
      <div class="card ink"><h2>Target homes, not areas</h2>
      <div class="sub">Share of estimated damp cases found by inspecting {share:.0f}% of homes, chosen by:</div>
      <div class="gain">{bars}</div></div></div>"""


def method(theme: str) -> str:
    m = load("method")
    rates = m["validation"]["fit"]["categories"]
    return f"""<div class="panel method"><div class="in">
      <div class="card"><div class="tag">Survey</div><h2>{rates} published damp rates</h2>
        <div class="sub">By age, type, floor area and energy rating</div></div>
      <div class="card"><div class="tag">Energy certificates</div><h2>{m["n_homes"] / 1e6:.2f}m social homes</h2>
        <div class="sub">The same four facts, but nothing about damp</div></div></div>{ARROW}
      <div class="card ink stack"><div class="tag">Calibrate</div><h2>One model that matches all {rates} rates at once</h2>
        <div class="sub">Fitted on the real mix of homes, so old and poorly rated homes aren't counted twice</div>
        <div class="foot"><b>Logistic model</b><span>age + type + floor area + rating</span></div></div>{ARROW}
      <div class="card stack"><div class="tag">Estimate</div><h2>A risk for every home</h2>
        <div class="sub">Published only as averages for {m["n_msoas"]:,} neighbourhoods and {m["n_las"]} councils</div>
        <div class="foot"><b>Then checked</b><span>against rates the model wasn't shown</span></div></div></div>"""


def checks(theme: str) -> str:
    v = load("method")["validation"]
    groups = [
        ("Buildings: each set of rates hidden in turn, then predicted", [
            ("Building age", "leave_out_age"), ("Dwelling type", "leave_out_type"),
            ("Floor area", "leave_out_area"), ("Energy rating", "leave_out_eer")]),
        ("Places: never used to fit the model", [
            ("Deprivation", "held_out_imd_decile"), ("Region", "held_out_region")]),
    ]  # fmt: skip
    top, html = 2.8, ""
    for title, rows in groups:
        html += f'<div class="group">{title}</div>'
        for label, key in rows:
            error, guess = v[key]["mae_pts"], v[key]["baseline_mae_pts"]
            good = error < guess
            verdict = f"{100 * (1 - error / guess):.0f}% less error" if good else "No better"
            html += (
                f'<div class="check {"good" if good else ""}"><span>{label}</span><div class="bar">'
                f'<div class="fill" style="width:{error / top * 100:.1f}%"></div>'
                f'<div class="tick" style="left:{guess / top * 100:.1f}%"></div></div>'
                f'<span class="verdict"><small>{error:.1f} vs {guess:.1f}</small>{verdict}</span></div>'
            )
    return f"""<div class="panel"><div class="card"><h2>Strong on buildings, not on places</h2>
      <div class="sub">How far the model's predictions are from the survey's published rates, in percentage points.</div>
      <div class="rows">{html}</div><div class="legend"><span><i style="background:var(--cool)"></i>Model's average error (first number)</span>
      <span><i class="tick"></i>Error from guessing the national rate (second)</span></div></div></div>"""


# ---------------------------------------------------------------------- rendering
def browser() -> str:
    """Path to Edge or Chrome."""
    folders = [os.environ.get(k, "") for k in ("PROGRAMFILES(X86)", "PROGRAMFILES", "LOCALAPPDATA")]
    for app in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"):
        for folder in folders:
            if folder and (Path(folder) / app).exists():
                return str(Path(folder) / app)
    found = next(filter(None, map(shutil.which, ("msedge", "google-chrome", "chromium", "chrome"))), None)
    if not found:
        sys.exit("Edge or Chrome is needed to draw the README images.")
    return found


def wait_for_image(path: Path, seconds: int = 60) -> Image.Image:
    """Edge on Windows returns before its background process has saved the screenshot, so wait for a complete file."""
    deadline = time.monotonic() + seconds
    while True:
        try:
            return Image.open(path).convert("RGBA")
        except OSError:  # not there yet, or only partly written
            if time.monotonic() > deadline:
                raise
            time.sleep(0.2)


def render(app: str, html: str, theme: str, size: str, out: Path) -> None:
    """Screenshot the page at double resolution on a transparent background, then trim the empty space."""
    page = (
        f'<!doctype html><meta charset="utf-8"><style>{CSS}</style>'
        f'<body class="{theme} {size}" style="--w:{WIDTH[size]}px">{html}</body>'
    )
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        source, shot = Path(tmp) / "page.html", Path(tmp) / "shot.png"
        source.write_text(page, encoding="utf-8")
        subprocess.run(
            [app, "--headless=new", "--hide-scrollbars", "--no-first-run", f"--user-data-dir={tmp}/profile",
             "--force-device-scale-factor=2", "--window-size=1000,1400", "--default-background-color=00000000",
             "--virtual-time-budget=8000", f"--screenshot={shot}", source.as_uri()],
            check=True, capture_output=True, timeout=90,
        )  # fmt: skip
        image = wait_for_image(shot)
        image = image.crop(image.getbbox())
        assert image.width == 2 * WIDTH[size], f"{out.name} is {image.width}px wide, expected {2 * WIDTH[size]}"
        image.quantize(256, method=Image.Quantize.FASTOCTREE).save(out, optimize=True)
        print(f"{out.relative_to(ROOT)}  {image.width}x{image.height}  {out.stat().st_size / 1024:.0f} KB")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    app = browser()
    for theme in ("light", "dark"):
        for size in WIDTH:
            figures = {
                "hero": hero(theme),
                "findings": findings(theme, phone=size == "phone"),
                "method": method(theme),
                "checks": checks(theme),
            }
            for name, html in figures.items():
                render(app, html, theme, size, OUT / f"{name}-{size}-{theme}.png")


if __name__ == "__main__":
    main()
