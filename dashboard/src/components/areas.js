// Areas page: one council's neighbourhoods (MSOAs) on a map, its key figures vs England,
// an indicator comparison and its housing mix. Council comes from ?council= or the search box.
import * as d3 from "npm:d3@7.9.2";
import {AGE, C, IND, NO_DATA, colourScale, f1, fInt, indicatorSwitch, legendHistogram, mountRail, ms, onResize, pct, rowsFromColumns} from "./common.js";

const LABELS = {
  semi_detached: "Semi-detached", mid_terrace: "Mid-terrace", end_terrace: "End-terrace", detached: "Detached",
  flat: "Flat", bungalow: "Bungalow", house_unknown: "House (other)", gas: "Gas boiler", community: "Community heating",
  electric_storage: "Storage heaters", electric_direct: "Direct electric", heat_pump: "Heat pump",
  other_fuel: "Oil, LPG or solid fuel", other: "Other", unknown: "Not recorded", ...AGE,
};
const MIX = {age_band: "Age", dwelling_type: "Type", heating: "Heating", epc_band: "Rating"};
const COMPARE = [...Object.keys(IND), "pct_pre1919"];
const NAME = {...Object.fromEntries(Object.entries(IND).map(([k, v]) => [k, v.short])), pct_pre1919: "Built before 1919"};

let D, S, state, byLad, shapesByLad;

function decode(shape, scale) {
  const ring = r => {
    let x = r[0], y = r[1];
    const pts = [[x / scale, y / scale]];
    for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; pts.push([x / scale, y / scale]); }
    return pts;
  };
  // Simplifying shrinks tiny islands to a point or a line (under 4 points), which d3-geo can't draw: skip those
  const polys = shape.p.map(poly => poly.filter(r => r.length >= 8)).filter(poly => poly.length);
  return {type: "Feature", id: shape.id, properties: {id: shape.id},
          geometry: {type: "MultiPolygon", coordinates: polys.map(poly => poly.map(ring))}};
}

function council() { return D.councils.find(c => c.lad24cd === state.lad); }

function render() {
  const c = council(), k = state.ind;
  const msoas = byLad.get(state.lad) ?? [];
  indicatorSwitch("#seg", k, key => { state.ind = key; state.sel = null; render(); });
  d3.select("#council-name").text(c.lad24nm).attr("title", c.lad24nm);
  d3.select("#council-meta").text(`${c.region_name} · ${fInt(c.n_homes)} social homes`);
  renderMap(msoas); renderStrip(c); renderTiles(c); renderCompare(c); renderMix();
}

/** Every ranked council as a dot, piled up where values are common. The axis spans the observed range, not zero. */
function renderStrip(c) {
  const k = state.ind, el = document.getElementById("strip"), w = el.clientWidth, h = el.clientHeight;
  const all = D.councils.filter(x => x[k] != null && x.n_homes >= 500).sort((a, b) => b[k] - a[k]);
  const rank = all.findIndex(x => x.lad24cd === c.lad24cd);
  d3.select("#rank-title").text(rank >= 0 ? `#${rank + 1} of ${all.length} councils for ${IND[k].noun}` : "Too few homes to rank");
  d3.select("#rank-text").text(rank >= 0 ? "Each dot is a council with 500+ social homes · highest on the right" : "Councils are ranked when they have 500 or more social homes");
  const base = h - 20, top = 18, r = w > 600 ? 3.9 : 3.1, x = d3.scaleLinear().domain(d3.extent(all, d => d[k])).range([r + 5, w - r - 5]);
  // Dot plot: drop each council into a column one dot wide, then stack upwards
  const cols = d3.group(all, d => Math.round(x(d[k]) / (2 * r + 0.8))), tallest = d3.max(cols.values(), g => g.length);
  const step = Math.min(2 * r + 0.8, (base - top - 2 * r) / Math.max(1, tallest - 1));
  const at = new Map();
  cols.forEach((g, i) => g.forEach((d, j) => at.set(d.lad24cd, [i * (2 * r + 0.8), base - r - 2 - j * step])));
  const svg = d3.select(el).selectAll("svg").data([0]).join("svg").attr("viewBox", `0 0 ${w} ${h}`).attr("role", "img")
    .attr("aria-label", `${c.lad24nm} (${pct(c[k])}) among all councils, which range from ${pct(x.domain()[0])} to ${pct(x.domain()[1])}`);
  svg.selectAll("line.base").data([0]).join("line").attr("class", "base").attr("x1", 0).attr("x2", w)
    .attr("y1", base).attr("y2", base).attr("stroke", "rgba(27,29,33,.16)");
  svg.selectAll("circle.c").data(all, d => d.lad24cd).join("circle").attr("class", "c").attr("r", r).attr("fill", C.grey)
    .transition().duration(ms()).attr("cx", d => at.get(d.lad24cd)[0]).attr("cy", d => at.get(d.lad24cd)[1]);
  const [lo, hi] = x.domain(), e = D.england[k];
  svg.selectAll("text.end").data([[0, "start", lo], [w, "end", hi]]).join("text").attr("class", "end xlab")
    .attr("x", d => d[0]).attr("y", h - 4).attr("text-anchor", d => d[1]).text(d => pct(d[2]));
  svg.selectAll("line.eng").data([e]).join("line").attr("class", "eng").attr("stroke", C.text).attr("stroke-dasharray", "2 3")
    .attr("y1", top - 4).attr("y2", base).transition().duration(ms()).attr("x1", x(e)).attr("x2", x(e));
  svg.selectAll("text.eng").data([e]).join("text").attr("class", "eng xlab").attr("y", 9)
    .attr("text-anchor", "middle").transition().duration(ms()).attr("x", Math.max(44, Math.min(w - 44, x(e)))).text(`England ${pct(e)}`);
  const pos = at.get(c.lad24cd);
  svg.selectAll("circle.sel").data(pos ? [c] : []).join("circle").attr("class", "sel").attr("r", 8).attr("fill", C.accent)
    .attr("stroke", "#fff").attr("stroke-width", 2.5).raise()
    .transition().duration(ms()).attr("cx", pos?.[0]).attr("cy", pos?.[1]);
}

