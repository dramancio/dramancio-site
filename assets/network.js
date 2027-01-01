/* Shows the name of the nearest person and highlights that person's links. */
(function () {
  var svg = document.querySelector(".net-svg"), wrap = svg.closest(".collab");
  /* FULL: authors that Google Scholar hides behind "..." in long lists; newer papers bring them in authors_full. */
  var FULL = {"Clustering algorithms: A comparative approach": ["LF Costa", "FA Rodrigues"], "Principal component analysis: A natural approach to data exploration": ["LF Costa"], "A systematic comparison of supervised classifiers": ["FA Rodrigues", "LF Costa"], "Complex networks analysis of manual and machine translations": ["MGV Nunes"], "Using metrics from complex networks to evaluate machine translation": ["LF Costa"], "Enriching complex networks with word embeddings for detecting mild cognitive impairment from speech transcripts": ["SM Aluisio"], "Representation of texts as complex networks: a mesoscopic approach": ["DR Amancio", "LF Costa"], "AI-assisted tools for scientific review writing: Opportunities and cautions": ["OM Bruno", "ON Oliveira Jr"], "Correlations between climate network and relief data": ["J Kurths"], "Recency predicts bursts in the evolution of author citations": ["S Fortunato"], "Using network analysis and large-language models to obtain a landscape of the literature on dressing materials for wound healing: The predominance of chitosan and other …": ["MCF Oliveira", "M Bardosova", "ON Oliveira Jr"], "Redes complexas no processamento de língua natural do português": ["ON Oliveira Jr"]};
  /* Redraws the network from the Google Scholar data loaded by the page: people already drawn stay in place,
     new co-authors get a dot near the people they published with, and lines and sizes follow the papers.
     If anything fails, the drawing that comes with the page is kept. */
  function grow() {
    var pubs = (window.SCHOLAR || {}).publications || [], els = [].slice.call(svg.querySelectorAll("circle"));
    if (!pubs.length) return;
    var MAX_AUTHORS = 15, Z = Math.pow(1.1, .6), alias = Object.create(null), extra = {}, fill = {}, me = 0;
    var N = els.map(function (e, i) {
      var c = e.getAttribute("class"); fill[c] = e.getAttribute("fill"); if (e.dataset.me) me = i;
      e.dataset.a.split("|").forEach(function (a) { if (a !== "TTJDR Amancio") alias[a] = i; });
      return { n: e.dataset.n, g: e.dataset.g, c: c, x: +e.getAttribute("cx"), y: +e.getAttribute("cy"), s: 0 };
    });
    var old = N.length, glued = alias["TJO Toledo Junior"];
    function key(name) {
      var w = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[\s.\-]+/).filter(Boolean);
      while (w.length > 2 && /^(jr|junior|filho|neto)$/i.test(w[w.length - 1])) w.pop();
      var last = (w.pop() || "").toLowerCase();
      return [last, w.filter(function (x) { return !/^(da|de|do|dos|das|e|di|del|van|von)$/.test(x); }).map(function (x) { return x === x.toUpperCase() && x.length <= 4 ? x : x[0]; }).join("").toLowerCase()];
    }
    function same(a, b) { /* same surname and compatible initials, at least two on each side */
      if (a[0] !== b[0] || a[1][0] !== b[1][0] || Math.min(a[1].length, b[1].length) < 2) return false;
      var s = a[1].length <= b[1].length ? a[1] : b[1], l = s === a[1] ? b[1] : a[1], i = 0;
      for (var k = 0; k < l.length; k++) if (l[k] === s[i]) i++;
      return i === s.length;
    }
    var rows = pubs.map(function (p) {
      var out = [];
      (p.authors_full || p.authors || "").split(",").concat(FULL[p.title] || []).forEach(function (a) {
        a = a.trim(); if (!a || /\.\.\.|\u2026/.test(a)) return;
        if (a === "TTJDR Amancio") out.push("TJO Toledo Junior", N[me].n); else out.push(a);
      });
      return { y: +p.year || 0, a: out };
    });
    /* new people: only from joint papers, and not from very long lists */
    var fresh = [], seen = Object.create(null);
    rows.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (r) {
      if (r.a.length > MAX_AUTHORS || !r.a.some(function (a) { return alias[a] === me; })) return;
      r.a.slice().sort().forEach(function (a) {
        if (alias[a] !== undefined || seen[a]) return;
        var k = key(a), hit = N.map(function (p, i) { return i; }).filter(function (i) { return same(k, key(N[i].n)); });
        if (hit.length === 1) { alias[a] = hit[0]; (extra[hit[0]] = extra[hit[0]] || []).push(a); return; }
        seen[a] = 1; alias[a] = N.length; fresh.push(N.length); N.push({ n: a, s: 0 });
      });
    });
    var edge = {}, adj = N.map(function () { return {}; });
    rows.forEach(function (r) {
      var ids = r.a.map(function (a) { return alias[a]; }).filter(function (v, i, l) { return v !== undefined && l.indexOf(v) === i; });
      ids.sort(function (a, b) { return N[a].n < N[b].n ? -1 : 1; });
      ids.forEach(function (a, i) { N[a].s++; ids.slice(i + 1).forEach(function (b) { var k = a + " " + b; edge[k] = (edge[k] || 0) + 1; adj[a][b] = adj[b][a] = edge[k]; }); });
    });
    N.forEach(function (p, i) { p.r = (i === me ? 20 : 4 + 3 * Math.sqrt(Math.max(p.s, 1) - 1)) * Z; });
    var X0 = N[me].x, Y0 = N[me].y;
    /* place new people */
    function put(i, target) {
      var best = null, low = Infinity;
      [12, 7].some(function (gap) {
        for (var y = 0; y <= 550; y += 6) for (var x = 402; x <= 1334; x += 6) {
          var free = Infinity, near = null;
          for (var k = 0; k < N.length; k++) { var o = N[k]; if (o.x === undefined || k === i) continue; var d = Math.hypot(o.x - x, o.y - y) - o.r - N[i].r - (k === me ? 25 : 0); if (d < free) { free = d; near = o; } }
          if (free < gap) continue;
          var c = target ? Math.hypot(target[0] - x, target[1] - y) + (near.g === N[i].g ? 0 : 40) : -Math.min(free, 60) + Math.hypot(x - X0, y - Y0) / 50;
          if (c < low) { low = c; best = [x, y]; }
        }
        return best;
      });
      if (best) { N[i].x = best[0]; N[i].y = best[1]; } else N[i].skip = true;
    }
    var left = fresh.slice();
    while (left.length) {
      var ready = left.filter(function (i) { return Object.keys(adj[i]).some(function (j) { return +j !== me && N[j].x !== undefined; }); });
      var i = ready.length ? ready[0] : left[0], w = {}, g = null; left.splice(left.indexOf(i), 1);
      Object.keys(adj[i]).forEach(function (j) { if (+j === me || N[j].x === undefined) return; w[N[j].g] = (w[N[j].g] || 0) + adj[i][j]; if (g === null || w[N[j].g] > w[g]) g = N[j].g; });
      if (g === null) { N[i].g = "+" + N[i].n; N[i].c = "g6"; put(i, null); continue; }
      var sx = 0, sy = 0, sw = 0;
      Object.keys(adj[i]).forEach(function (j) { if (N[j].g === g && N[j].x !== undefined) { sx += N[j].x * adj[i][j]; sy += N[j].y * adj[i][j]; sw += adj[i][j]; N[i].c = N[j].c; } });
      N[i].g = g; sx /= sw; sy /= sw; var h = Math.hypot(sx - X0, sy - Y0) || 1;
      put(i, [sx + (sx - X0) / h * 40, sy + (sy - Y0) / h * 40]);
    }
    /* lines */
    var mine = [], inter = [], intra = [], f0 = function (v) { return v.toFixed(0); };
    Object.keys(edge).forEach(function (k) {
      var e = k.split(" ").map(Number), a = e[0], b = e[1], t = +(1.6 + 1.1 * Math.sqrt(edge[k] - 1)).toFixed(1);
      if (N[a].skip || N[b].skip) return;
      if (a === me || b === me) mine.push({ a: a, b: b, i: a === me ? b : a, w: t });
      else (N[a].g === N[b].g ? intra : inter).push({ a: a, b: b, w: t, c: N[a].s >= N[b].s ? N[a].c : N[b].c, l: k });
    });
    function line(c, l, d, w, o) { return '<path class="' + c + '" data-l="' + l + '" d="' + d + '" stroke="' + (fill[c] || "#8b9097") + '" stroke-width="' + w.toFixed(1) + '"' + (o || "") + "/>"; }
    function mean(l) { var x = 0, y = 0; l.forEach(function (i) { x += N[i].x; y += N[i].y; }); return [x / l.length, y / l.length]; }
    function by(list, f) { var m = {}, o = []; list.forEach(function (e) { var k = f(e); if (!m[k]) o.push(m[k] = []); m[k].push(e); }); return o; }
    var out = "", T = 2 * Math.PI, turn = function (v) { return (v % T + T) % T; };
    by(mine, function (e) { return N[e.i].g; }).forEach(function (v) {
      v.forEach(function (e) { e.t = Math.atan2(N[e.i].y - Y0, N[e.i].x - X0); }); v.sort(function (a, b) { return a.t - b.t; });
      if (v.length > 1) { var gaps = v.map(function (e, k) { return turn(v[(k + 1) % v.length].t - e.t); }), s = gaps.indexOf(Math.max.apply(null, gaps)) + 1; v = v.slice(s).concat(v.slice(0, s)); }
      var sets = [[v[0]]];
      for (var k = 1; k < v.length; k++) { if (turn(v[k].t - v[k - 1].t) > 38 * Math.PI / 180) sets.push([]); sets[sets.length - 1].push(v[k]); }
      sets.forEach(function (q) {
        var c = mean(q.map(function (e) { return e.i; })), near = Math.min.apply(null, q.map(function (e) { return Math.hypot(N[e.i].x - X0, N[e.i].y - Y0); })), D = Math.hypot(c[0] - X0, c[1] - Y0) || 1;
        var f = Math.min(.8, Math.max(.45, .92 * near / D)), bx = X0 + (c[0] - X0) * f, yb = Y0 + (c[1] - Y0) * f;
        out += '<g class="mine">' + q.map(function (e) { return line("gl", e.a + " " + e.b, "M" + f0(X0) + " " + f0(Y0) + "C" + f0(X0 + (bx - X0) * .6) + " " + f0(Y0 + (yb - Y0) * .6) + " " + f0(bx) + " " + f0(yb) + " " + N[e.i].x + " " + N[e.i].y, 1.2 + (e.w - 1.6) * .8); }).join("") + "</g>";
      });
    });
    inter.forEach(function (e) { if (N[e.a].g > N[e.b].g) { var t = e.a; e.a = e.b; e.b = t; } });
    function split(v, side) {
      var o = mean(v.map(function (e) { return side === "b" ? e.a : e.b; })), at = function (e) { return Math.atan2(N[e[side]].y - o[1], N[e[side]].x - o[0]); }, r;
      v = v.slice().sort(function (p, q) { return at(p) - at(q); }); r = [[v[0]]];
      for (var k = 1; k < v.length; k++) { var p = N[v[k - 1][side]], q = N[v[k][side]]; if (Math.hypot(p.x - q.x, p.y - q.y) > 150) r.push([]); r[r.length - 1].push(v[k]); }
      return r;
    }
    by(inter, function (e) { return N[e.a].g + "|" + N[e.b].g; }).forEach(function (v) { split(v, "b").forEach(function (y) { split(y, "a").forEach(function (q) {
      var A = mean(q.map(function (e) { return e.a; })), B = mean(q.map(function (e) { return e.b; })), dx = B[0] - A[0], dy = B[1] - A[1], D = Math.hypot(dx, dy) || 1;
      var s = Math.max(0, Math.min(1, ((X0 - A[0]) * dx + (Y0 - A[1]) * dy) / D / D)), off = ((X0 - A[0]) * dy - (Y0 - A[1]) * dx) / D, push = s > .08 && s < .92 && Math.abs(off) < 48 ? (48 - Math.abs(off)) * 1.5 * (off >= 0 ? 1 : -1) : 0;
      var c = [.32, .68].map(function (f) { return f0(A[0] + dx * f - dy / D * push) + " " + f0(A[1] + dy * f + dx / D * push); }).join(" ");
      out += '<g class="mix">' + q.map(function (e) { return line(e.c, e.l, "M" + N[e.a].x + " " + N[e.a].y + "C" + c + " " + N[e.b].x + " " + N[e.b].y, (1.3 + (e.w - 1.6) * .85) * .8); }).join("") + "</g>";
    }); }); });
    intra.sort(function (a, b) { return a.w - b.w; }).forEach(function (e) {
      var a = N[e.a], b = N[e.b];
      out += line(e.c, e.l, "M" + a.x + " " + a.y + "Q" + f0((a.x + b.x) / 2 - (b.y - a.y) * .13) + " " + f0((a.y + b.y) / 2 + (b.x - a.x) * .13) + " " + b.x + " " + b.y, e.w, ' opacity="0.6"');
    });
    /* a skipped person would shift the numbering of the dots: keep them last */
    if (/NaN|undefined/.test(out)) throw new Error("network");
    var dotsG = els[0].parentNode, linesG = svg.querySelector("path").closest('g[fill="none"]'), NS = "http://www.w3.org/2000/svg";
    var born = fresh.map(function (i) {
      var c = document.createElementNS(NS, "circle"), p = N[i];
      c.setAttribute("class", p.c || "g6"); c.setAttribute("cx", p.skip ? -999 : p.x); c.setAttribute("cy", p.skip ? -999 : p.y); c.setAttribute("r", p.skip ? 0 : p.r.toFixed(1)); c.setAttribute("fill", fill[p.c] || "#8d949c");
      c.dataset.n = p.n; c.dataset.a = [p.n].concat(extra[i] || []).join("|"); c.dataset.p = adj[i][me] || 0; c.dataset.g = p.g; return c;
    });
    linesG.innerHTML = out;
    els.forEach(function (e, i) { e.setAttribute("r", N[i].r.toFixed(1)); if (extra[i]) e.dataset.a += "|" + extra[i].join("|"); });
    born.forEach(function (c) { dotsG.appendChild(c); });
  }
  try { grow(); } catch (e) { if (window.console) console.warn("Network kept as published:", e); }
  var dots = [].slice.call(svg.querySelectorAll("circle")), lines = [].slice.call(svg.querySelectorAll("path")), cur = -1;
  /* Solid disc in the background colour under each dot: lines do not show through dots that are dimmed. */
  var back = document.createElementNS("http://www.w3.org/2000/svg", "g"); back.setAttribute("class", "back");
  dots.forEach(function (d) { var c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); ["cx", "cy", "r"].forEach(function (k) { c.setAttribute(k, d.getAttribute(k)); }); back.appendChild(c); });
  dots[0].parentNode.parentNode.insertBefore(back, dots[0].parentNode);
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
    var m = svg.getScreenCTM(), k = m.a, w = tip.offsetWidth, h = tip.offsetHeight, box = wrap.getBoundingClientRect();
    var sx = function (x) { return x * k + m.e; }, sy = function (y) { return y * m.d + m.f; };
    var cx = sx(P[i][0]), cy = sy(P[i][1]), own = P[i][2] * k + 7, pts = [], rects = [], spots = [];
    P.forEach(function (p, n) { if (near[n]) pts.push([sx(p[0]), sy(p[1]), p[2] * k + 4, 50]); });
    L.forEach(function (l, n) { if (l[0] === i || l[1] === i) S[n].forEach(function (p) { pts.push([sx(p[0]), sy(p[1]), 3, 1]); }); });
    pts = pts.filter(function (p) { return p[1] > box.top - 9 && p[1] < box.bottom + 9; });
    [].forEach.call(document.querySelectorAll(".co-t h2,.co-t p,.co-p"), function (e) { var r = e.getBoundingClientRect(); if (r.width) rects.push(r); });
    for (var y = Math.max(4, box.top + 4); y + h <= box.bottom - 4; y += 6) for (var x = box.left + 8; x + w <= document.documentElement.clientWidth - 8; x += 6) {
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
  /* Papers with each person, counted from the Google Scholar data loaded by the page. */
  var data = window.SCHOLAR || {}, pubs = (data.publications || []).map(function (p) { return [(p.authors_full || p.authors || "").split(",").map(function (a) { return a.trim(); }).concat(FULL[p.title] || []), +p.citations || 0, p.title, p.url]; });
  /* Joint papers only: theses listed with the student as sole author are left out. */
  var mine = dots.filter(function (d) { return d.dataset.me; })[0].dataset.a.split("|").concat("TTJDR Amancio");
  pubs = pubs.filter(function (p) { return p[0].some(function (x) { return mine.indexOf(x) >= 0; }); });
  /* Joint papers, citations and h-index with each person (for the site owner: totals of the profile). */
  function hindex(l) { l = l.slice().sort(function (a, b) { return b - a; }); var h = 0; while (h < l.length && l[h] > h) h++; return h; }
  var stats = dots.map(function (d) {
    var a = d.dataset.a.split("|"), l = pubs.filter(function (p) { return p[0].some(function (x) { return a.indexOf(x) >= 0; }); }), m = data.metrics;
    if (d.dataset.me) return { n: (data.publications || []).length, c: m ? m.citations.all : 0, h: m ? m.h_index.all : 0, l: [] };
    return { n: l.length, c: l.reduce(function (s, p) { return s + p[1]; }, 0), h: hindex(l.map(function (p) { return p[1]; })), l: l };
  });
  /* Read by scripts/write_collaborations.py, which updates the texts when the joint papers change. */
  window.NETWORK = dots.map(function (d, i) { return { n: d.dataset.n, me: d.dataset.me, p: stats[i].l.map(function (p) { return p[3]; }) }; }).filter(function (d) { return !d.me; });
  /* Panel: numbers and a text about the collaboration (assets/collaborations.js, or data/collaborations-auto.js when it was
     updated later); without a text, the most cited joint papers. */
  var panel = wrap.querySelector(".co-p"), TEXTS = window.COLLABORATIONS || {}, NEWER = window.COLLABORATIONS_AUTO || {};
  Object.keys(NEWER).forEach(function (k) { var v = NEWER[k]; if (v.s && v.w) TEXTS[k] = { n: v.n || (TEXTS[k] || {}).n, s: v.s, w: v.w }; });
  function el(tag, text, cls) { var e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; }
  function fillPanel(i) {
    var s = stats[i], own = dots[i].dataset.me, text = TEXTS[dots[i].dataset.n], dl = document.createElement("dl");
    panel.textContent = ""; panel.appendChild(el("h3", own ? "Diego Raphael Amancio" : text && text.n || dots[i].dataset.n));
    [[s.n, own ? "papers" : s.n === 1 ? "joint paper" : "joint papers"], [s.c, own ? "citations" : s.c === 1 ? "joint citation" : "joint citations"], [s.h, own ? "h-index" : "joint h-index"]].forEach(function (v) {
      var g = document.createElement("div"); g.appendChild(el("dt", v[1])); g.appendChild(el("dd", v[0].toLocaleString("en-US"))); dl.appendChild(g);
    });
    if (pubs.length) panel.appendChild(dl);
    if (own) return;
    if (text) {
      panel.appendChild(el("p", text.s)); var why = el("p", " " + text.w, "pub-why"); why.insertBefore(el("strong", "Why it matters."), why.firstChild); panel.appendChild(why); return;
    }
    var top = s.l.slice().sort(function (a, b) { return b[1] - a[1]; }).slice(0, 2).map(function (p) { return "\u201c" + p[2] + "\u201d"; });
    if (top.length) panel.appendChild(el("p", (s.n > 2 ? "Joint papers include " : s.n > 1 ? "Joint papers: " : "Joint paper: ") + top.join(" and ") + "."));
  }
  /* before anyone is chosen, the panel shows the co-author with the highest joint h-index (ties: more joint papers, then citations) */
  if (pubs.length) fillPanel(stats.reduce(function (b, s, i) { return !dots[i].dataset.me && (b < 0 || (s.h - stats[b].h || s.n - stats[b].n || s.c - stats[b].c) > 0) ? i : b; }, -1));
  function show(i) {
    if (i === cur) return; cur = i;
    svg.classList.toggle("on", i >= 0); tip.hidden = i < 0;
    if (i < 0) { dots.forEach(function (d) { d.classList.remove("me"); }); return; }
    var near = {}; near[i] = 1;
    L.forEach(function (l, k) { var on = l[0] === i || l[1] === i; lines[k].classList.toggle("hi", on); if (on) near[l[0]] = near[l[1]] = 1; });
    dots.forEach(function (d, k) { d.classList.toggle("hi", !!near[k]); d.classList.toggle("me", k === i); });
    tip.textContent = dots[i].dataset.n;
    fillPanel(i); place(i, near);
  }
  var touch = false; /* on touch screens the choice stays while the page scrolls, so the text can be read */
  function find(e) {
    touch = e.pointerType === "touch"; if (e.target.closest(".co-p")) return; if (e.target.closest("h2,p,.co-c")) return show(-1);
    var m = svg.getScreenCTM(); if (!m) return;
    var x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d, best = -1, gap = 12 / m.a;
    P.forEach(function (q, i) { var d = Math.hypot(q[0] - x, q[1] - y) - q[2]; if (d < gap) { gap = d; best = i; } });
    show(best);
  }
  wrap.addEventListener("pointermove", find); wrap.addEventListener("pointerdown", find);
  wrap.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") show(-1); }); addEventListener("scroll", function () { if (!touch) show(-1); }, { passive: true });
  /* Colours chosen by the visitor, kept in this browser. */
  var root = document.documentElement, picks = [].slice.call(wrap.querySelectorAll(".co-c button"));
  function mark() { picks.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.c === root.getAttribute("data-net"))); }); }
  mark();
  picks.forEach(function (b) {
    b.addEventListener("click", function () { root.setAttribute("data-net", b.dataset.c); mark(); try { localStorage.setItem("net-pick", root.getAttribute("data-day") + ":" + b.dataset.c); } catch (e) {} });
  });
})();

