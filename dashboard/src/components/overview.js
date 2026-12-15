// Overview page: hex map hero, construction-age bars, targeting, watch list and deprivation.
// One indicator switch drives every card except targeting; hover, click or search selects a council.
import * as d3 from "npm:d3@7.9.2";
import {AGE, C, IND, NO_DATA, colourScale, f1, fInt, indicatorSwitch, legendHistogram, mountRail, ms, onResize, pct, softBars} from "./common.js";

let state, D, HEX, byCode;

/** Councils big enough to rank, highest first. */
const ranked = () => D.councils.filter(c => c.n_homes >= 500 && c[state.ind] != null).sort((a, b) => b[state.ind] - a[state.ind]);

function render() {
  const k = state.ind, eng = D.england[k];
  if (!state.sel) state.sel = ranked()[0].lad24cd;
  indicatorSwitch("#seg", k, key => { state.ind = key; state.sel = null; render(); });
  d3.select("#map-title").text(IND[k].where);
  d3.select("#eng-avg").html(`${f1(eng)}<small>%</small>`);
  const n = k === "risk" ? D.england.expected_cases : (D.england.n_homes * eng) / 100;
  d3.select("#eng-cap").text(`${IND[k].phrase}: about ${fInt(Math.round(n / 1000) * 1000)} of the ${(D.england.n_homes / 1e6).toFixed(2)}m homes covered`);
  renderMap(); renderAge(); renderWatch(); renderDep();
}

function renderMap() {
  const k = state.ind, wrap = document.getElementById("map"), w = wrap.clientWidth, h = wrap.clientHeight;
  const sel = state.hover || state.sel, c = byCode.get(sel), vals = D.councils.map(d => d[k]), col = colourScale(vals);
  d3.select("#open-council").attr("href", `./areas?council=${sel}`);
  const svg = d3.select(wrap).select("svg").attr("viewBox", `0 0 ${w} ${h}`);
  const proj = d3.geoMercator().fitExtent([[4, 4], [w - 4, h - 4]], HEX), path = d3.geoPath(proj);
  // Push England to the right, which leaves open "sea" at the top left for the callout
  const [tx, ty] = proj.translate(), slack = w - 4 - path.bounds(HEX)[1][0];
  proj.translate([tx + slack, ty]);

  svg.selectAll("path.hex").data(HEX.features, d => d.properties.lad24cd).join("path")
    .attr("class", "hex").classed("sel", d => d.properties.lad24cd === sel)
    .attr("d", path)
    .attr("fill", d => { const v = byCode.get(d.properties.lad24cd)?.[k]; return v == null ? NO_DATA : col(v); })
    .on("mouseenter", (e, d) => { state.hover = d.properties.lad24cd; renderMap(); })
    .on("mouseleave", () => { state.hover = null; renderMap(); })
    .on("click", (e, d) => { state.sel = d.properties.lad24cd; state.hover = null; render(); });
  svg.selectAll("path.hex.sel").raise();

  const list = ranked(), rank = list.findIndex(x => x.lad24cd === sel), delta = c[k] - D.england[k];
  document.getElementById("callout").innerHTML = `<div class="n">${c.lad24nm}</div><div class="r">${c.region_name}</div>
    <div class="v">${pct(c[k])}</div>
    <div class="d ${delta >= 0 ? "up" : "down"}">${c[k] == null ? "Too few homes to show" : `${delta >= 0 ? "+" : "−"}${f1(Math.abs(delta))} pts vs England`}</div>
    <div class="k">${rank >= 0 ? `#${rank + 1} of ${list.length}` : "Not ranked"}<br>${fInt(c.n_homes)} homes</div>`;
  legendHistogram(document.getElementById("hist"), vals, col, {reference: D.england[k], selected: c[k]});
}

function renderAge() {
  const k = state.ind, rows = D.by_age, hi = d3.greatest(rows, r => r[k]), lo = d3.least(rows, r => r[k]);
  d3.select("#age-title").text(`${AGE[hi.age_band]} homes: ${f1(hi[k] / lo[k])}× the ${AGE[lo.age_band].toLowerCase()} rate`);
  d3.select("#age-sub").text(`% of social homes ${IND[k].phrase}, by year built`);
  softBars(document.getElementById("age-chart"), rows.map(r => ({key: r.age_band, label: AGE[r.age_band], value: r[k]})),
    {reference: D.england[k], referenceLabel: `England ${pct(D.england[k])}`});
}

