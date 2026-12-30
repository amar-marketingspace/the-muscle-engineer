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

  /* step 1 of the seven-day scale check: the average */
  var big = function (el, head, text) { var b = document.createElement("b"); b.textContent = head; el.replaceChildren(b, text || ""); };
  var num = function (i) { return parseFloat($(i).value); };
  var each = function (ids, f) { ids.forEach(function (i) { $(i).addEventListener("input", f); }); f(); };
  var list = function (el, rows) {
    el.replaceChildren.apply(el, rows.map(function (x) { var li = document.createElement("li"), b = document.createElement("b"); b.textContent = x[0]; li.append(b, x[1]); if (x[2]) li.className = "on"; return li; }));
  };
  var seven = $("seven"), avg = 0;
  if (seven) {
    var kgs = load("tme-seven"), dn = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    seven.innerHTML = dn.map(function (d, i) { return '<div><label for="d' + i + '">' + d + '</label><input id="d' + i + '" type="number" inputmode="decimal" min="35" max="250" step="0.1" /></div>'; }).join("");
    var mean = function () {
      var a = [], bad = false;
      dn.forEach(function (d, i) { var v = num("d" + i); if ($("d" + i).value === "") return; if (v >= 35 && v <= 250) a.push(v); else bad = true; });
      avg = a.length === 7 && !bad ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / 7 * 10) / 10 : 0;
      if (bad) $("seven-out").textContent = "Each weight should be between 35 and 250 kg.";
      else if (!a.length) $("seven-out").textContent = "Start tomorrow morning. Come back to this page each day.";
      else {
        var m = (a.reduce(function (x, y) { return x + y; }, 0) / a.length).toFixed(1), gap = (Math.max.apply(0, a) - Math.min.apply(0, a)).toFixed(1);
        big($("seven-out"), m + " kg" + (a.length < 7 ? " so far" : " is your average"), a.length < 7 ? a.length + " of 7 mornings done." : "Your highest and lowest mornings were " + gap + " kg apart. Keep it, then do seven more mornings and compare.");
        if (a.length === 7) { var c = document.createElement("button"); c.type = "button"; c.className = "gd-reset"; c.textContent = "Keep this average and start week two"; c.addEventListener("click", function () { save("tme-seven", { last: +m }); dn.forEach(function (d, i) { $("d" + i).value = ""; }); kgs = load("tme-seven"); mean(); if ($("c-last")) { $("c-last").value = m; $("c-last").dispatchEvent(new Event("input")); } }); $("seven-out").append(document.createElement("br"), c); }
      }
      if (kgs.last) $("seven-out").append(" Last week\u2019s average: " + kgs.last.toFixed(1) + " kg.");
      if (avg && $("c-now")) { $("c-now").value = avg; $("c-now").dispatchEvent(new Event("input")); }
    };
    dn.forEach(function (d, i) { if (kgs[i]) $("d" + i).value = kgs[i]; $("d" + i).addEventListener("input", function () { kgs[i] = $("d" + i).value; save("tme-seven", kgs); mean(); }); });
    mean();
  }

  /* step 1 of the PCOS strength week: seven days from the first strength day */
  if ($("plan")) {
    var W7 = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    var plan = function () {
      var low = $("p-feel").value === "low", s = +$("p-day").value;
      list($("p-out"), ["S", "W", "S", "W", "S", "W", "R"].map(function (k, i) {
        return [k === "S" ? "Strength" : k === "W" ? "Easy walk" : "Full rest", W7[(s + i) % 7] + (k === "S" ? (low ? ", 20 min" : ", 40 min") : k === "W" ? (low ? ", 15 min" : ", 30 min") : ""), k === "S"];
      }));
      $("p-why").textContent = low ? "On a low week, do two sets instead of three and keep the same days. If you\u2019re this tired for more than two weeks, tell your doctor." : "There\u2019s always a day between strength days, so your muscles can recover.";
    };
    each(["p-day", "p-feel"], plan);
  }

  /* step 1 of the rice plate builder */
  if ($("plate")) {
    var FOOD = [["Thick dal, 1 cup", 14], ["Paneer, 100 g", 18], ["Two eggs", 12], ["Fish or chicken, 100 g cooked", 22], ["Soya chunks, 50 g dry", 25], ["Curd, 1 bowl", 6]];
    $("r-one").replaceChildren.apply($("r-one"), FOOD.slice(0, 5).map(function (f, i) { return new Option(f[0], i); }));
    $("r-two").replaceChildren.apply($("r-two"), [new Option("Nothing else", "")].concat(FOOD.map(function (f, i) { return new Option(f[0], i); })));
    $("r-two").value = "5";
    each(["r-one", "r-two"], function () {
      var a = FOOD[$("r-one").value], b = FOOD[$("r-two").value], g = a[1] + (b ? b[1] : 0);
      list($("r-out"), [["Protein", "about " + g + " g", true], ["Vegetables", "half the plate"], ["Rice", "1 cup, cooked"]]);
      var gap = 25 - g, curd = a[0].indexOf("Curd") === 0 || (b && b[0].indexOf("Curd") === 0);
      $("r-why").textContent = gap > 2 ? "That\u2019s " + gap + " g short of 25 g. " + (gap <= 6 && !curd ? "Add a bowl of curd." : gap <= 6 ? "Add one egg or 50 g of paneer." : gap <= 9 ? "Add 50 g of paneer." : "Pick a second protein, such as 100 g of paneer or two eggs.") : g > 40 ? "That\u2019s plenty for one meal. You could save one of them for dinner." : "That\u2019s enough protein for one meal. Serve it before the rice.";
    });
  }

  /* step 1 of the whey label check */
  if ($("scoop")) each(["w-size", "w-pro"], function () {
    var a = num("w-size"), b = num("w-pro"), o = $("w-out");
    if (!(a > 0) || !(b >= 0)) { o.textContent = "Type both numbers from the label."; return; }
    if (b >= a) { o.textContent = "The protein can\u2019t be as big as the scoop. Check the two numbers again."; return; }
    var p = Math.round(b / a * 100);
    big(o, p + " g of protein in 100 g", p >= 70 ? "Most of the scoop is protein. Now check that the rest of the label is as good." : p >= 60 ? "Fair. A few brands give you more in the same scoop." : "Low. Lab testers in India look for at least 60 g. The rest is often sugar, starch or flavour.");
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
    /* the seven-day scale check */
    if ($("hide")) each(["h-oil", "h-chai", "h-sugar"], function () {
      var t = Math.round((Math.max(0, num("h-oil")) || 0) * 120 + (Math.max(0, num("h-chai")) || 0) * (Math.max(0, num("h-sugar")) || 0) * 16);
      big($("h-out"), "About " + t.toLocaleString("en-IN") + " calories a day", t ? "That is before the food itself. If you haven\u2019t been counting it, start here." : "Nothing hiding here. Check your weekends next.");
    });
    if ($("walk")) each(["s-then", "s-now"], function () {
      var a = num("s-then"), b = num("s-now"), o = $("s-out");
      if (!(a >= 0) || !(b >= 0)) { o.textContent = "Type both numbers to see the gap."; return; }
      var d = Math.round((a - b) / 100) * 100;
      if (d < 500) big(o, "Your steps are fine", "They haven\u2019t dropped, so look at the oil and the weekends first.");
      else big(o, d.toLocaleString("en-IN") + " steps a day went missing", "That is about " + Math.round(d / 100 / 5) * 5 + " minutes of walking. Add 1,000 a day each week until you\u2019re back.");
    });
    if ($("fix")) {
      if (load("tme-seven").last) $("c-last").value = load("tme-seven").last;
      if (avg) $("c-now").value = avg;
      each(["c-last", "c-now", "c-oil", "c-steps"], function () {
        var a = num("c-last"), b = num("c-now"), o = $("c-out"), d = Math.round((b - a) * 10) / 10;
        if (!(a >= 35 && a <= 250 && b >= 35 && b <= 250)) { o.textContent = "Type both averages to see your next step."; return; }
        if (Math.abs(d) > 5) { o.textContent = "That\u2019s a very big change for one week. Check the two numbers again."; return; }
        if (d <= -0.2) big(o, "Change nothing", "Your average fell by " + Math.abs(d).toFixed(1) + " kg. It\u2019s working, even if today\u2019s number says otherwise.");
        else if (d >= 0.3) big(o, "Wait one more week", "One week up can be water from salt, a hard leg day or your period. Keep everything the same and compare again.");
        else if ($("c-oil").value === "0") big(o, "Measure your oil", "Do it for seven days and eat the same as now. This is the easiest place to find missing calories.");
        else if ($("c-steps").value === "0") big(o, "Bring your steps back", "Do this before you touch your food. Then take another seven-day average.");
        else big(o, "Eat a little less", "Take out 150 to 200 calories a day. Half a cup of rice and two teaspoons of oil is about that. Keep your protein the same.");
      });
    }
    /* the PCOS strength week */
    if ($("meal")) each(["m-pro", "m-fib"], function () {
      var a = $("m-pro").value, b = $("m-fib").value;
      if (a && b) big($("m-out"), "Good plate", a === b ? "Dal and chana give you both. Add a sabzi or salad if you can." : a + " and " + b.toLowerCase() + ". Now add rice or roti if you want it.");
      else big($("m-out"), a ? "Add some fibre" : b ? "Add some protein" : "Start with protein", a ? "A sabzi, a salad or a whole fruit will do." : "Eggs, dal, curd, paneer, fish or soya.");
    });
    var signs = $("signs");
    if (signs) {
      var SG = "tme-signs", F = [["g-energy", "Energy", "", 1, 5], ["g-sleep", "Sleep", " h", 0, 14], ["g-lift", "Dumbbell", " kg", 0, 100], ["g-waist", "Waist", " cm", 40, 200]], before = load(SG);
      if (before.at) { $("g-out").textContent = "Last saved: " + F.filter(function (f) { return before[f[0]] != null; }).map(function (f) { return f[1].toLowerCase() + " " + before[f[0]] + f[2]; }).join(", ") + "."; }
      signs.addEventListener("submit", function (e) {
        e.preventDefault(); var now = { at: 1 }, any = 0, wrong = null, up = [];
        F.forEach(function (f) { var v = num(f[0]); $(f[0]).classList.remove("bad"); if ($(f[0]).value === "") return; if (!(v >= f[3] && v <= f[4])) { wrong = wrong || f; $(f[0]).classList.add("bad"); return; } now[f[0]] = v; any++; });
        if (wrong) { $("g-out").textContent = wrong[1] + " should be between " + wrong[3] + " and " + wrong[4] + "."; $(wrong[0]).focus(); return; }
        if (!any) { $("g-out").textContent = "Fill in at least one box."; $("g-energy").focus(); return; }
        F.forEach(function (f) { var a = before[f[0]], b = now[f[0]]; if (a == null || b == null || a === b) return; up.push(f[1] + ": " + a + f[2] + " last time, " + b + f[2] + " now."); });
        big($("g-out"), "Saved", before.at ? (up.length ? up.join(" ") : "Same as last time. Steady weeks count too.") : "Come back in a week and this card will show what changed.");
        save(SG, now); before = now;
      });
    }
    /* the rice plate builder */
    if ($("serve")) each(["v-cup", "v-move"], function () {
      var c = num("v-cup"), m = $("v-move").value, N = { 0.5: "Half a cup", 1: "One cup", 1.5: "One and a half cups", 2: "Two cups" };
      if (m === "down") big($("v-out"), "Keep it: " + N[c].toLowerCase(), "It\u2019s working. Don\u2019t make the portion smaller to go faster.");
      else if (c === 0.5) big($("v-out"), "Keep it: half a cup", "The rice isn\u2019t the problem now. Look at the oil in the next step, and at your weekends.");
      else big($("v-out"), "Try " + N[c - 0.5].toLowerCase(), "That takes out about 100 calories each time. Check the oil too, then look at your average again in two weeks.");
    });
    if ($("oil")) each(["o-tbsp", "o-ppl"], function () {
      var a = num("o-tbsp"), p = num("o-ppl"), o = $("o-out");
      if (!(a >= 0 && a <= 40 && p >= 1 && p <= 30)) { o.textContent = "Type the spoons of oil and how many people are eating."; return; }
      var k = Math.round(a * 120 / p / 5) * 5;
      big(o, "About " + k.toLocaleString("en-IN") + " calories each", k > 210 ? "That\u2019s more than a cup of cooked rice. Take out one spoon and taste the difference." : k > 120 ? "Try one spoon less in the pan next time." : "That\u2019s a light hand. Keep it.");
    });
    var mine = $("mine");
    if (mine) {
      var had = load("tme-plate"); if (had.p) { $("y-plate").value = had.p; $("y-out").textContent = "Saved. Make this one on the days you don\u2019t want to think."; }
      mine.addEventListener("submit", function (e) {
        e.preventDefault(); var v = $("y-plate").value.trim();
        if (v.length < 3) { $("y-out").textContent = "Write what goes on the plate."; $("y-plate").focus(); return; }
        save("tme-plate", { p: v }); big($("y-out"), "Saved", "Make this one on the days you don\u2019t want to think.");
      });
    }
    /* the whey label check */
    if ($("need")) each(["n-kg", "n-food"], function () {
      var w = num("n-kg"), f = num("n-food"), o = $("n-out");
      if (!(w >= 35 && w <= 200) || !(f >= 0 && f <= 400)) { o.textContent = "Type both numbers to see your gap."; return; }
      var t = Math.round(w * 1.6), gap = t - f, per = num("w-pro"); per = per >= 10 && per <= 60 && per < num("w-size") ? per : 24;
      if (gap <= 5) { big(o, "You don\u2019t need whey today", "Food already gives you about " + t + " g."); return; }
      var s = Math.max(0.5, Math.round(gap / per * 2) / 2);
      if (s > 2) big(o, gap + " g short", "Your day needs about " + t + " g. That\u2019s too big a gap for whey alone. Add protein to two meals first, then count again.");
      else big(o, (s === 0.5 ? "Half a scoop" : s === 1 ? "One scoop" : s === 1.5 ? "One and a half scoops" : "Two scoops"), "Your day needs about " + t + " g, so you\u2019re " + gap + " g short. This counts " + per + " g in a scoop.");
    });
    var ticks = $("ticks");
    if (ticks) {
      var T6 = ["60\u00a0g or more of protein in 100\u00a0g", "Whey is the first ingredient", "Sugar is close to zero", "No taurine, glycine or herbal extracts", "FSSAI logo and licence number", "Seal is unbroken and it hasn\u2019t expired"], tk = load("tme-tub");
      ticks.innerHTML = T6.map(function (t, i) { return '<label><input type="checkbox" data-k="' + i + '"' + (tk[i] ? " checked" : "") + " />" + t + "</label>"; }).join("");
      var tally = function () { var n = T6.filter(function (t, i) { return tk[i]; }).length, b = document.createElement("b"); b.textContent = n + " of 6."; $("t-out").replaceChildren(b, n === 6 ? " This tub passes." : n >= 4 ? " Close. Look at the ones you couldn\u2019t tick before you pay." : n ? " Keep looking." : " Start with the protein."); };
      ticks.addEventListener("change", function (e) { tk[e.target.dataset.k] = e.target.checked ? 1 : 0; save("tme-tub", tk); tally(); });
      $("t-reset").addEventListener("click", function () { tk = {}; save("tme-tub", tk); ticks.querySelectorAll("input").forEach(function (x) { x.checked = false; }); tally(); });
      tally();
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
  /* the steps after step 1 are locked in more.txt. The key comes from the guide form, one per guide */
  var bytes = function (t) { return Uint8Array.from(atob(t.trim()), function (c) { return c.charCodeAt(0); }); };
  var open = function (key, move) {
    if (!key) return Promise.reject(new Error("No key"));
    return Promise.all([
      fetch("more.txt").then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }),
      crypto.subtle.importKey("raw", bytes(key), "AES-GCM", false, ["decrypt"])
    ]).then(function (x) {
      var b = bytes(x[0]);
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: b.subarray(0, 12) }, x[1], b.subarray(12));
    }).then(function (t) {
      rest.innerHTML = new TextDecoder().decode(t); document.body.classList.add("gd-open"); setUp();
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

  var me = load(MEM);
  var remember = function (key, pass) { me.ok = 1; if (pass) me.pass = pass; me.keys = me.keys || {}; me.keys[slug] = key; save(MEM, me); };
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
  var WHY = { name: [name, "Please enter your name."], email: [email, "This address can\u2019t receive email. Please check the spelling."], phone: [phone, "Please check your WhatsApp number, or leave it empty."],
    busy: [null, "Too many tries. Please wait 10 minutes and try again."], spam: [null, "That was very quick. Please press the button once more."] };

  form.addEventListener("submit", function (e) {
    e.preventDefault(); if (btn.disabled) return;
    var n = phone.value.replace(/\D/g, ""), india = code.value === "91", bad = [];
    if (india) n = n.replace(/^(0|91)(?=\d{10}$)/, "");
    if (name.value.trim().length < 2 || /^[=+\-@]/.test(name.value.trim())) bad.push([name, "Please enter your name."]);
    if (!/^[^\s@=+\-][^\s@]*@[^\s@]+\.[a-z]{2,}$/i.test(email.value.trim())) bad.push([email, "Please check your email address."]);
    if (phone.value.trim() && (india ? !/^[6-9]\d{9}$/.test(n) : n.length < 7 || n.length > 15)) bad.push([phone, india ? "Please enter a 10-digit WhatsApp number, or leave it empty." : "Please check your WhatsApp number, or leave it empty."]);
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
      remember(r.key, r.pass);
      window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: "guide_form_success", guide: guide });
      return open(r.key, true);
    }).catch(function () {
      btn.disabled = false; btn.innerHTML = was;
      var a = document.createElement("a"); a.href = WA + "?text=" + encodeURIComponent("Hi, please send me the " + guide + "."); a.textContent = "message us on WhatsApp";
      err.replaceChildren("That didn\u2019t work. Please try again, or ", a, ".");
    });
  });

  /* someone who already filled in the form: open with the saved key, or ask for this guide's key */
  if (me.pass) {
    var saved = me.keys && me.keys[slug], shown = saved ? open(saved).then(function () { return true; }, function () { return false; }) : Promise.resolve(false), label = btn.innerHTML;
    if (!saved) { btn.disabled = true; btn.textContent = "Opening\u2026"; }
    var back = function () { btn.disabled = false; btn.innerHTML = label; };
    post({ action: "open", pass: me.pass }).then(function (r) {
      if (r.why === "pass") { save(MEM, {}); return back(); }
      if (!r.ok) return back();
      return shown.then(function (done) { if (done) return; remember(r.key); return open(r.key).catch(back); });
    }).catch(back);
  }
})();
