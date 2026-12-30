/* Compact name in the menu bar after the header scrolls away, and highlight of the current section. */
(function () {
  var hero = document.querySelector("[data-hero]");
  if (hero && "IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { document.body.classList.toggle("past-hero", !e[0].isIntersecting); }).observe(hero);
  }
  var links = [].slice.call(document.querySelectorAll("#nav a")), current = "";
  var targets = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  var picked = -1;
  links.forEach(function (a, i) { a.addEventListener("click", function () { picked = i; setTimeout(spy, 0); }); });
  ["wheel", "touchmove", "keydown"].forEach(function (n) { addEventListener(n, function () { picked = -1; }, { passive: true }); });
  function spy() {
    var best = null;
    targets.forEach(function (t, i) {
      if (t.closest("aside")) return;
      var top = t.getBoundingClientRect().top;
      if (top < innerHeight * 0.35 && (!best || top >= best.top)) best = { top: top, i: i };
    });
    /* at the end of the page the last sections cannot reach the top: the one that was clicked is current, or the last one */
    if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) best = { i: picked < 0 ? links.length - 1 : picked };
    current = best ? targets[best.i].id : "";
    links.forEach(function (a, i) { if (best && best.i === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  }
  addEventListener("scroll", spy, { passive: true }); addEventListener("load", spy); spy();
})();
