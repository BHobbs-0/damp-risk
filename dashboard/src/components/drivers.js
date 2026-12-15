// Drivers page: published survey damp rates by building characteristic, EPC indicators by
// construction age, oldest vs newest homes, and the fitted model's effects.
import * as d3 from "npm:d3@7.9.2";
import {AGE, C, IND, f1, indicatorSwitch, mountRail, onResize, pct, softBars} from "./common.js";

let D, state;

function render() {
  indicatorSwitch("#seg", state.ind, k => { state.ind = k; render(); });
  renderEhs(); renderAge(); renderOldNew(); renderEffects();
}

/** Diverging bars on a log scale around 1x: right/orange raises the odds, left/periwinkle lowers them. */
function renderEffects() {
  const rows = D.effects.slice(0, 7), lim = Math.log(2.5);
  const pos = r => 50 + (Math.max(-lim, Math.min(lim, Math.log(r.odds_ratio))) / lim) * 50;
  d3.select("#effects").selectAll("div.eff").data(rows).join("div").attr("class", "eff")
    .classed("up", r => r.odds_ratio > 1)
    .html(r => {
      const p = pos(r), left = Math.min(50, p), width = Math.abs(p - 50);
      return `<span class="lab"><b>${r.feature}</b> ${r.category}</span>
        <span class="track"><span class="mid"></span><span class="fill" style="left:${left}%;width:${width}%"></span></span>
        <span class="val">×${r.odds_ratio.toFixed(2)}</span>`;
    });
}

function renderEhs() {
  const el = document.getElementById("ehs-chart"), w = el.clientWidth, h = el.clientHeight;
  const rows = D.ehs.flatMap(g => {
    const worst = d3.max(g.items, d => d[1]);
    return [{type: "group", label: g.group}, ...g.items.map(([label, v]) => ({type: "bar", label, v, worst: v === worst}))];
  });
  const rowH = h / rows.length, labelW = Math.min(130, w * 0.36), bh = Math.min(20, rowH * 0.6), mid = rowH / 2;
  const x = d3.scaleLinear().domain([0, 12]).range([labelW, w - 44]);
  const svg = d3.select(el).selectAll("svg").data([0]).join("svg").attr("viewBox", `0 0 ${w} ${h}`).attr("role", "img")
    .attr("aria-label", `Damp rate by building characteristic. ${D.ehs.map(g => `${g.group}: ${g.items.map(([l, v]) => `${l} ${v}%`).join(", ")}`).join("; ")}`);
  const g = svg.selectAll("g.r").data(rows).join(enter => {
    const g = enter.append("g").attr("class", "r");
    g.append("text").attr("class", "lab").attr("dominant-baseline", "central");
    g.append("rect").attr("class", "b"); g.append("text").attr("class", "val vlab").attr("dominant-baseline", "central");
    return g;
  }).attr("transform", (d, i) => `translate(0,${i * rowH})`);
  g.select("text.lab").attr("y", d => d.type === "group" ? rowH * 0.62 : mid)
    .attr("font-size", d => d.type === "group" ? 14 : 12.5).attr("font-weight", d => d.type === "group" ? 650 : 500)
    .attr("fill", d => d.type === "group" ? C.text : C.muted).text(d => d.label);
  g.select("rect.b").attr("x", labelW).attr("y", mid - bh / 2).attr("height", bh).attr("rx", 6)
    .attr("fill", d => d.worst ? C.accent : C.grey).attr("width", d => d.type === "bar" ? x(d.v) - labelW : 0);
  g.select("text.val").attr("x", d => d.type === "bar" ? x(d.v) + 9 : 0).attr("y", mid)
    .style("fill", d => d.worst ? C.accentText : C.text).text(d => d.type === "bar" ? `${d.v}%` : "");
}

function renderAge() {
  const k = state.ind, rows = D.by_age, eng = D.england[k], hi = d3.greatest(rows, r => r[k]), lo = d3.least(rows, r => r[k]);
  d3.select("#age-title").text(`${AGE[hi.age_band]} homes: ${f1(hi[k] / lo[k])}× the ${AGE[lo.age_band].toLowerCase()} rate`);
  d3.select("#age-sub").text(`% of social homes ${IND[k].phrase}, by year built`);
  softBars(document.getElementById("age-chart"), rows.map(r => ({key: r.age_band, label: AGE[r.age_band], value: r[k]})),
    {reference: eng, referenceLabel: `England ${pct(eng)}`});
}

/** Both values and their ratio: bars on one shared scale let uninsulated walls (74%) squash everything else. */
function renderOldNew() {
  const old = D.by_age.find(r => r.age_band === "pre1919"), neu = D.by_age.find(r => r.age_band === "post1990");
  d3.select("#oldnew").html(`<div class="pair"><span></span><span>Pre-1919</span><span>Post-1990</span><span>Ratio</span></div>`
    + Object.keys(IND).map(k => {
      const x = old[k] / neu[k];
      return `<div class="pair"><span>${IND[k].short}</span><b>${pct(old[k])}</b><span>${pct(neu[k])}</span><span class="x${x < 1 ? " lo" : ""}">${x >= 10 ? Math.round(x) : f1(x)}×</span></div>`;
    }).join(""));
}

export function mountDrivers(data, invalidation) {
  mountRail("drivers");
  D = data;
  state = {ind: "risk"};
  d3.select("#ehs-big").text(`${D.ehs_social_2024}%`);
  onResize([document.getElementById("ehs-chart"), document.getElementById("age-chart")], render, invalidation);
  render();
}