function renderWatch() {
  const k = state.ind, top = ranked().slice(0, 5), eng = D.england[k], max = top[0][k] * 1.04;
  d3.select("#rows").selectAll("button.row").data(top).join("button").attr("type", "button").attr("class", "row")
    .classed("sel", c => c.lad24cd === state.sel).attr("aria-pressed", c => c.lad24cd === state.sel)
    .on("click", (e, c) => { state.sel = c.lad24cd; render(); })
    .html((c, i) => `<span class="rk">${i + 1}</span>
      <span style="min-width:0"><span class="n">${c.lad24nm}<i>${c.region_name}</i></span>
      <span class="track"><span class="fill" style="width:${(c[k] / max) * 100}%"></span><span class="mark" style="left:${(eng / max) * 100}%"></span></span></span>
      <span><span class="v">${pct(c[k])}</span><span class="dd">+${f1(c[k] - eng)} pts</span></span>`);
}

/** How many estimated cases the riskiest homes hold, against ranking areas or picking at random (same number of homes). */
function renderTarget() {
  const t = D.england.targeting;
  d3.select("#target-big").html(`${Math.round(t.homes)}<small>%</small>`);
  d3.select("#target-text").text(`of estimated damp cases are in the riskiest ${t.share_inspected}% of homes.`);
  const rows = [["Riskiest homes first", t.homes, true], ["Riskiest areas first", t.neighbourhoods], ["At random", t.share_inspected]];
  d3.select("#gain").html(`<div>Cases found by inspecting ${t.share_inspected}% of homes</div>` + rows.map(([l, v, hl]) =>
    `<div class="${hl ? "hl" : ""}"><div class="g"><span>${l}</span><b>${Math.round(v)}%</b></div><div class="t"><div class="f" style="width:${(v / 25) * 100}%"></div></div></div>`).join(""));
}

function renderDep() {
  const k = state.ind, rows = D.by_decile, el = document.getElementById("dep-chart"), first = rows[0][k], last = rows[rows.length - 1][k];
  d3.select("#dep-title").text(Math.abs(first - last) < 0.05 ? "Little difference by deprivation"
    : `${first > last ? "Higher" : "Lower"} in deprived areas`);
  d3.select("#dep-sub").text(`% ${IND[k].phrase}, by neighbourhood deprivation`);
  const w = el.clientWidth, h = el.clientHeight, base = h - 20;
  const x = d3.scaleBand().domain(rows.map(r => r.decile)).range([0, w]).paddingInner(0.26);
  const y = d3.scaleLinear().domain([0, d3.max(rows, r => r[k])]).range([base, 18]);
  const svg = d3.select(el).selectAll("svg").data([0]).join("svg").attr("viewBox", `0 0 ${w} ${h}`)
    .attr("role", "img").attr("aria-label", `Column chart by deprivation tenth. ${rows.map(r => `${r.decile}: ${pct(r[k])}`).join("; ")}`);
  const ends = r => r.decile === 1 || r.decile === 10;
  svg.selectAll("rect.d").data(rows, r => r.decile).join("rect").attr("class", "d").attr("rx", 5)
    .attr("x", r => x(r.decile)).attr("width", x.bandwidth())
    .attr("fill", r => r.decile === 1 ? C.accent : r.decile === 10 ? C.cool : C.grey)
    .transition().duration(ms()).attr("y", r => y(r[k])).attr("height", r => base - y(r[k]));
  svg.selectAll("text.v").data(rows, r => r.decile).join("text").attr("class", "v vlab").attr("text-anchor", "middle")
    .style("font-size", "11.5px").style("font-weight", r => ends(r) ? 700 : 500)
    .style("fill", r => r.decile === 1 ? C.accentText : r.decile === 10 ? C.coolText : C.muted)
    .text(r => f1(r[k])).attr("x", r => x(r.decile) + x.bandwidth() / 2).transition().duration(ms()).attr("y", r => y(r[k]) - 6);
  svg.selectAll("text.e").data([[0, "Most deprived 10%", "start"], [w, "Least deprived 10%", "end"]]).join("text").attr("class", "e xlab")
    .attr("x", d => d[0]).attr("y", h - 3).attr("text-anchor", d => d[2]).text(d => d[1]);
}

/** Mount the page onto the markup in index.md. `invalidation` (from Framework) tidies up on reload. */
export function mountOverview(data, hex, invalidation) {
  mountRail("overview");
  D = data; HEX = hex;
  state = {ind: "risk", sel: null, hover: null};
  byCode = new Map(D.councils.map(c => [c.lad24cd, c]));
  d3.select("#councils").selectAll("option").data(D.councils.map(c => c.lad24nm).sort()).join("option").attr("value", d => d);
  d3.select("#search").on("change", function () {
    const c = D.councils.find(c => c.lad24nm.toLowerCase() === this.value.trim().toLowerCase());
    if (c) { state.sel = c.lad24cd; this.value = ""; render(); }
  });
  renderTarget();
  onResize([document.getElementById("map"), document.getElementById("age-chart")], render, invalidation);
  render();
}
