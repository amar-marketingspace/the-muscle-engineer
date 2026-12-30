/* Guide pages: the calculators, the form that opens the rest of a guide, and the weekly tracker.
   Leads go to the same Google Sheet and email as the enquiry form. The Goal column shows which guide it was. */
(function () {
  "use strict";
  var API = "https://script.google.com/macros/s/AKfycbxtUdfBgB8wZebd5P0v8FMzgWEiKFYuSC-GOv9mgTUI8yyUeDfpnomFXS78vh_pg1TxSQ/exec";
  var WA = "https://wa.me/919788966664", MEM = "tme-reader";
  var $ = function (i) { return document.getElementById(i); };
  var load = function (k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  var save = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var gate = $("gate"), form = $("gg"), rest = $("rest");
  if (!gate || !form || !rest) return;
  var guide = gate.dataset.guide;

  /* step 1: protein */
  var kg = $("kg");
  if (kg) kg.addEventListener("input", function () {
    var w = parseFloat(kg.value), out = $("kg-out");
    if (!(w >= 35 && w <= 200)) { out.textContent = kg.value ? "Enter a weight between 35 and 200 kg." : "Type your weight to see your daily number."; return; }
    var lo = Math.round(w * 1.6), hi = Math.round(w * 2), b = document.createElement("b");
    b.textContent = lo + " to " + hi + " g a day";
    out.replaceChildren(b, "Over four meals, that is about " + Math.round(lo / 4) + " to " + Math.round(hi / 4) + " g each time.");
  });

  /* the steps that arrive after the form */
  var DAYS = ["M", "T", "W", "T", "F", "S", "S"], NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  var ROWS = [["Protein", 7], ["Strength", 3], ["Steps", 7], ["Sleep", 7]];
  var setUp = function () {
    var wake = $("wake"), bed = function () {
      if (!wake.value) return;
      var p = wake.value.split(":"), m = (+p[0] * 60 + +p[1] - 480 + 1440) % 1440, h = Math.floor(m / 60), b = document.createElement("b");
      b.textContent = "Asleep by " + (h % 12 || 12) + ":" + String(m % 60).padStart(2, "0") + (h < 12 ? " AM" : " PM");
      $("wake-out").replaceChildren(b, "That gives you 8 hours.");
    };
    if (wake) { wake.addEventListener("input", bed); bed(); }
    var week = $("week"); if (!week) return;
    var key = "tme-week-" + guide, on = load(key);
    var html = "<span></span>" + DAYS.map(function (d) { return "<span>" + d + "</span>"; }).join("");
    ROWS.forEach(function (r, i) {
      html += '<span class="n">' + r[0] + "</span>" + NAMES.map(function (d, j) {
        return '<label><input type="checkbox" data-k="' + i + "-" + j + '" aria-label="' + r[0] + ", " + d + '"' + (on[i + "-" + j] ? " checked" : "") + " /></label>";
      }).join("");
    });
    week.innerHTML = html;
    var count = function () {
      var t = 0, low = null, worst = 2;
      ROWS.forEach(function (r, i) {
        var n = 0; for (var j = 0; j < 7; j++) if (on[i + "-" + j]) n++;
        n = Math.min(n, r[1]); t += n; if (n / r[1] < worst) { worst = n / r[1]; low = r[0]; }
      });
      var b = document.createElement("b"); b.textContent = t + " of 24.";
      $("score").replaceChildren(b, t === 0 ? " Three strength days count as full marks." : t === 24 ? " A full week. Do it again." : " Work on " + low.toLowerCase() + " first.");
      $("wa").href = WA + "?text=" + encodeURIComponent("Hi Coach Amar, I did the " + guide + ". My score this week is " + t + " of 24." + (t && t < 24 ? " My lowest was " + low.toLowerCase() + "." : ""));
    };
    week.addEventListener("change", function (e) { on[e.target.dataset.k] = e.target.checked ? 1 : 0; save(key, on); count(); });
    $("reset").addEventListener("click", function () { on = {}; save(key, on); week.querySelectorAll("input").forEach(function (x) { x.checked = false; }); count(); });
    count();
  };
  var open = function (move) {
    return fetch("more.html").then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }).then(function (t) {
      rest.innerHTML = t; document.body.classList.add("gd-open"); setUp();
      if (move) { rest.focus({ preventScroll: true }); rest.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }
    });
  };

  /* where the reader came from: the tracked link, or the site that sent them */
  var q = new URLSearchParams(location.search), ref = "";
  try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
  var from = ["source", "medium", "campaign", "content"].map(function (k) { return (q.get("utm_" + k) || "").replace(/[^\w .-]/g, "").slice(0, 60); }).filter(Boolean).join(" / ") || (ref && ref !== location.hostname ? ref : "direct");

  var name = $("gg-name"), email = $("gg-email"), code = $("gg-code"), phone = $("gg-phone"), err = $("gg-err"), btn = $("gg-go");
  [name, email, phone].forEach(function (f) { f.addEventListener("input", function () { f.classList.remove("bad"); f.removeAttribute("aria-invalid"); err.textContent = ""; }); });
  code.addEventListener("change", function () { phone.placeholder = code.value ? "" : "With country code"; });

  form.addEventListener("submit", function (e) {
    e.preventDefault(); if (btn.disabled) return;
    var n = phone.value.replace(/\D/g, ""), india = code.value === "91", bad = [];
    if (india) n = n.replace(/^(0|91)(?=\d{10}$)/, "");
    if (name.value.trim().length < 2 || /^[=+\-@]/.test(name.value.trim())) bad.push([name, "Please enter your name."]);
    if (!/^[^\s@=+\-][^\s@]*@[^\s@]+\.[a-z]{2,}$/i.test(email.value.trim())) bad.push([email, "Please check your email address."]);
    if (india ? !/^[6-9]\d{9}$/.test(n) : n.length < 7 || n.length > 15) bad.push([phone, india ? "Please enter a 10-digit WhatsApp number." : "Please check your WhatsApp number."]);
    if (bad.length) { bad.forEach(function (x) { x[0].classList.add("bad"); x[0].setAttribute("aria-invalid", "true"); }); err.textContent = bad.length > 1 ? "Please check the fields marked in red." : bad[0][1]; bad[0][0].focus(); return; }
    var was = btn.innerHTML; btn.disabled = true; btn.textContent = "Opening\u2026"; err.textContent = "";
    var d = new FormData();
    d.append("name", name.value.trim()); d.append("email", email.value.trim());
    d.append("whatsapp", india ? n : code.value + n); /* no plus sign: a sheet reads it as a formula */
    d.append("goal", "Guide: " + guide); d.append("message", "Opened a guide. Came from: " + from); d.append("company", $("gg-co").value);
    d.append("guide", guide); d.append("from", from); /* used by the guide sheet, google-apps-script/Guides.gs */
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 30000);
    fetch(API, { method: "POST", body: d, signal: stop.signal }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (r) {
        if (r.result !== "success") throw new Error("Script error");
        save(MEM, { ok: 1 });
        window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: "guide_form_success", guide: guide });
        return open(true);
      }).catch(function () {
        btn.disabled = false; btn.innerHTML = was;
        var a = document.createElement("a"); a.href = WA + "?text=" + encodeURIComponent("Hi, please send me the " + guide + "."); a.textContent = "message us on WhatsApp";
        err.replaceChildren("That didn\u2019t work. Please try again, or ", a, ".");
      }).finally(function () { clearTimeout(timer); });
  });

  if (load(MEM).ok) open(false).catch(function () {});
})();
