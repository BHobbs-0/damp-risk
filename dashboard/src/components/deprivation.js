// Deprivation page: indicators across IMD 2025 deciles (average + middle 50% of neighbourhoods),
// headline gap, where the affected homes are, and a scatter of every MSOA with a trend line.
import * as d3 from "npm:d3@7.9.2";
import {C, IND, f1, fInt, indicatorSwitch, mountRail, ms, onResize, pct, rowsFromColumns} from "./common.js";

let D, M, state;

function render() {
  indicatorSwitch("#seg", state.ind, k => { state.ind = k; render(); });
  renderDeciles(); renderGap(); renderShare(); renderScatter();
}

function renderDeciles() {
  const k = state.ind, rows = D.by_decile, el = document.getElementById("dec-chart");
  const w = el.clientWidth, h = el.clientHeight, m = {t: 10, b: 54, l: w < 380 ? 28 : 34};
  const tone = r => r.decile === 1 ? "a" : r.decile === 10 ? "c" : "n";
  const x = d3.scaleBand().domain(rows.map(r => r.decile)).range([m.l, w]).paddingInner(0.28);
  const y = d3.scaleLinear().domain([0, d3.max(rows, r => Math.max(r[k], r[`${k}_q3`]))]).nice().range([h - m.b, m.t]);
  const svg = d3.select(el).selectAll("svg").data([0]).join("svg").attr("viewBox", `0 0 ${w} ${h}`)
    .attr("role", "img").attr("aria-label", `${IND[k].noun} by deprivation decile`);

  svg.selectAll("g.yax").data([0]).join("g").attr("class", "yax")
    .call(g => g.selectAll("line").data(y.ticks(4)).join("line").attr("x1", m.l).attr("x2", w)
      .attr("y1", d => y(d)).attr("y2", d => y(d)).attr("stroke", "rgba(27,29,33,.06)"))
    .call(g => g.selectAll("text").data(y.ticks(4)).join("text").attr("class", "xlab").attr("x", 0)
      .attr("y", d => y(d) + 4).text(d => `${d}%`));

  svg.selectAll("rect.iqr").data(rows, r => r.decile).join("rect").attr("class", "iqr").attr("rx", 10)
    .attr("x", r => x(r.decile)).attr("width", x.bandwidth())
    .attr("fill", r => ({a: "rgba(240,123,43,.24)", c: "rgba(142,155,245,.3)", n: "#FFFFFF"})[tone(r)])
    .attr("stroke", r => tone(r) === "n" ? "rgba(27,29,33,.07)" : "none")
    .transition().duration(ms()).attr("y", r => y(r[`${k}_q3`])).attr("height", r => y(r[`${k}_q1`]) - y(r[`${k}_q3`]));

  const mid = r => x(r.decile) + x.bandwidth() / 2, solid = {a: C.accent, c: C.cool, n: "#858B96"}, ink = {a: C.accentText, c: C.coolText, n: C.text};
  svg.selectAll("rect.mean").data(rows, r => r.decile).join("rect").attr("class", "mean").attr("x", r => x(r.decile)).attr("width", x.bandwidth())
    .attr("height", 4).attr("rx", 2).attr("fill", r => solid[tone(r)]).transition().duration(ms()).attr("y", r => y(r[k]) - 2);
  // Averages are printed under the chart, where they can't be mistaken for the top of the band
  svg.selectAll("text.vlab").data(rows, r => r.decile).join("text").attr("class", "vlab").attr("text-anchor", "middle")
    .attr("x", mid).attr("y", h - m.b + 18).style("font-size", w < 380 ? "10.5px" : null).style("fill", r => ink[tone(r)]).text(r => `${f1(r[k])}${w < 380 ? "" : "%"}`);
  svg.selectAll("text.dx").data(rows, r => r.decile).join("text").attr("class", "dx xlab").attr("text-anchor", "middle")
    .attr("x", mid).attr("y", h - m.b + 34).text(r => r.decile);
  svg.selectAll("text.ends").data([[m.l, "start", "Most deprived"], [w, "end", "Least deprived"]]).join("text").attr("class", "ends xlab")
    .attr("text-anchor", d => d[1]).attr("y", h - 3).attr("x", d => d[0]).text(d => d[2]);
  const first = rows[0][k], last = rows[9][k];
  d3.select("#dec-title").text(`${f1(first)}% in the most deprived areas, ${f1(last)}% in the least`);
  d3.select("#dec-sub").text(`% of social homes ${IND[k].phrase} · line: average · box: middle half of small areas (LSOAs)`);
}

/** Labelled bars: rows of [label, value, highlighted], drawn against `max`. */
const bars = (rows, max, fmt) => rows.map(([l, v, hl]) => `<div class="${hl ? "hl" : ""}"><div class="g"><span>${l}</span><b>${fmt(v)}</b></div>
  <div class="track"><div class="fill" style="width:${(v / max) * 100}%"></div></div></div>`).join("");

function renderGap() {
  const k = state.ind, rows = D.by_decile, first = rows[0], last = rows[9], a = first[k], b = last[k];
  d3.select("#gap-title").text(`${f1(Math.max(a, b) / Math.min(a, b))}× as high in the ${a >= b ? "most" : "least"} deprived areas`);
  d3.select("#gap").html(bars([["Most deprived 10%", a, a >= b], ["Least deprived 10%", b, b > a]], Math.max(a, b) * 1.15, pct));
  d3.select("#gap-note").text(`Areas with similar deprivation still differ: across the middle half of the most deprived neighbourhoods, the figure runs from ${pct(first[`${k}_q1`])} to ${pct(first[`${k}_q3`])}.`);
}

