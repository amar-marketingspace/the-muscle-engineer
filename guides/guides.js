/* Guide pages: the calculators, the form that opens the rest of a guide, and the weekly tracker.
   API is the web app address of google-apps-script/guide.gs. */
(function () {
  "use strict";
  var API = "https://script.google.com/macros/s/AKfycbxiXxhcZBlfd1qQ22nao5qVXlBQVpBn_FCn3QJJN7KV3Uvn4eOD3bhWdUhN6yGzvuqq/exec";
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

  /* step 1: the session builder */
  var PLAN = {
    lift: { 30: [["Warm up", 5], ["Heavy lift", 12], ["Two small lifts", 13]], 45: [["Warm up", 5], ["Heavy lift", 13], ["Two small lifts", 17], ["Cardio", 10]], 60: [["Warm up", 5], ["Heavy lift", 15], ["Three small lifts", 25], ["Cardio", 15]] },
    run: { 30: [["Warm up", 5], ["Run", 20], ["Cool down", 5]], 45: [["Warm up", 5], ["Run", 25], ["Two lifts", 15]], 60: [["Warm up", 5], ["Run", 30], ["Three lifts", 25]] }
  };
  var goal = $("b-goal"), time = $("b-time");
  if (goal) {
    var build = function () {
      $("b-out").replaceChildren.apply($("b-out"), PLAN[goal.value === "run" ? "run" : "lift"][time.value].map(function (x, i) {
        var li = document.createElement("li"), b = document.createElement("b"); b.textContent = x[0]; li.append(b, x[1] + " min"); if (i === 1) li.className = "on"; return li;
      }));
      $("b-why").textContent = goal.value === "run" ? "Run while you\u2019re fresh. Lift after it, or on another day." :
        (goal.value === "fat" ? "Lifting tells your body to keep the muscle while you lose fat, so it goes first." : "The heavy lift goes first, while you\u2019re fresh.") + (time.value === "30" ? " Walk later in the day." : "");
    };
    goal.addEventListener("change", build); time.addEventListener("change", build); build();
  }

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
    var log = $("log");
    if (log) {
      var LOG = "tme-lift", was = load(LOG), nm = $("l-name"), k = $("l-kg"), rp = $("l-reps"), say = $("l-out");
      var next = function (w) {
        var b = document.createElement("b"), up = w.reps >= 12;
        b.textContent = up ? "Next time: add a little weight" : "Next time: " + (w.kg ? w.kg + " kg \u00d7 " : "") + (w.reps + 1) + (w.kg ? "" : " reps");
        say.replaceChildren(b, w.name + ", last time: " + (w.kg ? w.kg + " kg \u00d7 " + w.reps : w.reps + " reps") + "." + (up ? " Use the smallest plate and start again from 8 reps." : ""));
      };
      if (was.reps) { nm.value = was.name; k.value = was.kg || ""; next(was); }
      log.addEventListener("submit", function (e) {
        e.preventDefault();
        var w = { name: nm.value.trim() || "First lift", kg: parseFloat(k.value) || 0, reps: parseInt(rp.value, 10) || 0 };
        if (w.reps < 1 || w.reps > 50 || w.kg < 0 || w.kg > 500) { say.textContent = "Enter the reps you did, from 1 to 50."; rp.focus(); return; }
        save(LOG, w); next(w); rp.value = "";
      });
    }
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
  var q = new URLSearchParams(location.search), ref = "", t0 = Date.now(), slug = location.pathname.split("/").filter(Boolean)[1] || "";
  try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) {}
  var utm = function (k) { return (q.get("utm_" + k) || "").replace(/[^\w .-]/g, "").slice(0, 80); };
  var from = { source: utm("source") || (ref && ref !== location.hostname.replace(/^www\./, "") ? ref : "direct"), medium: utm("medium"), campaign: utm("campaign"), content: utm("content") };
  var post = function (o) {
    var d = new FormData(), stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 30000);
    [{ guide: slug }, from, o].forEach(function (x) { Object.keys(x).forEach(function (k) { d.append(k, x[k]); }); });
    return fetch(API, { method: "POST", body: d, signal: stop.signal }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).finally(function () { clearTimeout(timer); });
  };

  var name = $("gg-name"), email = $("gg-email"), code = $("gg-code"), phone = $("gg-phone"), err = $("gg-err"), btn = $("gg-go");
  [name, email, phone].forEach(function (f) { f.addEventListener("input", function () { f.classList.remove("bad"); f.removeAttribute("aria-invalid"); err.textContent = ""; }); });
  code.addEventListener("change", function () { phone.placeholder = code.value ? "" : "With country code"; });

  /* a common slip: gmial.com, gmail.co */
  var SLIPS = { "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gmal.com": "gmail.com", "gamil.com": "gmail.com", "gnail.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com", "gmail.in": "gmail.com", "yaho.com": "yahoo.com", "yahoo.con": "yahoo.com", "hotmial.com": "hotmail.com", "outlok.com": "outlook.com" };
  var hint = $("gg-hint");
  if (hint) email.addEventListener("blur", function () {
    var x = email.value.trim().split("@"), good = SLIPS[(x[1] || "").toLowerCase()];
    if (!good) { hint.textContent = ""; return; }
    var b = document.createElement("button"); b.type = "button"; b.textContent = x[0] + "@" + good;
    b.addEventListener("click", function () { email.value = b.textContent; hint.textContent = ""; phone.focus(); });
    hint.replaceChildren("Did you mean ", b, "?");
  });
  var WHY = { name: [name, "Please enter your name."], email: [email, "This address can\u2019t receive email. Please check the spelling."], phone: [phone, "Please check your WhatsApp number."],
    busy: [null, "Too many tries. Please wait 10 minutes and try again."], spam: [null, "That was very quick. Please press the button once more."] };

  form.addEventListener("submit", function (e) {
    e.preventDefault(); if (btn.disabled) return;
    var n = phone.value.replace(/\D/g, ""), india = code.value === "91", bad = [];
    if (india) n = n.replace(/^(0|91)(?=\d{10}$)/, "");
    if (name.value.trim().length < 2 || /^[=+\-@]/.test(name.value.trim())) bad.push([name, "Please enter your name."]);
    if (!/^[^\s@=+\-][^\s@]*@[^\s@]+\.[a-z]{2,}$/i.test(email.value.trim())) bad.push([email, "Please check your email address."]);
    if (india ? !/^[6-9]\d{9}$/.test(n) : n.length < 7 || n.length > 15) bad.push([phone, india ? "Please enter a 10-digit WhatsApp number." : "Please check your WhatsApp number."]);
    if (bad.length) { bad.forEach(function (x) { x[0].classList.add("bad"); x[0].setAttribute("aria-invalid", "true"); }); err.textContent = bad.length > 1 ? "Please check the fields marked in red." : bad[0][1]; bad[0][0].focus(); return; }
    var was = btn.innerHTML; btn.disabled = true; btn.textContent = "Opening\u2026"; err.textContent = "";
    var who = { name: name.value.trim(), email: email.value.trim() }, alerts = $("gg-news");
    post({
      action: "unlock", name: who.name, email: who.email, code: code.value, phone: n, alerts: alerts && alerts.checked ? "Yes" : "No",
      company: $("gg-co").value, seconds: Math.round((Date.now() - t0) / 1000)
    }).then(function (r) {
      if (!r.ok) {
        var w = WHY[r.why]; if (!w) throw new Error("Script error");
        btn.disabled = false; btn.innerHTML = was; err.textContent = w[1];
        if (w[0]) { w[0].classList.add("bad"); w[0].setAttribute("aria-invalid", "true"); w[0].focus(); }
        return;
      }
      save(MEM, { ok: 1, pass: r.pass || "" });
      window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: "guide_form_success", guide: guide });
      return open(true);
    }).catch(function () {
      btn.disabled = false; btn.innerHTML = was;
      var a = document.createElement("a"); a.href = WA + "?text=" + encodeURIComponent("Hi, please send me the " + guide + "."); a.textContent = "message us on WhatsApp";
      err.replaceChildren("That didn\u2019t work. Please try again, or ", a, ".");
    });
  });

  /* someone who already filled in the form: open at once, then count the visit */
  var me = load(MEM);
  if (me.ok) open(false).then(function () {
    if (me.pass) post({ action: "open", pass: me.pass }).then(function (r) { if (r.why === "pass") save(MEM, {}); }).catch(function () {});
  }).catch(function () {});
})();
