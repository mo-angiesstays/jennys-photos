// Jenny's Photos: opening slideshow, hallway scrollers, full-screen viewer.
(function () {
  "use strict";
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Opening: the list of homes drives the photograph ---- */
  var heroImgs = Array.prototype.slice.call(document.querySelectorAll(".hero-photo img"));
  var heroLinks = Array.prototype.slice.call(document.querySelectorAll(".hero-index a"));
  var current = 0;
  var paused = false;

  function showHero(i) {
    if (i === current) return;
    var img = heroImgs[i];
    current = i;
    function swap() {
      if (current !== i) return;
      heroImgs.forEach(function (el, n) { el.classList.toggle("is-on", n === i); });
      heroLinks.forEach(function (el, n) { el.classList.toggle("is-on", n === i); });
    }
    if (!img.getAttribute("src")) img.src = img.dataset.src;
    if (img.decode) img.decode().then(swap, swap); else swap();
  }

  heroLinks.forEach(function (link, i) {
    link.addEventListener("mouseenter", function () { paused = true; showHero(i); });
    link.addEventListener("focus", function () { paused = true; showHero(i); });
    link.addEventListener("mouseleave", function () { paused = false; });
    link.addEventListener("blur", function () { paused = false; });
  });

  if (!calm && heroImgs.length > 1) {
    setInterval(function () {
      if (paused || document.hidden || document.querySelector(".viewer[open]")) return;
      showHero((current + 1) % heroImgs.length);
    }, 5200);
  }

  /* ---- Hallways: sideways scrollers with buttons and arrow keys ---- */
  Array.prototype.forEach.call(document.querySelectorAll(".home"), function (home) {
    var hall = home.querySelector(".hall");
    var frames = Array.prototype.slice.call(hall.querySelectorAll(".frame"));
    var prev = home.querySelector(".step.prev");
    var next = home.querySelector(".step.next");

    function pad() { return parseFloat(getComputedStyle(hall).paddingLeft) || 0; }
    function nearest() {
      var x = hall.scrollLeft + pad(), best = 0, d = Infinity;
      frames.forEach(function (f, i) {
        var dist = Math.abs(f.offsetLeft - x);
        if (dist < d) { d = dist; best = i; }
      });
      return best;
    }
    function go(dir) {
      var i = Math.max(0, Math.min(frames.length - 1, nearest() + dir));
      hall.scrollTo({ left: frames[i].offsetLeft - pad(), behavior: calm ? "auto" : "smooth" });
    }
    function sync() {
      var max = hall.scrollWidth - hall.clientWidth;
      prev.disabled = hall.scrollLeft <= 2;
      next.disabled = hall.scrollLeft >= max - 2;
    }
    prev.addEventListener("click", function () { go(-1); });
    next.addEventListener("click", function () { go(1); });
    hall.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    var ticking = false;
    hall.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; sync(); });
    }, { passive: true });
    window.addEventListener("resize", sync);
    sync();

    frames.forEach(function (frame, i) {
      frame.addEventListener("click", function () { openViewer(home, frames, i); });
    });
  });

  /* ---- Viewer ---- */
  var viewer = document.querySelector(".viewer");
  var vImg = viewer.querySelector(".viewer-stage img");
  var vWhere = viewer.querySelector(".where");
  var vOf = viewer.querySelector(".of");
  var vStage = viewer.querySelector(".viewer-stage");
  var set = [], at = 0, opener = null;

  function paint() {
    var frame = set[at];
    vImg.src = frame.dataset.full;
    vImg.alt = frame.querySelector("img").alt;
    vOf.textContent = (at + 1) + " of " + set.length;
    var ahead = set[(at + 1) % set.length];
    if (ahead) { var pre = new Image(); pre.src = ahead.dataset.full; }
  }
  function turn(dir) { at = (at + dir + set.length) % set.length; paint(); }
  function openViewer(home, frames, i) {
    set = frames; at = i; opener = frames[i];
    vWhere.textContent = home.dataset.address;
    paint();
    if (viewer.showModal) viewer.showModal(); else viewer.setAttribute("open", "");
  }
  function closeViewer() {
    if (viewer.close) viewer.close(); else viewer.removeAttribute("open");
  }
  viewer.addEventListener("close", function () {
    if (opener) { opener.scrollIntoView({ block: "nearest", inline: "nearest" }); opener.focus({ preventScroll: true }); }
  });
  viewer.querySelector(".prev").addEventListener("click", function () { turn(-1); });
  viewer.querySelector(".next").addEventListener("click", function () { turn(1); });
  viewer.querySelector(".shut").addEventListener("click", closeViewer);
  viewer.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); turn(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); turn(-1); }
  });
  vStage.addEventListener("click", function (e) { if (e.target === vStage) closeViewer(); });

  var downX = null;
  vStage.addEventListener("pointerdown", function (e) { downX = e.clientX; });
  vStage.addEventListener("pointerup", function (e) {
    if (downX === null) return;
    var dx = e.clientX - downX; downX = null;
    if (Math.abs(dx) > 48) turn(dx < 0 ? 1 : -1);
  });
  vStage.addEventListener("pointercancel", function () { downX = null; });
})();
