---
title: Overview
---

<div class="app">
  <nav class="rail" id="rail" aria-label="Sections"></nav>
  <div class="main">
    <header class="page-head">
      <div class="titles">
        <div class="kicker"><b>Damp Risk Atlas</b> · Social housing in England</div>
        <h1>Older homes carry the most risk</h1>
      </div>
      <div class="seg" role="group" aria-label="Indicator" id="seg"></div>
      <label class="search">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <span class="sr">Find a council</span>
        <input id="search" list="councils" placeholder="Find a council" autocomplete="off">
        <datalist id="councils"></datalist>
      </label>
    </header>
    <section class="bento">
      <article class="card hero" aria-labelledby="map-title">
        <div class="card-head">
          <div><h2 id="map-title"></h2><div class="sub">One hexagon per council · select one for details</div></div>
          <a class="pill" id="open-council" href="./areas">Open council <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
        </div>
        <div class="well">
          <div class="map-wrap" id="map">
            <svg role="img" aria-label="Hexagon map of English councils, shaded by the chosen indicator"></svg>
          </div>
          <div class="callout" id="callout" aria-live="polite"></div>
          <div class="map-foot">
            <div><div class="big" id="eng-avg"></div><div class="big-cap" id="eng-cap"></div></div>
            <div class="hist" id="hist"></div>
          </div>
        </div>
      </article>
      <article class="card age" aria-labelledby="age-title">
        <div class="card-head">
          <div><h2 id="age-title"></h2><div class="sub" id="age-sub"></div></div>
          <a class="pill" href="./drivers">Drivers <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
        </div>
        <div class="well"><div class="chart" id="age-chart"></div></div>
      </article>
      <article class="card target" aria-labelledby="target-title">
        <h2 id="target-title">Target homes, not areas</h2>
        <div class="big" id="target-big"></div>
        <p id="target-text"></p>
        <div class="gain" id="gain"></div>
        <div class="note">Model estimate, not inspection results</div>
      </article>
      <article class="card watch" aria-labelledby="watch-title">
        <div class="card-head">
          <div><h2 id="watch-title">Watch list</h2><div class="sub">Highest councils with 500+ social homes · line: England</div></div>
        </div>
        <div class="rows" id="rows"></div>
      </article>
      <article class="card dep" aria-labelledby="dep-title">
        <div class="card-head">
          <div><h2 id="dep-title"></h2><div class="sub" id="dep-sub"></div></div>
          <a class="pill" href="./deprivation">Deprivation <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
        </div>
        <div class="well"><div class="chart" id="dep-chart"></div></div>
      </article>
    </section>
    <div class="foot"><span>Estimated from building characteristics, calibrated to the English Housing Survey. Covers social homes with an energy certificate.</span><span>Open Government Licence v3.0 · Contains OS data © Crown copyright and database right</span></div>
  </div>
</div>

```js
import {mountOverview} from "./components/overview.js";
const data = await FileAttachment("data/overview.json").json();
const hex = await FileAttachment("data/la_hex.json").json();
mountOverview(data, hex, invalidation);
```
