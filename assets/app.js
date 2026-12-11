/* Chaapar Bot API docs — theme, navigation drawer, search, tabs, copy, scroll-spy. No dependencies. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var THEME_KEY = "chaapar-docs-theme";
  var LANG_KEY = "chaapar-docs-lang";

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* ---------- theme ---------- */
  var mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  function applyTheme(t) {
    doc.setAttribute("data-theme", t);
    var btn = document.getElementById("theme-toggle");
    if (btn) btn.setAttribute("aria-label", t === "dark" ? "پوستهٔ روشن" : "پوستهٔ تیره");
  }
  applyTheme(doc.getAttribute("data-theme") || (mq && mq.matches ? "dark" : "light"));
  document.getElementById("theme-toggle").addEventListener("click", function () {
    var next = doc.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    store(THEME_KEY, next);
  });
  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function (e) {
      var saved = load(THEME_KEY);
      if (saved !== "light" && saved !== "dark") applyTheme(e.matches ? "dark" : "light");
    });
  }

  /* ---------- drawer ---------- */
  var sidebar = document.getElementById("sidebar");
  var backdrop = document.querySelector(".backdrop");
  var menuBtn = document.querySelector(".menu-btn");
  var search = document.getElementById("nav-search");
  var mobile = window.matchMedia("(max-width: 1023px)");

  function openNav(focusSearch) {
    if (!mobile.matches) { if (focusSearch) search.focus(); return; }
    sidebar.classList.add("open");
    backdrop.hidden = false;
    requestAnimationFrame(function () { backdrop.classList.add("show"); });
    document.body.classList.add("nav-open");
    menuBtn.setAttribute("aria-expanded", "true");
    setTimeout(function () { (focusSearch ? search : sidebar.querySelector(".close-btn")).focus(); }, 60);
  }
  function closeNav() {
    if (!sidebar.classList.contains("open")) return;
    sidebar.classList.remove("open");
    backdrop.classList.remove("show");
    document.body.classList.remove("nav-open");
    menuBtn.setAttribute("aria-expanded", "false");
    setTimeout(function () { backdrop.hidden = true; }, 200);
  }
  document.querySelectorAll("[data-open-nav]").forEach(function (b) {
    b.addEventListener("click", function () { openNav(b.hasAttribute("data-focus-search")); });
  });
  document.querySelectorAll("[data-close-nav]").forEach(function (b) { b.addEventListener("click", closeNav); });
  sidebar.addEventListener("click", function (e) { if (e.target.closest("a")) closeNav(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeNav(); if (document.activeElement === search) search.blur(); }
    if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); openNav(true); }
  });
  mobile.addEventListener && mobile.addEventListener("change", function () { if (!mobile.matches) closeNav(); });

  /* ---------- search ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll("#nav a"));
  var empty = document.querySelector(".nav-empty");
  function norm(s) { return (s || "").toLowerCase().replace(/[\u064A]/g, "ی").replace(/[\u0643]/g, "ک").replace(/\u200c/g, " "); }
  navLinks.forEach(function (a) {
    var id = a.getAttribute("href").slice(1);
    var target = document.getElementById(id);
    var extra = target ? (target.querySelector("p") || {}).textContent || "" : "";
    a._key = norm(a.textContent + " " + id + " " + extra);
  });
  search.addEventListener("input", function () {
    var q = norm(search.value.trim());
    var any = false;
    document.querySelectorAll("#nav .nav-sec").forEach(function (sec) {
      var shown = 0;
      sec.querySelectorAll("a").forEach(function (a) {
        var ok = !q || a._key.indexOf(q) !== -1;
        a.parentNode.hidden = !ok;
        if (ok) shown++;
      });
      sec.hidden = shown === 0;
      if (shown) any = true;
    });
    empty.hidden = any;
  });
  search.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      var first = navLinks.filter(function (a) { return !a.parentNode.hidden && !a.closest(".nav-sec").hidden; })[0];
      if (first) { location.hash = first.getAttribute("href"); closeNav(); }
    }
  });

  /* ---------- light syntax colouring ---------- */
  var KW = /^(import|from|as|while|for|in|if|elif|else|with|def|return|const|let|await|new|true|false|True|False|None|null|print|curl_setopt_array|curl_init|curl_exec|curl_close|json_decode|json_encode|http_build_query|exit)$/;
  var TOKEN = /(\/\/[^\n]*|#[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]+\b|\$[A-Za-z_]\w*)/g;
  function colour(codeEl) {
    var text = codeEl.textContent;
    var frag = document.createDocumentFragment();
    var last = 0, m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(text))) {
      var t = m[0], cls = null;
      if (t.charAt(0) === "#" || t.indexOf("//") === 0) {
        var prev = text.charAt(m.index - 1);
        if (m.index > 0 && !/\s/.test(prev)) { TOKEN.lastIndex = m.index + 1; continue; }
        cls = "tok-c";
      } else if (/^["'`]/.test(t)) cls = "tok-s";
      else if (/^\d/.test(t)) cls = "tok-n";
      else if (t.charAt(0) === "$") cls = "tok-p";
      else if (KW.test(t)) cls = "tok-k";
      if (!cls) continue;
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      var span = document.createElement("span");
      span.className = cls; span.textContent = t;
      frag.appendChild(span);
      last = m.index + t.length;
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    codeEl.textContent = "";
    codeEl.appendChild(frag);
  }
  document.querySelectorAll("pre code").forEach(colour);

  /* ---------- copy buttons ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? res() : rej(); } catch (e) { rej(e); }
      document.body.removeChild(ta);
    });
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".copy");
    if (!btn) return;
    var pre = btn.closest(".code").querySelector("pre");
    copyText(pre.textContent).then(function () {
      btn.textContent = "رونوشت شد ✓"; btn.classList.add("done");
      setTimeout(function () { btn.textContent = "رونوشت"; btn.classList.remove("done"); }, 1600);
    }, function () { btn.textContent = "خطا"; });
  });

  /* ---------- tabs (synced across the page, remembered) ---------- */
  function setLang(lang, persist) {
    document.querySelectorAll("[data-tabs]").forEach(function (box) {
      if (!box.querySelector('.tab[data-lang="' + lang + '"]')) return;
      box.querySelectorAll(".tab").forEach(function (t) { t.setAttribute("aria-selected", String(t.dataset.lang === lang)); });
      box.querySelectorAll(".tab-panel").forEach(function (p) { p.hidden = p.dataset.lang !== lang; });
    });
    if (persist) store(LANG_KEY, lang);
  }
  document.addEventListener("click", function (e) {
    var tab = e.target.closest(".tab");
    if (!tab) return;
    var top = tab.getBoundingClientRect().top;
    setLang(tab.dataset.lang, true);
    // keep the clicked tab where it was so the page does not jump when other blocks change height
    window.scrollBy(0, tab.getBoundingClientRect().top - top);
  });
  document.addEventListener("keydown", function (e) {
    var tab = e.target.closest && e.target.closest(".tab");
    if (!tab || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    var tabs = Array.prototype.slice.call(tab.parentNode.children);
    var i = tabs.indexOf(tab) + (e.key === "ArrowRight" ? 1 : -1);
    var next = tabs[(i + tabs.length) % tabs.length];
    next.focus(); next.click();
  });
  var savedLang = load(LANG_KEY);
  if (savedLang) setLang(savedLang, false);

  /* ---------- scroll-spy ---------- */
  var linkById = {};
  navLinks.forEach(function (a) { linkById[a.getAttribute("href").slice(1)] = a; });
  var targets = Object.keys(linkById).map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var current = null;
  if ("IntersectionObserver" in window) {
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting ? en.target.getBoundingClientRect().top : undefined; });
      var best = null, bestTop = Infinity;
      targets.forEach(function (t) {
        if (visible[t.id] !== undefined) {
          var top = Math.abs(t.getBoundingClientRect().top);
          if (top < bestTop) { bestTop = top; best = t.id; }
        }
      });
      if (best && best !== current) {
        if (current && linkById[current]) linkById[current].classList.remove("active");
        current = best;
        var a = linkById[best];
        a.classList.add("active");
        if (!mobile.matches) {
          var nav = document.getElementById("nav");
          var r = a.getBoundingClientRect(), nr = nav.getBoundingClientRect();
          if (r.top < nr.top || r.bottom > nr.bottom) nav.scrollTop += r.top - nr.top - nr.height / 2;
        }
      }
    }, { rootMargin: "-70px 0px -55% 0px" });
    targets.forEach(function (t) { io.observe(t); });
  }

  /* ---------- back to top ---------- */
  var toTop = document.querySelector(".to-top");
  window.addEventListener("scroll", function () { toTop.hidden = window.scrollY < 900; }, { passive: true });
  toTop.addEventListener("click", function () { window.scrollTo({ top: 0 }); });
})();
