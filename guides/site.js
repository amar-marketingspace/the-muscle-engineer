/* Menu, cursor, progress bar and scroll effects for /guides/, copied from the article pages. */
(function () {
  "use strict";
  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  var touchDevice = window.matchMedia("(hover: none)").matches;

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  /* ---------- reading progress ---------- */
  var bar = document.getElementById("progress");
  var prog = function () {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var sc = window.scrollY || h.scrollTop;
    bar.style.width = (max > 0 ? (sc / max) * 100 : 0) + "%";
  };
  window.addEventListener("scroll", prog, { passive: true });
  window.addEventListener("resize", prog);
  prog();

  /* ---------- custom cursor ---------- */
  if (!touchDevice) {
    var dot = document.getElementById("cursor-dot");
    var ring = document.getElementById("cursor-ring");
    var lerp = reduceMotion ? 1 : 0.14;
    var mx = innerWidth / 2,
      my = innerHeight / 2,
      rx = mx,
      ry = my,
      started = false;
    document.body.classList.add("cursor-hidden");
    document.addEventListener(
      "mousemove",
      function (e) {
        mx = e.clientX;
        my = e.clientY;
        dot.style.left = mx + "px";
        dot.style.top = my + "px";
        document.body.classList.remove("cursor-hidden");
        if (!started) {
          started = true;
          rx = mx;
          ry = my;
          requestAnimationFrame(loop);
        }
      },
      { passive: true }
    );
    var loop = function () {
      rx += (mx - rx) * lerp;
      ry += (my - ry) * lerp;
      ring.style.left = rx + "px";
      ring.style.top = ry + "px";
      requestAnimationFrame(loop);
    };
    var hoverSel = "a, button";
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest(hoverSel)) ring.classList.add("is-hover");
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest(hoverSel)) ring.classList.remove("is-hover");
    });
    document.addEventListener("mouseleave", function () {
      document.body.classList.add("cursor-hidden");
    });
    document.addEventListener("mouseenter", function () {
      document.body.classList.remove("cursor-hidden");
    });
  } else {
    document.body.classList.add("cursor-hidden");
  }

  /* ---------- navbar ---------- */
  var nav = document.getElementById("nav");
  var onScrollNav = function () {
    nav.classList.toggle("scrolled", window.scrollY > 40);
  };
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  /* ---------- mobile overlay menu ---------- */
  var burger = document.getElementById("burger");
  var mMenu = document.getElementById("mMenu");
  var closeMenu = function () {
    burger.classList.remove("open");
    mMenu.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    mMenu.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };
  burger.addEventListener("click", function () {
    var open = !mMenu.classList.contains("open");
    burger.classList.toggle("open", open);
    mMenu.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    mMenu.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  });
  mMenu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", closeMenu);
  });

  /* ---------- scroll reveals ---------- */
  var revealEls = document.querySelectorAll(
    ".reveal, .reveal-l, .reveal-r"
  );
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) {
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("in");
    });
  }
})();
