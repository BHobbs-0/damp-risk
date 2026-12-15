// Shared constants and building blocks for every dashboard page.
import * as d3 from "npm:d3@7.9.2";

// `phrase` completes "% of social homes …"; `where` titles the maps.
export const IND = {
  risk: { short: "Damp risk", noun: "estimated damp risk", phrase: "estimated to have damp", where: "Where estimated risk is highest" },
  pct_wall_uninsulated: { short: "Uninsulated walls", noun: "uninsulated walls", phrase: "with uninsulated walls", where: "Where uninsulated walls are common" },
  pct_epc_efg: { short: "Rated E–G", noun: "homes rated EPC E–G", phrase: "rated EPC E–G", where: "Where energy ratings are poorest" },
  pct_not_full_glazing: { short: "Poor glazing", noun: "homes without full double glazing", phrase: "without full double glazing", where: "Where glazing is poorest" },
  pct_electric_heating: { short: "Electric heating", noun: "electric heating", phrase: "with electric heating", where: "Where homes are heated by electricity" },
};
export const AGE = { "pre1919": "Pre-1919", "1919-1944": "1919–44", "1945-1964": "1945–64", "1965-1980": "1965–80",
                     "1981-1990": "1981–90", "post1990": "Post-1990" };
export const RAMP = ["#FBE3CF", "#F6C199", "#EE9A5C", "#DB6E2A", "#9F430D"];
export const NO_DATA = "#D3D6DC";
export const C = { text: "#1B1D21", muted: "#5A5F68", accent: "#F07B2B", accentText: "#A94C0C",
                   cool: "#8E9BF5", coolText: "#4553BE", edge: "#9AA0AA", grey: "#BFC4CC" };
export const f1 = d3.format(".1f"), fInt = d3.format(",");
export const pct = v => v == null ? "–" : `${f1(v)}%`;
const ease = d3.easeCubicOut;
let resizing = false;
/** Transition length: none on resize, or when the visitor asks for reduced motion. */
export const ms = (n = 420) => resizing || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : n;

/** Turn {col: [values]} (compact JSON from the Python loaders) back into an array of row objects. */
export function rowsFromColumns(cols) {
  const keys = Object.keys(cols), n = cols[keys[0]].length;
  return Array.from({length: n}, (_, i) => Object.fromEntries(keys.map(k => [k, cols[k][i]])));
}

/** Quantized orange scale, capped at the 98th percentile so one extreme area doesn't wash out the rest. */
export function colourScale(values, cap = 0.98) {
  const v = values.filter(x => x != null).sort(d3.ascending);
  return d3.scaleQuantize().domain([v[0] ?? 0, d3.quantile(v, cap) ?? 1]).range(RAMP);
}

/** Indicator pill switch: renders buttons into `el` and calls onChange(key). */
export function indicatorSwitch(el, current, onChange, keys = Object.keys(IND)) {
  d3.select(el).selectAll("button").data(keys).join("button").attr("type", "button")
    .text(k => IND[k].short)
    .attr("aria-pressed", k => k === current)
    .on("click", (e, k) => onChange(k));
}

