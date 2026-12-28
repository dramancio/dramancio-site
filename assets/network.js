/* Shows the name of the nearest person and highlights that person's links. */
(function () {
  var svg = document.querySelector(".net-svg"), wrap = svg.closest(".mast-wrap");
  var dots = [].slice.call(svg.querySelectorAll("circle")), lines = [].slice.call(svg.querySelectorAll("path")), cur = -1;
  var P = dots.map(function (d) { return [+d.getAttribute("cx"), +d.getAttribute("cy"), +d.getAttribute("r")]; });
  var L = lines.map(function (l) { return l.dataset.l.split(" ").map(Number); });
  var tip = document.createElement("div"); tip.className = "net-tip"; tip.hidden = true; document.body.appendChild(tip);
  function show(i) {
    if (i === cur) return; cur = i;
    svg.classList.toggle("on", i >= 0); tip.hidden = i < 0;
    if (i < 0) return;
    var near = {}; near[i] = 1;
    L.forEach(function (l, k) { var on = l[0] === i || l[1] === i; lines[k].classList.toggle("hi", on); if (on) near[l[0]] = near[l[1]] = 1; });
    dots.forEach(function (d, k) { d.classList.toggle("hi", !!near[k]); });
    var n = +dots[i].dataset.p; tip.textContent = dots[i].dataset.n;
    if (n) { var s = document.createElement("span"); s.textContent = n + (n === 1 ? " paper together" : " papers together"); tip.appendChild(s); }
    var b = dots[i].getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, top = b.top - h - 8;
    if (top < 4) top = b.bottom + 8;
    tip.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, b.left + b.width / 2 - w / 2)) + scrollX + "px";
    tip.style.top = top + scrollY + "px";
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

