/* Research grants: opens the summaries and keeps the citation totals in step with Google Scholar (data/scholar.js) */
(function () {
  var box = document.getElementById("grants");
  if (!box) return;
  box.addEventListener("click", function (e) {
    var b = e.target.closest(".pub-title");
    if (!b) return;
    var open = b.getAttribute("aria-expanded") === "true";
    b.setAttribute("aria-expanded", String(!open));
    b.parentNode.querySelector(".pub-detail").hidden = open;
  });
  var data = window.SCHOLAR_DATA || window.SCHOLAR, cites = {};
  if (!data || !data.publications) return;
  data.publications.forEach(function (p) {
    var m = /citation_for_view=[^:&]+:([^&]+)/.exec(p.url || "");
    if (m) cites[m[1]] = p.citations || 0;
  });
  box.querySelectorAll("[data-cites]").forEach(function (el) {
    var ids = el.getAttribute("data-cites").split(" "), sum = 0;
    /* A paper missing from the file would make the total wrong: keep the number already on the page. */
    if (!ids.every(function (id) { return id in cites; })) return;
    ids.forEach(function (id) { sum += cites[id]; });
    el.querySelector("b").textContent = sum.toLocaleString("en-US");
    el.querySelector("small").textContent = sum === 1 ? "citation" : "citations";
  });
})();