/** Left navigation rail, shared by every page. */
const PAGES = [
  ["overview", "./", "Overview", '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>'],
  ["areas", "./areas", "Areas", '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>'],
  ["drivers", "./drivers", "Drivers", '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
  ["deprivation", "./deprivation", "Deprivation", '<path d="M12 3v18M5 7h14M5 7l-3 7a4 4 0 0 0 6 0L5 7zM19 7l-3 7a4 4 0 0 0 6 0l-3-7z"/>'],
  ["method", "./method", "Method", '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>'],
];
export function mountRail(active) {
  const el = document.getElementById("rail");
  if (!el) return;
  el.innerHTML = `<div class="logo" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg></div>`
    + PAGES.map(([key, href, label, icon]) =>
      `<a href="${href}"${key === active ? ' class="on" aria-current="page"' : ""}>`
      + `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`
      + `<span>${label}</span></a>`).join("");
}

/**
 * Map legend that doubles as a chart: a histogram of the areas along the colour scale, with
 * England (dashed) and the selected area (triangle) marked. Bars count areas and start at zero.
 */
export function legendHistogram(el, values, colour, {reference = null, referenceLabel = "England", selected = null, capped = true} = {}) {
  const w = el.clientWidth, h = el.clientHeight, m = {t: 20, b: 21}, [lo, hi] = colour.domain();
  const v = values.filter(d => d != null);
  const svg = d3.select(el).selectAll("svg").data([0]).join("svg").attr("viewBox", `0 0 ${w} ${h}`).attr("role", "img")
    .attr("aria-label", `Colour scale from ${pct(lo)} to ${pct(hi)}, with the number of areas at each level`);
  if (!v.length || hi <= lo) { svg.selectAll("*").remove(); return; }
  const n = 25, step = (hi - lo) / n, x = d3.scaleLinear().domain([lo, hi]).range([0, w]).clamp(true);
  const bins = d3.range(n).map(i => ({i, n: 0, mid: lo + (i + 0.5) * step}));
  v.forEach(d => bins[Math.max(0, Math.min(n - 1, Math.floor((d - lo) / step)))].n++);
  const y = d3.scaleLinear().domain([0, d3.max(bins, b => b.n)]).range([0, h - m.t - m.b - 7]);
  const base = h - m.b - 7;
  svg.selectAll("rect.c").data(bins).join("rect").attr("class", "c").attr("x", b => (b.i * w) / n + 0.75)
    .attr("width", w / n - 1.5).attr("rx", 1.5).attr("fill", b => colour(b.mid))
    .transition().duration(ms()).ease(ease).attr("y", b => base - Math.max(b.n ? 2 : 0, y(b.n))).attr("height", b => Math.max(b.n ? 2 : 0, y(b.n)));
  svg.selectAll("rect.s").data(RAMP).join("rect").attr("class", "s").attr("x", (d, i) => (i * w) / 5).attr("y", base + 2)
    .attr("width", w / 5).attr("height", 4).attr("fill", d => d);
  svg.selectAll("text.end").data([[0, "start", pct(lo)], [w, "end", `${pct(hi)}${capped ? "+" : ""}`]]).join("text").attr("class", "end xlab")
    .attr("x", d => d[0]).attr("y", h - 2).attr("text-anchor", d => d[1]).text(d => d[2]);
  const ref = reference == null ? [] : [reference];
  svg.selectAll("line.ref").data(ref).join("line").attr("class", "ref").attr("y1", 14).attr("y2", base).attr("stroke", C.text)
    .attr("stroke-dasharray", "2 3").attr("x1", d => x(d)).attr("x2", d => x(d));
  svg.selectAll("text.ref").data(ref).join("text").attr("class", "ref xlab").attr("y", 9)
    .attr("x", d => Math.max(44, Math.min(w - 44, x(d)))).attr("text-anchor", "middle").text(d => `${referenceLabel} ${pct(d)}`);
  svg.selectAll("path.mk").data(selected == null ? [] : [selected]).join("path").attr("class", "mk").attr("fill", C.text)
    .attr("stroke", "#fff").attr("stroke-width", 1.5).attr("d", d => `M${x(d)},${base + 1} l-6,10 h12 Z`);
}

/**
 * Soft column bars in the house style: white bars, the highest in orange and
 * the lowest in periwinkle, values labelled on top, and an optional dashed reference line.
 * rows: [{key, label, value}]
 */
export function softBars(el, rows, {reference = null, referenceLabel = "", suffix = "%"} = {}) {
  const w = el.clientWidth, h = el.clientHeight, m = {t: 30, b: 24}, small = w < 380;
  const hi = d3.maxIndex(rows, r => r.value), lo = d3.minIndex(rows, r => r.value);
  const x = d3.scaleBand().domain(rows.map(r => r.key)).range([0, w]).paddingInner(small ? 0.14 : 0.2);
  const y = d3.scaleLinear().domain([0, d3.max(rows, r => r.value) || 1]).range([h - m.b, m.t]);
  const base = h - m.b;
  const svg = d3.select(el).selectAll("svg").data([0]).join("svg").attr("viewBox", `0 0 ${w} ${h}`).attr("role", "img")
    .attr("aria-label", `Column chart. ${rows.map(r => `${r.label}: ${f1(r.value)}${suffix}`).join("; ")}`);
  const defs = svg.selectAll("defs").data([0]).join("defs");
  [["g-n", "#FFFFFF", "#F8F9FB"], ["g-a", "#F58A3E", "#E96F1D"], ["g-c", "#9DA8F8", "#8391F0"]].forEach(([id, a, b]) => {
    const g = defs.selectAll(`#${id}`).data([0]).join("linearGradient").attr("id", id).attr("x1", 0).attr("x2", 0).attr("y1", 0).attr("y2", 1);
    g.selectAll("stop").data([a, b]).join("stop").attr("offset", (d, i) => i).attr("stop-color", d => d);
  });
  const kind = i => i === hi ? "a" : i === lo ? "c" : "n", ink = {a: C.accentText, c: C.coolText, n: C.text};
  const refData = reference == null ? [] : [reference];
  // Draw order: bars, then the reference line, then values (with a halo), so the line never strikes through a number
  svg.selectAll("path.bar").data(rows, r => r.key).join("path").attr("class", (r, i) => `bar k-${kind(i)}`)
    .attr("fill", (r, i) => `url(#g-${kind(i)})`).transition().duration(ms()).ease(ease).attr("d", r => {
      const bx = x(r.key), bw = x.bandwidth(), top = y(r.value), rad = Math.min(9, bw / 3, Math.max(0, base - top));
      return `M${bx},${base} V${top + rad} Q${bx},${top} ${bx + rad},${top} H${bx + bw - rad} Q${bx + bw},${top} ${bx + bw},${top + rad} V${base} Z`;
    });
  svg.selectAll("line.base").data([0]).join("line").attr("class", "base").attr("x1", 0).attr("x2", w).attr("y1", base).attr("y2", base)
    .attr("stroke", "rgba(27,29,33,.16)");
  svg.selectAll("line.avg").data(refData).join("line").attr("class", "avg").attr("x1", 0).attr("x2", w).attr("stroke", C.text)
    .attr("stroke-dasharray", "2 4").attr("opacity", 0.6).attr("y1", d => y(d)).attr("y2", d => y(d));
  svg.selectAll("text.avg").data(refData).join("text").attr("class", "avg xlab").attr("text-anchor", "end").attr("x", w).attr("y", 11)
    .text(`- - ${referenceLabel}`);
  svg.selectAll("text.vlab").data(rows, r => r.key).join("text").attr("class", "vlab halo").attr("text-anchor", "middle")
    .style("fill", (r, i) => ink[kind(i)]).text(r => `${f1(r.value)}${suffix}`)
    .transition().duration(ms()).ease(ease).attr("x", r => x(r.key) + x.bandwidth() / 2).attr("y", r => y(r.value) - 8);
  svg.selectAll("text.cat").data(rows, r => r.key).join("text").attr("class", "cat xlab").attr("text-anchor", "middle")
    .attr("x", r => x(r.key) + x.bandwidth() / 2).attr("y", h - 5).style("font-size", small ? "10px" : null).text(r => r.label);
  return svg;
}

/** Re-render on resize; disconnect when Framework re-runs the cell. */
export function onResize(target, render, invalidation) {
  const redraw = () => { resizing = true; render(); resizing = false; };
  const ro = new ResizeObserver(redraw);
  (Array.isArray(target) ? target : [target]).forEach(t => ro.observe(t));
  document.fonts?.ready.then(redraw);
  invalidation?.then(() => ro.disconnect());
}
