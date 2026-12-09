(function () {
  var root = document.getElementById("contact");
  if (!root || document.getElementById("tc")) return;

  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var getLang = function () { return window.getLang ? window.getLang() : "ru"; };
  var MAIL = "ilin.sec@yandex.ru";

  /* ---------- 1. Убираем прежние версии с лилией ---------- */
  ["lily", "lily2", "contact-list"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  });
  var barBtn = document.getElementById("bar-contact");
  if (barBtn) {
    var fresh = barBtn.cloneNode(true);
    barBtn.parentNode.replaceChild(fresh, barBtn);
    barBtn = fresh;
    var ico = barBtn.querySelector(".ico");
    if (ico) ico.textContent = "@";
  }

  /* ---------- 2. Стили ---------- */
  var css = `
.tc{
  width:fit-content;max-width:100%;margin:6px auto 0;text-align:left;
  min-height:calc(3 * 1.9em);
  font-size:clamp(12px,3.6vw,15px);line-height:1.9;color:var(--muted);
}
.tc-line{white-space:nowrap}
.tc-k{display:inline-block;min-width:9ch;color:var(--purple)}
.tc-a{display:inline-block;margin:0 .7em;color:var(--muted)}
.tc-v{color:#dfe4ea;text-decoration:underline;text-decoration-color:#4a525e;text-underline-offset:3px}
.tc-v:hover,.tc-v:focus-visible{color:#fff;text-decoration-color:currentColor;outline:none}
.tc-cursor{margin-left:2px;color:var(--text);animation:tcblink 1s steps(2) infinite}
@keyframes tcblink{50%{opacity:0}}
.tc-copy{
  -webkit-appearance:none;appearance:none;
  margin-left:10px;padding:0;border:0;background:none;
  font:inherit;font-size:.8em;color:var(--muted);cursor:pointer;
}
.tc-copy::before{content:"["}
.tc-copy::after{content:"]"}
.tc-copy:hover,.tc-copy:focus-visible{color:#fff;outline:none}
@media (prefers-reduced-motion:reduce){.tc-cursor{animation:none}}
`;
  var st = document.createElement("style");
  st.id = "tc-css";
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- 3. Разметка ---------- */
  var T = {
    ru: { copy: "копировать", copied: "✓ скопировано", bar: "КОНТАКТЫ", barT: "Показать контакты" },
    en: { copy: "copy", copied: "✓ copied", bar: "CONTACT", barT: "Show contact details" }
  };

  var LINES = [
    { k: "telegram", v: "@Ilin_sec", href: "https://t.me/Ilin_sec", ext: true },
    { k: "email", v: MAIL, href: "mailto:" + MAIL, ext: false, copy: true },
    { k: "github", v: "GhostBetelgeise", href: "https://github.com/GhostBetelgeise", ext: true }
  ];

  var box = document.createElement("div");
  box.className = "tc";
  box.id = "tc";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Contacts");

  var segs = [];
  var copyBtn = null;
  var cursor = document.createElement("span");
  cursor.className = "tc-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.textContent = "▌";

  LINES.forEach(function (L, li) {
    var line = document.createElement("div");
    line.className = "tc-line";
    var k = document.createElement("span"); k.className = "tc-k";
    var a = document.createElement("span"); a.className = "tc-a";
    var v = document.createElement("a"); v.className = "tc-v";
    v.href = L.href;
    v.setAttribute("aria-label", L.k + ": " + L.v);
    if (L.ext) { v.target = "_blank"; v.rel = "noopener"; }
    line.appendChild(k);
    line.appendChild(a);
    line.appendChild(v);

    var seg = { el: v, text: L.v };
    if (L.copy) {
      copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "tc-copy";
      copyBtn.hidden = true;
      line.appendChild(copyBtn);
      seg.done = function () { copyBtn.hidden = false; };
    }
    box.appendChild(line);

    segs.push({ el: k, text: L.k, newLine: li > 0 });
    segs.push({ el: a, text: "→" });
    segs.push(seg);
  });
  root.appendChild(box);

  /* ---------- 4. Тексты и копирование ---------- */
  var copied = false, copyTimer = null;

  function paint() {
    var t = T[getLang()];
    copyBtn.textContent = copied ? t.copied : t.copy;
    if (barBtn) {
      barBtn.querySelector(".bar-contact-t").textContent = t.bar;
      barBtn.title = t.barT;
    }
  }
  paint();
  window.addEventListener("langchange", paint);

  copyBtn.addEventListener("click", function () {
    function done() {
      copied = true;
      paint();
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { copied = false; paint(); }, 1800);
    }
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = MAIL;
        ta.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        done();
      } catch (e) { location.href = "mailto:" + MAIL; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(MAIL).then(done, fallback);
    else fallback();
  });

  /* ---------- 5. Печать, как в терминале ---------- */
  var started = false;

  function fillAll() {
    segs.forEach(function (s) {
      s.el.textContent = s.text;
      if (s.done) s.done();
    });
    segs[segs.length - 1].el.after(cursor);
  }

  function typeAll() {
    var si = 0, ci = 0;
    function step() {
      var s = segs[si];
      if (ci === 0) s.el.after(cursor);
      ci++;
      s.el.textContent = s.text.slice(0, ci);
      var delay = 34 + Math.random() * 26;
      if (ci >= s.text.length) {
        si++;
        ci = 0;
        if (s.done) s.done();
        var next = segs[si];
        if (!next) return;
        delay = next.newLine ? 420 : 110;
      }
      setTimeout(step, delay);
    }
    step();
  }

  function start() {
    if (started) return;
    started = true;
    if (reduced) fillAll();
    else typeAll();
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      setTimeout(start, 250);
    }, { threshold: 0.6 });
    io.observe(box);
  } else {
    start();
  }

  if (barBtn) {
    barBtn.addEventListener("click", function () {
      root.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      setTimeout(start, reduced ? 0 : 450);
    });
  }
})();