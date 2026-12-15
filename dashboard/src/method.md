---
title: Method
---

<div class="app">
<nav class="rail" id="rail" aria-label="Sections"></nav>
<div class="main">
<header class="page-head">
  <div class="titles">
    <div class="kicker"><b>Damp Risk Atlas</b> · Social housing in England</div>
    <h1>How it works</h1>
  </div>
</header>
<section class="bento method">
  <article class="card me-a" aria-labelledby="steps-title">
    <h2 id="steps-title">From published survey rates to an estimate for every home</h2>
    <ol class="steps">
      <li class="step"><span class="num">1</span><b>Prepare the records</b><span id="me-homes"></span></li>
      <li class="step"><span class="num">2</span><b>Collect damp rates</b><span>Published survey rates for social homes by age, type, floor area and energy rating. Home-level survey data wasn't available.</span></li>
      <li class="step"><span class="num">3</span><b>Calibrate a model</b><span>A logistic model tuned to match every published rate at once, so overlapping effects aren't counted twice.</span></li>
      <li class="step"><span class="num">4</span><b>Score and group</b><span id="me-score"></span></li>
      <li class="step"><span class="num">5</span><b>Check it</b><span>Hide each set of rates in turn, then predict breakdowns the model never saw: region and deprivation.</span></li>
    </ol>
  </article>
  <article class="card me-b" aria-labelledby="data-title">
    <div class="card-head">
      <div><h2 id="data-title">Data</h2><div class="sub">All open, Open Government Licence v3.0</div></div>
      <span class="pill" id="me-latest"></span>
    </div>
    <dl class="sources">
      <div><dt>English Housing Survey damp tables</dt><dd>DA5101 and DA5102: calibration and checks</dd></div>
      <div><dt>Energy Performance Certificates</dt><dd>The homes being scored</dd></div>
      <div><dt>ONS postcode lookup and boundaries</dt><dd>Placing homes in neighbourhoods; maps</dd></div>
      <div><dt>English Indices of Deprivation 2025</dt><dd>Deprivation context and checks</dd></div>
    </dl>
    <div class="tiles" id="me-stats"></div>
  </article>
  <article class="card me-c" aria-labelledby="perf-title">
    <h2 id="perf-title">Strong on buildings, not on places</h2>
    <div class="sub">Average error in percentage points · line: guessing the national rate everywhere · blue: better than guessing</div>
    <div class="cmps" id="me-perf"></div>
  </article>
  <article class="card me-d" aria-labelledby="lim-title">
    <h2 id="lim-title">Limitations</h2>
    <div class="prose">
      <p><b>A risk indicator, not a diagnosis</b>Occupancy, heating habits, leaks and repairs aren't in the data.</p>
      <p><b>Regional gaps aren't captured</b>For example, the East of England's lower survey rate.</p>
      <p><b>Effects simply add up</b>No interactions, and survey and certificate categories are matched approximately.</p>
      <p><b>Not every home is covered</b>Homes without a certificate are missing, and <span id="me-old"></span> of certificates pre-date 2015.</p>
    </div>
  </article>
</section>
<div class="foot"><span>Contains public sector information licensed under the Open Government Licence v3.0</span><span>Contains OS data © Crown copyright and database right · Royal Mail data © Royal Mail copyright and database right</span></div>
</div>
</div>

```js
import {mountRail, fInt} from "./components/common.js";
const m = await FileAttachment("data/method.json").json();
const v = m.validation, put = (id, text) => { document.getElementById(id).textContent = text; };
mountRail("method");
put("me-homes", `The latest energy certificate for each of ${fInt(m.n_homes)} social homes; 99.98% placed in a neighbourhood.`);
put("me-old", `${m.pct_cert_before_2015}%`);
put("me-latest", `To ${new Date(m.latest_certificate).toLocaleDateString("en-GB", {month: "short", year: "numeric"})}`);
put("me-score", `Every home gets an estimate (average ${m.risk}%), summarised by neighbourhood and council. No address-level results.`);
document.getElementById("me-stats").innerHTML = [
  ["Social homes", `${(m.n_homes / 1e6).toFixed(2)}m`],
  ["Neighbourhoods", fInt(m.n_msoas)],
  ["Councils", m.n_las],
].map(([l, val]) => `<div class="tile"><div class="l">${l}</div><div class="v">${val}</div></div>`).join("");
// Each check: the model's average error (bar) against a baseline that guesses the national rate everywhere (line)
const checks = [["Fit to published rates", v.fit], ["Age hidden", v.leave_out_age], ["Type hidden", v.leave_out_type],
  ["Floor area hidden", v.leave_out_area], ["Energy rating hidden", v.leave_out_eer],
  ["Deprivation, never seen", v.held_out_imd_decile], ["Region, never seen", v.held_out_region]];
const max = Math.max(...checks.map(([, c]) => Math.max(c.mae_pts, c.baseline_mae_pts))) * 1.04;
document.getElementById("me-perf").innerHTML = checks.map(([l, c]) =>
  `<div class="check${c.mae_pts < c.baseline_mae_pts ? " win" : ""}"><span>${l}</span><b>${c.mae_pts.toFixed(1)}</b>
   <span class="track"><span class="fill" style="width:${(c.mae_pts / max) * 100}%"></span><span class="mark" style="left:${(c.baseline_mae_pts / max) * 100}%"></span></span></div>`).join("");
```
