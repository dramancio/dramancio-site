/* Shows the name of the nearest person and highlights that person's links. */
(function () {
  var svg = document.querySelector(".net-svg"), wrap = svg.closest(".mast-wrap");
  var dots = [].slice.call(svg.querySelectorAll("circle")), lines = [].slice.call(svg.querySelectorAll("path")), cur = -1;
  var P = dots.map(function (d) { return [+d.getAttribute("cx"), +d.getAttribute("cy"), +d.getAttribute("r")]; });
  var L = lines.map(function (l) { return l.dataset.l.split(" ").map(Number); });
  var tip = document.createElement("div"); tip.className = "net-tip"; tip.hidden = true; document.body.appendChild(tip);
  /* Points along each line, to keep the label off the lines that are lit. */
  var S = lines.map(function (l) {
    var q = l.getAttribute("d").match(/-?[\d.]+/g).map(Number), r = [];
    for (var t = 0; t <= 1.0001; t += 1 / 48) { var u = 1 - t; if (q.length > 6) { r.push([0, 1].map(function (k) { return u * u * u * q[k] + 3 * u * u * t * q[2 + k] + 3 * u * t * t * q[4 + k] + t * t * t * q[6 + k]; })); continue; } r.push([u * u * q[0] + 2 * u * t * q[2] + t * t * q[4], u * u * q[1] + 2 * u * t * q[3] + t * t * q[5]]); }
    return r;
  });
  /* Puts the label in the nearest free spot: off lit dots, lit lines, the header text and the menu. */
  function place(i, near) {
    var m = svg.getScreenCTM(), k = m.a, w = tip.offsetWidth, h = tip.offsetHeight, box = wrap.getBoundingClientRect(), nav = document.querySelector(".top").getBoundingClientRect();
    var sx = function (x) { return x * k + m.e; }, sy = function (y) { return y * m.d + m.f; };
    var cx = sx(P[i][0]), cy = sy(P[i][1]), own = P[i][2] * k + 7, pts = [], rects = [], spots = [];
    P.forEach(function (p, n) { if (near[n]) pts.push([sx(p[0]), sy(p[1]), p[2] * k + 4, 50]); });
    L.forEach(function (l, n) { if (l[0] === i || l[1] === i) S[n].forEach(function (p) { pts.push([sx(p[0]), sy(p[1]), 3, 1]); }); });
    pts = pts.filter(function (p) { return p[1] > box.top - 9 && p[1] < box.bottom + 9; });
    [].forEach.call(document.querySelectorAll(".mast h1,.mast p,#nav a,.net-cites"), function (e) { var r = e.getBoundingClientRect(); if (r.width) rects.push(r); });
    for (var y = Math.max(4, box.top + 4); y + h <= nav.bottom - 1; y += 6) for (var x = box.left + 8; x + w <= document.documentElement.clientWidth - 8; x += 6) {
      var d = Math.hypot(Math.max(x - cx, 0, cx - x - w), Math.max(y - cy, 0, cy - y - h));
      if (d >= own) spots.push([d, x, y]);
    }
    spots.sort(function (a, b) { return a[0] - b[0]; });
    var best = null, low = Infinity;
    for (var s = 0; s < spots.length && low > 0; s++) {
      var X = spots[s][1], Y = spots[s][2], c = 0;
      rects.forEach(function (r) { if (X < r.right + 6 && X + w > r.left - 6 && Y < r.bottom + 2 && Y + h > r.top - 2) c += 200; });
      for (var n = 0; n < pts.length && c < low; n++) { var p = pts[n]; if (p[0] > X - p[2] && p[0] < X + w + p[2] && p[1] > Y - p[2] && p[1] < Y + h + p[2]) c += p[3]; }
      if (c < low) { low = c; best = spots[s]; }
    }
    if (!best) best = [0, Math.max(8, cx - w / 2), cy + own];
    tip.style.left = best[1] + scrollX + "px"; tip.style.top = best[2] + scrollY + "px";
  }
  /* Papers and citations with each person, counted from the Google Scholar data loaded by the page. */
  /* FULL: authors that Google Scholar hides behind "..." in long lists; newer papers bring them in authors_full. */
  var FULL = {"Clustering algorithms: A comparative approach": ["LF Costa", "FA Rodrigues"], "Principal component analysis: A natural approach to data exploration": ["LF Costa"], "A systematic comparison of supervised classifiers": ["FA Rodrigues", "LF Costa"], "Complex networks analysis of manual and machine translations": ["MGV Nunes"], "Using metrics from complex networks to evaluate machine translation": ["LF Costa"], "Enriching complex networks with word embeddings for detecting mild cognitive impairment from speech transcripts": ["SM Aluisio"], "Representation of texts as complex networks: a mesoscopic approach": ["DR Amancio", "LF Costa"], "AI-assisted tools for scientific review writing: Opportunities and cautions": ["OM Bruno", "ON Oliveira Jr"], "Correlations between climate network and relief data": ["J Kurths"], "Recency predicts bursts in the evolution of author citations": ["S Fortunato"], "Using network analysis and large-language models to obtain a landscape of the literature on dressing materials for wound healing: The predominance of chitosan and other …": ["MCF Oliveira", "M Bardosova", "ON Oliveira Jr"], "Redes complexas no processamento de língua natural do português": ["ON Oliveira Jr"]};
  var data = window.SCHOLAR || {}, pubs = (data.publications || []).map(function (p) { return [(p.authors_full || p.authors).split(",").map(function (a) { return a.trim(); }).concat(FULL[p.title] || []), +p.citations || 0]; });
  /* Joint papers only: theses listed with the student as sole author are left out. */
  var mine = dots.filter(function (d) { return d.dataset.me; })[0].dataset.a.split("|").concat("TTJDR Amancio");
  pubs = pubs.filter(function (p) { return p[0].some(function (x) { return mine.indexOf(x) >= 0; }); });
  var stats = dots.map(function (d) {
    var a = d.dataset.a.split("|"), n = 0, c = 0;
    if (d.dataset.me) return [0, data.metrics ? data.metrics.citations.all : 0];
    pubs.forEach(function (p) { if (p[0].some(function (x) { return a.indexOf(x) >= 0; })) { n++; c += p[1]; } });
    return [n, c];
  });
  var cites = document.createElement("div"); cites.className = "net-cites"; cites.hidden = true; document.querySelector(".top .w").appendChild(cites);
  function count(i) {
    var n = stats[i][0], c = stats[i][1], b = document.createElement("b");
    cites.hidden = !pubs.length; b.textContent = c.toLocaleString("en-US"); cites.textContent = "";
    cites.appendChild(b); cites.appendChild(document.createTextNode((c === 1 ? " citation" : " citations") + (dots[i].dataset.me ? " in total" : n === 1 ? " in the joint paper" : " in joint papers")));
  }
  function show(i) {
    if (i === cur) return; cur = i;
    svg.classList.toggle("on", i >= 0); tip.hidden = i < 0; cites.hidden = true;
    if (i < 0) { dots.forEach(function (d) { d.classList.remove("me"); }); return; }
    var near = {}; near[i] = 1;
    L.forEach(function (l, k) { var on = l[0] === i || l[1] === i; lines[k].classList.toggle("hi", on); if (on) near[l[0]] = near[l[1]] = 1; });
    dots.forEach(function (d, k) { d.classList.toggle("hi", !!near[k]); d.classList.toggle("me", k === i); });
    var n = stats[i][0] || +dots[i].dataset.p; tip.textContent = dots[i].dataset.n;
    if (n) { var s = document.createElement("span"); s.textContent = n + (n === 1 ? " paper together" : " papers together"); tip.appendChild(s); }
    count(i); place(i, near);
  }
  function find(e) {
    if (e.target.closest("h1,p")) return show(-1);
    var m = svg.getScreenCTM(); if (!m) return;
    var x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d, best = -1, gap = 12 / m.a;
    P.forEach(function (q, i) { var d = Math.hypot(q[0] - x, q[1] - y) - q[2]; if (d < gap) { gap = d; best = i; } });
    show(best);
  }
  wrap.addEventListener("pointermove", find); wrap.addEventListener("pointerdown", find);
  wrap.addEventListener("pointerleave", function () { show(-1); }); addEventListener("scroll", function () { show(-1); }, { passive: true });
})();

