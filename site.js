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
  var home = root.classList.contains("home"), darks = all("main > .ink, main > .dn");
  function tick() {
    queued = false;
    var vh = innerHeight;
    top.classList.toggle("on", scrollY > 24);
    // The bar takes the tone of whatever is under it
    top.classList.toggle("dark", home && darks.some(function (e) {
      var r = e.getBoundingClientRect();
      // the hero and the close are already paper-coloured at the edge they fade into
      var a = e.classList.contains("end") ? -60 : 38, b = e.classList.contains("hero") ? 170 : 38;
      return r.top < a && r.bottom > b && (!e.dataset.p || e.dataset.p !== "pin" || -r.top / (r.height - vh) > 0.24);
    }));
    if (calm) return;
    linked.forEach(function (e) {
      var r = e.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      var k = e.dataset.p, p = k === "pin" ? -r.top / (r.height - vh) : k === "exit" ? -r.top / r.height : (vh * 0.72 - r.top) / (vh * 0.62);
      e.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(4));
    });
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(tick); } }
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  tick();

  // Hero: painted pieces lean gently with the pointer
  var hero = d.querySelector(".hero");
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
