---
title: Areas
---

<div class="app">
<nav class="rail" id="rail" aria-label="Sections"></nav>
<div class="main">
<header class="page-head">
  <div class="titles">
    <div class="kicker" id="council-meta">Damp Risk Atlas · Areas</div>
    <h1 id="council-name">Areas</h1>
  </div>
  <div class="seg" role="group" aria-label="Indicator" id="seg"></div>
  <label class="search">
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <span class="sr">Change council</span>
    <input id="search" list="councils" placeholder="Change council" autocomplete="off">
    <datalist id="councils"></datalist>
  </label>
</header>
<section class="bento">
  <article class="card hero" aria-labelledby="map-title">
    <div class="card-head">
      <div><h2 id="map-title"></h2><div class="sub" id="map-sub"></div></div>
    </div>
    <div class="well">
      <div class="map-wrap" id="map">
        <svg role="application" tabindex="0" aria-label="Map of the council's neighbourhoods. Use the left and right arrow keys to step through them, highest first."></svg>
      </div>
      <div class="readout" id="readout" aria-live="polite"></div>
      <div class="map-foot">
        <div><div class="big" id="council-avg"></div><div class="big-cap" id="council-cap"></div></div>
        <div class="hist" id="hist"></div>
      </div>
    </div>
  </article>
  <article class="card key" aria-labelledby="rank-title">
    <div class="card-head">
      <div><h2 id="rank-title"></h2><div class="rank-text" id="rank-text"></div></div>
    </div>
    <div class="strip" id="strip"></div>
    <div class="tiles" id="tiles"></div>
  </article>
  <article class="card watch" aria-labelledby="cmp-title">
    <div class="card-head">
      <div><h2 id="cmp-title">Compared with England</h2><div class="sub">% of social homes · bar: this council · line: England</div></div>
    </div>
    <div class="cmps" id="compare"></div>
  </article>
  <article class="card dep" aria-labelledby="mix-title">
    <div class="card-head">
      <div><h2 id="mix-title">Housing mix</h2><div class="sub">Line: England</div></div>
      <div class="seg sm" role="group" aria-label="Housing feature" id="mix-seg"></div>
    </div>
    <div class="cmps" id="mix"></div>
  </article>
</section>
<div class="foot"><span>Estimated from building characteristics, calibrated to the English Housing Survey. Neighbourhoods are MSOAs; those with fewer than 10 social homes are grey.</span><span>Contains OS data © Crown copyright and database right</span></div>
</div>
</div>

```js
import {mountAreas} from "./components/areas.js";
const areas = await FileAttachment("data/areas.json").json();
const shapes = await FileAttachment("data/msoa_shapes.json").json();
mountAreas(areas, shapes, invalidation);
```