function renderMap(msoas) {
  const k = state.ind, wrap = document.getElementById("map"), w = wrap.clientWidth, h = wrap.clientHeight, c = council();
  if (!shapesByLad.has(state.lad)) shapesByLad.set(state.lad, S.shapes.filter(s => s.lad === state.lad).map(s => decode(s, S.scale)));
  const features = shapesByLad.get(state.lad);
  const proj = d3.geoMercator().fitExtent([[6, 6], [w - 6, h - 6]], {type: "FeatureCollection", features}), path = d3.geoPath(proj);
  const byId = new Map(msoas.map(m => [m.msoa21cd, m])), vals = msoas.map(m => m[k]).filter(v => v != null);
  const col = colourScale(vals, 1);  // this council's own full range
  const list = msoas.filter(m => m[k] != null).sort((a, b) => b[k] - a[k]);
  if (!state.sel) state.sel = list[0]?.msoa21cd ?? null;
  const sel = state.hover ?? state.sel;

  const svg = d3.select(wrap).select("svg").attr("viewBox", `0 0 ${w} ${h}`);
  svg.selectAll("path.area").data(features, d => d.id).join("path").attr("class", "area")
    .attr("d", path)
    .attr("fill", d => { const v = byId.get(d.id)?.[k]; return v == null ? NO_DATA : col(v); })
    .classed("sel", d => d.id === sel)
    .on("mouseenter", (e, d) => { state.hover = d.id; renderMap(msoas); })
    .on("mouseleave", () => { state.hover = null; renderMap(msoas); })
    .on("click", (e, d) => { state.sel = d.id; renderMap(msoas); });
  svg.selectAll("path.area.sel").raise();
  // Keyboard: step through neighbourhoods from highest to lowest
  svg.on("keydown", e => {
    const move = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
    if (!move || !list.length) return;
    e.preventDefault();
    const i = list.findIndex(m => m.msoa21cd === state.sel);
    state.sel = list[(i + move + list.length) % list.length].msoa21cd; state.hover = null; renderMap(msoas);
  });

  const m = byId.get(sel), rank = list.findIndex(x => x.msoa21cd === sel), delta = m?.[k] == null ? null : m[k] - c[k];
  document.getElementById("readout").innerHTML = !m ? `<div class="r">No social homes with a certificate here</div>`
    : `<div><div class="n">${m.msoa21nm ?? "Unnamed neighbourhood"}</div><div class="r">${rank >= 0 ? `#${rank + 1} of ${list.length} neighbourhoods · ` : ""}${fInt(m.n_homes)} homes</div></div>
      <div><div class="v">${pct(m[k])}</div><div class="d ${delta >= 0 ? "up" : "down"}">${delta == null ? "Too few homes to show" : `${delta >= 0 ? "+" : "−"}${f1(Math.abs(delta))} pts vs council`}</div></div>`;
  d3.select("#council-avg").html(c[k] == null ? "–" : `${f1(c[k])}<small>%</small>`);
  const n = k === "risk" ? c.expected_cases : (c.n_homes * c[k]) / 100;
  d3.select("#council-cap").text(c[k] == null ? "Too few homes to show" : `${IND[k].phrase}: about ${fInt(+d3.format(".2r")(n))} homes`);
  legendHistogram(document.getElementById("hist"), vals, col, {reference: c[k], referenceLabel: "Council", selected: m?.[k], capped: false});
  d3.select("#map-title").text(IND[k].where);
  d3.select("#map-sub").text("By neighbourhood · colours span this council's own range");
}

function renderTiles(c) {
  const e = D.england;
  const tiles = [
    ["Estimated damp risk", c.risk, e.risk],
    ["In the riskiest 10%", c.pct_top10, e.pct_top10 ?? 10],
    ["Uninsulated walls", c.pct_wall_uninsulated, e.pct_wall_uninsulated],
    ["Rated EPC E–G", c.pct_epc_efg, e.pct_epc_efg],
  ];
  d3.select("#tiles").selectAll("div.tile").data(tiles).join("div").attr("class", "tile")
    .classed("hl", ([, v, ev]) => v - ev >= 0.05)
    .html(([label, v, ev]) => {
      const gap = v - ev, same = Math.abs(gap) < 0.05;
      return `<div class="l">${label}</div><div class="v">${pct(v)}</div>
        <div class="s">${v == null ? "Too few homes" : same ? "Same as England" : `<span class="${gap > 0 ? "bad" : "good"}">${gap > 0 ? "+" : "−"}${f1(Math.abs(gap))} pts</span> vs ${pct(ev)}`}</div>`;
    });
}

function renderCompare(c) {
  const e = D.england, max = d3.max(COMPARE, k => Math.max(c[k] ?? 0, e[k] ?? 0)) * 1.08;
  d3.select("#compare").selectAll("div.cmp").data(COMPARE).join("div").attr("class", "cmp")
    .classed("hl", k => c[k] > e[k])
    .html(k => `<span class="lab">${NAME[k]}</span>
      <span class="track"><span class="fill" style="width:${(c[k] / max) * 100}%"></span>
      <span class="mark" style="left:${(e[k] / max) * 100}%"></span></span>
      <span class="val">${pct(c[k])}</span>`);
}

function renderMix() {
  const feat = state.mix, lad = D.mix[state.lad]?.[feat] ?? {}, eng = D.mix.ENGLAND[feat];
  d3.select("#mix-seg").selectAll("button").data(Object.keys(MIX)).join("button").text(f => MIX[f])
    .attr("aria-pressed", f => f === feat).on("click", (e, f) => { state.mix = f; renderMix(); });
  let cats = Object.keys(eng);
  if (feat === "age_band") cats = Object.keys(AGE).filter(a => cats.includes(a));
  else if (feat === "epc_band") cats = cats.filter(x => x !== "unknown").sort();
  else cats.sort((a, b) => (eng[b] ?? 0) - (eng[a] ?? 0));
  cats = cats.filter(x => (lad[x] ?? 0) >= 0.5 || (eng[x] ?? 0) >= 0.5).slice(0, 7);
  const max = d3.max(cats, x => Math.max(lad[x] ?? 0, eng[x] ?? 0)) * 1.08 || 1;
  d3.select("#mix").selectAll("div.cmp").data(cats, d => d).join("div").attr("class", "cmp")
    .html(x => `<span class="lab">${LABELS[x] ?? x}</span>
      <span class="track"><span class="fill" style="width:${((lad[x] ?? 0) / max) * 100}%"></span>
      <span class="mark" style="left:${((eng[x] ?? 0) / max) * 100}%"></span></span>
      <span class="val">${f1(lad[x] ?? 0)}%</span>`);
}

export function mountAreas(areas, shapes, invalidation) {
  mountRail("areas");
  D = areas; S = shapes;
  const msoas = rowsFromColumns(D.msoas);
  byLad = d3.group(msoas, m => m.lad24cd);
  shapesByLad = new Map();

  const q = new URLSearchParams(location.search).get("council")?.toLowerCase();
  const start = D.councils.find(c => c.lad24cd.toLowerCase() === q || c.lad24nm.toLowerCase() === q)
    ?? D.councils.find(c => c.lad24nm === "Manchester");
  state = {ind: "risk", lad: start.lad24cd, sel: null, hover: null, mix: "age_band"};

  d3.select("#councils").selectAll("option").data(D.councils.map(c => c.lad24nm).sort()).join("option").attr("value", d => d);
  d3.select("#search").on("change", function () {
    const c = D.councils.find(c => c.lad24nm.toLowerCase() === this.value.trim().toLowerCase());
    if (!c) return;
    state.lad = c.lad24cd; state.sel = null; this.value = "";
    history.replaceState(null, "", `?council=${c.lad24cd}`);
    render();
  });
  onResize([document.getElementById("map"), document.getElementById("strip")], render, invalidation);
  render();
}
