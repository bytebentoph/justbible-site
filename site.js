(function () {
  var d = document, root = d.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var all = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };

  // Translation switch (reading pages)
  function paint() { all(".switch button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.t === root.dataset.t); }); }
  all(".switch button").forEach(function (b) {
    b.addEventListener("click", function () {
      var go = function () { root.dataset.t = b.dataset.t; paint(); };
      try { localStorage.setItem("t", b.dataset.t); } catch (e) {}
      if (d.startViewTransition && !calm) d.startViewTransition(go); else go();
    });
  });
  paint();

  // Reveal once on scroll
  var items = all(".reveal");
  if (calm || !("IntersectionObserver" in window)) items.forEach(function (e) { e.classList.add("in"); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    items.forEach(function (e) { io.observe(e); });
  }

  // Scroll-linked progress, exposed to CSS as --p (0 to 1)
  var linked = all("[data-p]"), top = d.querySelector(".top"), queued = false;
  var home = root.classList.contains("home"), hero = d.querySelector(".hero"), dn = d.querySelector(".dn"), tales = d.querySelector(".tales");
  var now = -1, goal = 0, easing = false, last = 0, speed = 0;
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  // Follows the scroll near day and near night, and never rests in between
  function lean(v) { return v < 0.5 ? v * 0.24 : 1 - (1 - v) * 0.24; }
  function span(v, a, b) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }
  // Paper, late sun, umber, night. Going through warm tones keeps the middle from turning grey
  var sky = [[0, 244, 239, 231], [0.28, 226, 207, 182], [0.5, 128, 98, 76], [0.72, 56, 41, 33], [1, 21, 17, 14]];
  function mix(a, b, k) { return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }) + ")"; }
  function light(p) {
    var i = 1, s = root.style; while (i < 4 && p > sky[i][0]) i++;
    var a = sky[i - 1], b = sky[i], ink = span(p, 0.42, 0.54);
    s.setProperty("--bg", mix(a.slice(1), b.slice(1), (p - a[0]) / (b[0] - a[0])));
    s.setProperty("--ink", mix([30, 25, 21], [243, 235, 224], ink));
    // Quiet text borrows full strength while the background passes the middle tones
    var mid = span(p, 0.1, 0.36) * (1 - span(p, 0.62, 0.92));
    s.setProperty("--muted", mix(ink < 0.5 ? [102, 91, 79] : [179, 165, 150], ink < 0.5 ? [30, 25, 21] : [243, 235, 224], mid));
    s.setProperty("--accent", mix(ink < 0.5 ? [143, 82, 54] : [219, 160, 124], ink < 0.5 ? [30, 25, 21] : [243, 235, 224], mid));
    s.setProperty("--deep", mix([233, 225, 212], [36, 29, 24], span(p, 0.3, 0.7)));
    s.setProperty("--line", ink < 0.5 ? "rgba(60,42,25,.16)" : "rgba(243,220,195,.17)");
    dn.style.setProperty("--turn", span(p, 0.3, 0.7).toFixed(3));
    dn.style.setProperty("--day", (1 - span(p, 0.25, 0.45)).toFixed(3));
    dn.style.setProperty("--night", span(p, 0.5, 0.72).toFixed(3));
  }
  // A damped spring, so the light starts and settles softly
  function ease(at) {
    var dt = Math.min(32, Math.max(0, at - last)) / 1000; last = at;
    speed += (42 * (goal - now) - 13 * speed) * dt; now = clamp(now + speed * dt);
    if (Math.abs(goal - now) < 0.002 && Math.abs(speed) < 0.01) { now = goal; speed = 0; easing = false; } else requestAnimationFrame(ease);
    light(now);
  }
  function tick() {
    queued = false;
    var vh = innerHeight;
    top.classList.toggle("on", scrollY > 24);
    if (home) {
      // Over the painted hero the bar is light on dark; elsewhere it follows the page
      var h = hero.getBoundingClientRect();
      top.classList.toggle("dark", h.bottom > 170);
      // Dusk falls while the phone crosses the middle of the screen; dawn follows the stories
      var n = dn.getBoundingClientRect(), t = tales.getBoundingClientRect();
      var dusk = (vh * 0.76 - (n.top + n.height / 2)) / (vh * 0.4), dawn = (vh * 0.95 - t.bottom) / (vh * 0.4);
      goal = lean(Math.min(clamp(dusk), 1 - clamp(dawn)));
      if (calm) goal = Math.round(goal);
      if (now < 0 || calm) { now = goal; light(now); } else if (now !== goal && !easing) { easing = true; last = performance.now(); requestAnimationFrame(ease); }
    }
    if (calm) return;
    linked.forEach(function (e) {
      var r = e.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      var k = e.dataset.p, p = k === "exit" ? -r.top / r.height : (vh * 0.72 - r.top) / (vh * 0.62);
      e.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(4));
    });
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(tick); } }
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  tick();

  // Hero: painted pieces lean gently with the pointer
  if (hero && !calm && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var x = 0, y = 0, tx = 0, ty = 0, moving = false;
    var step = function () {
      x += (tx - x) * 0.06; y += (ty - y) * 0.06;
      hero.style.setProperty("--mx", x.toFixed(3)); hero.style.setProperty("--my", y.toFixed(3));
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.004) requestAnimationFrame(step); else moving = false;
    };
    hero.addEventListener("pointermove", function (e) {
      tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1;
      if (!moving) { moving = true; requestAnimationFrame(step); }
    }, { passive: true });
  }

  // Phones: the dots follow the swiped app screens
  var row = d.querySelector(".trio-row"), dots = all(".dots i");
  if (row && dots.length) row.addEventListener("scroll", function () {
    var n = Math.round(row.scrollLeft / Math.max(1, row.scrollWidth - row.clientWidth) * (dots.length - 1));
    dots.forEach(function (o, i) { o.classList.toggle("on", i === n); });
  }, { passive: true });

  // Home: translation tabs
  var tabs = all(".vtabs button");
  tabs.forEach(function (t, i) {
    function on() {
      tabs.forEach(function (o) {
        var yes = o === t;
        o.setAttribute("aria-selected", yes); o.tabIndex = yes ? 0 : -1;
        d.getElementById(o.getAttribute("aria-controls")).classList.toggle("on", yes);
      });
    }
    t.addEventListener("click", on);
    t.addEventListener("keydown", function (e) {
      var s = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (s) { e.preventDefault(); var n = tabs[(i + s + tabs.length) % tabs.length]; n.focus(); n.click(); }
    });
    if (i) t.tabIndex = -1;
  });

  // Home: topic preview
  var peek = d.querySelector(".peek"), timer;
  if (peek) all(".tlist a").forEach(function (a) {
    function show() {
      clearTimeout(timer);
      timer = setTimeout(function () {
        peek.classList.add("off");
        setTimeout(function () { peek.children[0].textContent = a.dataset.v; peek.children[1].textContent = a.dataset.r; peek.classList.remove("off"); }, calm ? 0 : 170);
      }, 60);
    }
    a.addEventListener("mouseenter", show); a.addEventListener("focus", show);
  });
})();
