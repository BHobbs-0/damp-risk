---
title: Drivers
---

<div class="app">
<nav class="rail" id="rail" aria-label="Sections"></nav>
<div class="main">
<header class="page-head">
  <div class="titles">
    <div class="kicker"><b>Damp Risk Atlas</b> · Social housing in England</div>
    <h1>Old, poorly rated homes are most at risk</h1>
  </div>
  <div class="seg" role="group" aria-label="Indicator" id="seg"></div>
</header>
<section class="bento">
  <article class="card dr-a" aria-labelledby="ehs-title">
    <div class="card-head">
      <div><h2 id="ehs-title">Poor energy ratings go with damp</h2><div class="sub">% of homes where surveyors found damp · English Housing Survey 2023, all tenures</div></div>
    </div>
    <div class="well"><div class="chart" id="ehs-chart"></div></div>
    <div class="big-cap" style="margin-top:12px">For comparison, <b style="color:var(--text)"><span id="ehs-big"></span> of social rented homes</b> had damp in 2024. These are simple comparisons: old homes are often poorly rated too, so the effects overlap.</div>
  </article>
  <article class="card dr-b" aria-labelledby="age-title">
    <div class="card-head">
      <div><h2 id="age-title"></h2><div class="sub" id="age-sub"></div></div>
    </div>
    <div class="well"><div class="chart" id="age-chart"></div></div>
  </article>
  <article class="card dr-c" aria-labelledby="on-title">
    <div class="card-head">
      <div><h2 id="on-title">Oldest vs newest homes</h2><div class="sub">% of social homes in each group</div></div>
    </div>
    <div class="pairs" id="oldnew"></div>
  </article>
  <article class="card dr-d" aria-labelledby="eff-title">
    <div class="card-head">
      <div><h2 id="eff-title">Age and energy rating matter most</h2><div class="sub">Effect on the odds of damp, all else equal · centre line: average category (×1)</div></div>
    </div>
    <div class="effects" id="effects"></div>
  </article>
</section>
<div class="foot"><span>Survey rates: English Housing Survey 2023 to 2024, Drivers and impacts of housing quality; 2024 to 2025 headline report</span><span>Building indicators: EPC register, social rented homes</span></div>
</div>
</div>

```js
import {mountDrivers} from "./components/drivers.js";
const data = await FileAttachment("data/drivers.json").json();
mountDrivers(data, invalidation);
```
