/* Guides page: search, filter by date, and sort. Reads the cards already on the page, so a new guide only needs its card. */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var box = $("guides"), find = $("find"), q = $("f-q"), date = $("f-date"), sort = $("f-sort");
  if (!box || !find) return;
  var clean = function (t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " "); };
  var cards = Array.prototype.map.call(box.querySelectorAll(".gd-card"), function (c) {
    return { el: c, day: c.dataset.date, text: clean(c.textContent + " " + (c.dataset.words || "")) };
  });
  var show = function () {
    var words = clean(q.value).trim().split(" ").filter(Boolean), days = +date.value, n = 0;
    var from = days ? new Date(Date.now() - days * 864e5).toISOString().slice(0, 10) : "";
    cards.sort(function (a, b) { return (sort.value === "old" ? 1 : -1) * a.day.localeCompare(b.day); });
    cards.forEach(function (c) {
      var ok = c.day >= from && words.every(function (w) { return c.text.indexOf(w) > -1; });
      c.el.hidden = !ok; if (ok) n++;
      box.appendChild(c.el);
    });
    $("f-none").hidden = n > 0;
    $("f-count").textContent = n + (n === 1 ? " guide" : " guides");
  };
  find.hidden = false;
  find.addEventListener("submit", function (e) { e.preventDefault(); });
  q.addEventListener("input", show); date.addEventListener("change", show); sort.addEventListener("change", show);
  $("f-clear").addEventListener("click", function () { q.value = ""; date.value = "0"; show(); q.focus(); });
  show();
})();