/** Are affected homes concentrated in deprived areas because rates are higher there, or because social homes are? */
function renderShare() {
  const k = state.ind, rows = D.by_decile, share = f => (100 * d3.sum(rows.slice(0, 2), f)) / d3.sum(rows, f);
  const cases = share(r => r.n_homes * r[k]), homes = share(r => r.n_homes), diff = cases - homes, risk = k === "risk";
  d3.select("#share-title").text(`${Math.round(cases)}% of ${risk ? "cases" : "these homes"} are in the most deprived fifth`);
  d3.select("#share-sub").text(`Share of each found in the most deprived 20% of neighbourhoods`);
  d3.select("#share").html(bars([[risk ? "Estimated damp cases" : `Homes ${IND[k].phrase}`, cases, true], ["All social homes", homes]], 100, v => `${Math.round(v)}%`));
  d3.select("#share-note").text(Math.abs(diff) < 3
    ? "Almost the same as their share of all social homes. Cases cluster there mainly because the homes do, not because each home is much riskier."
    : `${diff > 0 ? "More" : "Less"} than their share of all social homes, so the most deprived areas are ${diff > 0 ? "over" : "under"}-represented.`);
}

function renderScatter() {
  const k = state.ind, el = document.getElementById("sc-chart"), w = el.clientWidth, h = el.clientHeight;
  const m = {t: 6, r: 4, b: 22, l: 34};
  const pts = M.filter(d => d[k] != null);
  const x = d3.scaleLinear().domain([d3.max(pts, d => d.imd), 0]).nice().range([m.l, w - m.r]); // most deprived on the left
  const y = d3.scaleLinear().domain([0, d3.quantile(pts.map(d => d[k]).sort(d3.ascending), 0.995)]).nice()
    .range([h - m.b, m.t]).clamp(true);
  const svg = d3.select(el).selectAll("svg").data([0]).join("svg").attr("viewBox", `0 0 ${w} ${h}`)
    .attr("role", "img").attr("aria-label", `Neighbourhoods: deprivation score against ${IND[k].noun}`);

  svg.selectAll("g.grid").data([0]).join("g").attr("class", "grid")
    .call(g => g.selectAll("line").data(y.ticks(4)).join("line").attr("x1", m.l).attr("x2", w - m.r)
      .attr("y1", d => y(d)).attr("y2", d => y(d)).attr("stroke", "rgba(27,29,33,.06)"))
    .call(g => g.selectAll("text").data(y.ticks(4)).join("text").attr("class", "xlab").attr("x", 0)
      .attr("y", d => y(d) + 4).text(d => `${d}%`));
  svg.selectAll("circle.pt").data(pts).join("circle").attr("class", "pt").attr("r", 2)
    .attr("fill", "#6E7582").attr("opacity", .25).attr("cx", d => x(d.imd)).attr("cy", d => y(d[k]));

  // Trend: average within 25 equal-count bins of deprivation score
  const sorted = [...pts].sort((a, b) => b.imd - a.imd), size = Math.ceil(sorted.length / 25);
  const bins = d3.range(0, sorted.length, size).map(i => {
    const b = sorted.slice(i, i + size);
    return {imd: d3.mean(b, d => d.imd), v: d3.sum(b, d => d[k] * d.n_homes) / d3.sum(b, d => d.n_homes)};
  });
  svg.selectAll("path.trend").data([bins]).join("path").attr("class", "trend").attr("fill", "none")
    .attr("stroke", C.accent).attr("stroke-width", 3).attr("stroke-linecap", "round")
    .attr("d", d3.line().x(d => x(d.imd)).y(d => y(d.v)).curve(d3.curveBasis));
  svg.selectAll("text.ax").data([[m.l, "Most deprived", "start"], [w - m.r, "Least deprived", "end"]]).join("text")
    .attr("class", "ax xlab").attr("x", d => d[0]).attr("y", h - 6).attr("text-anchor", d => d[2]).text(d => d[1]);

  // Hover: nearest neighbourhood via Delaunay
  const delaunay = d3.Delaunay.from(pts, d => x(d.imd), d => y(d[k]));
  const tip = d3.select("#sc-tip");
  svg.on("mousemove", e => {
    const [mx, my] = d3.pointer(e), d = pts[delaunay.find(mx, my)];
    svg.selectAll("circle.hl").data([d]).join("circle").attr("class", "hl").attr("r", 5).attr("fill", C.accent)
      .attr("stroke", "#fff").attr("stroke-width", 2).attr("cx", x(d.imd)).attr("cy", y(d[k]));
    tip.style("display", "block").style("left", `${Math.min(x(d.imd) + 12, w - 180)}px`).style("top", `${Math.max(y(d[k]) - 50, 0)}px`)
      .html(`<b>${d.name ?? "Unnamed neighbourhood"}</b><br>${pct(d[k])} · ${fInt(d.n_homes)} homes · IMD score ${f1(d.imd)}`);
  }).on("mouseleave", () => { svg.selectAll("circle.hl").remove(); tip.style("display", "none"); });
  d3.select("#sc-sub").text(`${fInt(pts.length)} neighbourhoods (MSOAs) · line: average · top 0.5% of values drawn at the upper edge`);
}

export function mountDeprivation(data, invalidation) {
  mountRail("deprivation");
  D = data; M = rowsFromColumns(data.msoas);
  state = {ind: "risk"};
  onResize([document.getElementById("dec-chart"), document.getElementById("sc-chart")], render, invalidation);
  render();
}
