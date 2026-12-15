---
title: Deprivation
---

<div class="app">
<nav class="rail" id="rail" aria-label="Sections"></nav>
<div class="main">
<header class="page-head">
  <div class="titles">
    <div class="kicker"><b>Damp Risk Atlas</b> · Social housing in England</div>
    <h1>Risk rises slightly with deprivation</h1>
  </div>
  <div class="seg" role="group" aria-label="Indicator" id="seg"></div>
</header>
<section class="bento">
  <article class="card dp-a" aria-labelledby="dec-title">
    <div class="card-head">
      <div><h2 id="dec-title"></h2><div class="sub" id="dec-sub"></div></div>
    </div>
    <div class="well"><div class="chart" id="dec-chart"></div></div>
  </article>
  <article class="card dp-b" aria-labelledby="gap-title">
    <h2 id="gap-title"></h2>
    <div class="sub">Most vs least deprived 10% of neighbourhoods</div>
    <div class="share plain" id="gap"></div>
    <p class="share-note" id="gap-note"></p>
  </article>
  <article class="card dp-c" aria-labelledby="sc-title">
    <div class="card-head">
      <div><h2 id="sc-title">Neighbourhoods vary far more than deciles</h2><div class="sub" id="sc-sub"></div></div>
    </div>
    <div class="well"><div class="chart" id="sc-chart"><div class="tip" id="sc-tip"></div></div></div>
  </article>
  <article class="card dp-d" aria-labelledby="share-title">
    <h2 id="share-title"></h2>
    <div class="sub" id="share-sub"></div>
    <div class="share" id="share"></div>
    <p class="share-note" id="share-note"></p>
  </article>
</section>
<div class="foot"><span>Deciles rank England's neighbourhoods (LSOAs) by the Index of Multiple Deprivation 2025. Areas with fewer than 10 social homes are excluded.</span><span>Risk is estimated, calibrated to the English Housing Survey</span></div>
</div>
</div>

```js
import {mountDeprivation} from "./components/deprivation.js";
const data = await FileAttachment("data/deprivation.json").json();
mountDeprivation(data, invalidation);
```
