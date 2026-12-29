/* Draws the student lists from data/students.js */
(function () {
  var box = document.getElementById("students-list"), data = window.STUDENTS;
  if (!box || !data) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var link = function (url, text) { return /^https:\/\//.test(url || "") ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + text + "</a>" : text; };
  function initials(name) {
    var w = name.split(/\s+/).filter(function (x) { return x[0] !== x[0].toLowerCase() && !/^(j[uú]nior|jr\.?|neto|filho)$/i.test(x); });
    return w.length ? w[0][0] + (w.length > 1 ? w[w.length - 1][0] : "") : "";
  }
  function person(p) {
    var past = p.status === "past", m = p.masters;
    var pic = /^[a-z0-9-]+$/.test(p.photo || "") ? '<img class="st-p" src="assets/students/' + p.photo + '.jpg" alt="" width="72" height="72">'
      : '<span class="st-p" aria-hidden="true">' + esc(initials(p.name)) + "</span>";
    var line = [past ? esc(p.year) : (+p.year > new Date().getFullYear() ? "Starting in " : "Since ") + esc(p.year)];
    if (p.grant) line.push(link(p.grant, "FAPESP fellowship"));
    if (m) line.push(link(m.link, "Master’s " + esc(m.year)));
    if (p.note) line.push(esc(p.note).replace("CAPES Thesis Award", '<a class="st-aw" href="https://www.in.gov.br/en/web/dou/-/edital-resultado-do-premio-capes-de-tese-edicao-2020-280587178" target="_blank" rel="noopener">★ CAPES Thesis Award</a>'));
    return "<li>" + pic + "<div><h4>" + esc(p.name) + "</h4>" + (p.topic ? "<p>" + (past ? link(p.link, esc(p.topic)) : esc(p.topic)) + "</p>" : "") + '<p class="cv-n">' + line.join(" · ") + "</p></div></li>";
  }
  /* Who did the Master’s and the PhD here is also listed among the past Master’s students. */
  var people = data.people.concat(data.people.filter(function (p) { return p.masters && p.masters.topic; }).map(function (p) {
    var m = p.masters; return { status: "past", level: "Master’s", name: p.name, year: m.year, topic: m.topic, link: m.link, note: m.note, photo: p.photo };
  }));
  function groups(status) {
    return ["Postdoc", "PhD", "Master’s", "Undergraduate research"].map(function (level) {
      var l = people.filter(function (p) { return p.status === status && p.level === level; });
      l = l.map(function (p, i) { return [p, i]; }).sort(function (a, b) { return b[0].year - a[0].year || a[1] - b[1]; });
      return l.length ? '<div class="st-g' + (status === "past" ? " st-past st-ph" : "") + '"><h3>' + level + "</h3><ul>" + l.map(function (x) { return person(x[0]); }).join("") + "</ul></div>" : "";
    }).join("");
  }
  box.innerHTML = groups("current") + '<h2 class="st-2">Past students</h2>' + groups("past");
})();
