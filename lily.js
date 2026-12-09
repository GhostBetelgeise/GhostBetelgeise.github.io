(function () {
  var root = document.getElementById("contact");
  if (!root || document.getElementById("lily2")) return;

  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var getLang = function () { return window.getLang ? window.getLang() : "ru"; };
  var MAIL = "ilin.sec@yandex.ru";

  /* ---------- 1. Убираем прежнюю лилию со списком под ней ---------- */
  ["lily", "contact-list"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  });
  var barBtn = document.getElementById("bar-contact");
  if (barBtn) {
    var fresh = barBtn.cloneNode(true);
    barBtn.parentNode.replaceChild(fresh, barBtn);
    barBtn = fresh;
  }

  /* ---------- 2. Стили модуля ---------- */
  var css = `
.lily2{display:flex;flex-direction:column;align-items:center}
.lily2-stage{
  position:relative;container-type:inline-size;
  width:min(100%,360px);aspect-ratio:360/340;
  cursor:pointer;-webkit-tap-highlight-color:transparent;
}
.lily2-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.petal{
  position:absolute;display:block;box-sizing:border-box;
  padding:.35em .65em;
  border:1px solid rgba(166,139,224,.45);border-radius:3px;
  background:rgba(9,10,16,.74);color:#e9edf3;
  text-align:center;text-decoration:none;
  font:inherit;font-size:clamp(8px,2.9cqw,10.5px);line-height:1.35;white-space:nowrap;
  cursor:pointer;
  opacity:0;visibility:hidden;
  transform:translate(-50%,-50%) rotate(var(--r,0deg)) scale(.85);
  transition:opacity .35s,visibility 0s .35s,transform .35s,border-color .2s,background .2s;
}
.lily2.open .petal{
  opacity:1;visibility:visible;
  transform:translate(-50%,-50%) rotate(var(--r,0deg));
  transition:opacity .45s var(--d,0s),visibility 0s,transform .45s var(--d,0s),border-color .2s,background .2s;
}
.petal:hover,.petal:focus-visible{border-color:#c9b6ff;background:rgba(40,28,70,.92);outline:none}
.pl-k{display:block;font-size:.88em;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#b79cf0}
.pl-v{display:block;color:#fff}
.lily2-hint{
  -webkit-appearance:none;appearance:none;
  margin-top:6px;padding:4px 10px;border:0;background:none;
  font:600 10px var(--font-text);letter-spacing:.12em;text-transform:uppercase;
  color:#9a82d4;cursor:pointer;
}
.lily2-hint:hover{color:#c9b6ff}
`;
  var st = document.createElement("style");
  st.id = "lily2-css";
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- 3. Разметка ---------- */
  var T = {
    ru: { open: "раскрыть цветок", close: "свернуть", copied: "✓ скопировано", mail: "ПОЧТА", copyT: "Скопировать адрес", bar: "КОНТАКТЫ", barT: "Показать контакты" },
    en: { open: "open the flower", close: "close", copied: "✓ copied", mail: "EMAIL", copyT: "Copy the address", bar: "CONTACT", barT: "Show contact details" }
  };

  var wrap = document.createElement("div");
  wrap.className = "lily2";
  wrap.id = "lily2";
  var stage = document.createElement("div");
  stage.className = "lily2-stage";
  var cv = document.createElement("canvas");
  stage.appendChild(cv);

  var plates = {};
  [
    { key: "tg", href: "https://t.me/Ilin_sec", name: "TELEGRAM", v: "@Ilin_sec", delay: ".25s" },
    { key: "mail", href: "", name: "", v: "ilin.sec@<br>yandex.ru", delay: ".4s" },
    { key: "gh", href: "https://github.com/GhostBetelgeise", name: "GITHUB", v: "GhostBetelgeise", delay: ".55s" }
  ].forEach(function (c) {
    var el = document.createElement(c.href ? "a" : "button");
    el.className = "petal";
    el.style.setProperty("--d", c.delay);
    if (c.href) { el.href = c.href; el.target = "_blank"; el.rel = "noopener"; }
    else { el.type = "button"; }
    el.innerHTML = '<span class="pl-k"></span><span class="pl-v">' + c.v + "</span>";
    el.querySelector(".pl-k").textContent = c.name;
    plates[c.key] = el;
    stage.appendChild(el);
  });

  var hint = document.createElement("button");
  hint.type = "button";
  hint.className = "lily2-hint";
  wrap.appendChild(stage);
  wrap.appendChild(hint);
  root.appendChild(wrap);

  /* ---------- 4. Состояние и тексты ---------- */
  var open = false, hover = false, copied = false, copyTimer = null;

  function paint() {
    var t = T[getLang()];
    hint.textContent = open ? t.close : t.open;
    hint.setAttribute("aria-expanded", open ? "true" : "false");
    plates.mail.querySelector(".pl-k").textContent = copied ? t.copied : t.mail;
    plates.mail.title = t.copyT;
    plates.mail.setAttribute("aria-label", t.copyT + ": " + MAIL);
    if (barBtn) {
      barBtn.querySelector(".bar-contact-t").textContent = t.bar;
      barBtn.title = t.barT;
    }
  }
  paint();
  window.addEventListener("langchange", paint);

  function setOpen(v) {
    if (v === open) return;
    open = v;
    wrap.classList.toggle("open", open);
    paint();
    window.dispatchEvent(new CustomEvent("handstage", { detail: { stage: open ? "bloom" : "fold", side: "purple" } }));
  }

  hint.addEventListener("click", function () { setOpen(!open); });
  stage.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".petal")) return;
    setOpen(!open);
  });
  stage.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
  stage.addEventListener("pointerleave", function () { hover = false; });

  if (barBtn) {
    barBtn.addEventListener("click", function () {
      root.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      setTimeout(function () { setOpen(true); }, reduced ? 0 : 450);
    });
  }

  // копирование почты по нажатию на лепесток
  plates.mail.addEventListener("click", function () {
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

  /* ---------- 5. Геометрия цветка ---------- */
  var RAD = Math.PI / 180;
  var W = 360, H = 340, CELL = 6;
  var COLS = Math.floor(W / CELL), ROWS = Math.floor(H / CELL);
  var CX = 180, CY = 205, STEPS = 24;
  var GLYPHS = "01アイウエオカキクケコサシスセソ<>/{}#$%=+*";
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

    // два задних лепестка для объёма и три подписанных
  // t — на какой доле длины лепестка стоит подпись, dy — сдвиг вниз
  var PET = [
    { a: -28, len: 104, wd: 24, br: 170 },
    { a: 28, len: 104, wd: 24, br: 170 },
    { a: -60, len: 128, wd: 30, br: 215, key: "tg", t: 0.66, dy: 14 },
    { a: 60, len: 128, wd: 30, br: 215, key: "gh", t: 0.66, dy: 14 },
    { a: 0, len: 134, wd: 34, br: 250, key: "mail", t: 0.62, dy: 0 }
  ];

  function geo(p, b) {
    var f = 0.12 + 0.88 * b;
    return { ang: p.a * f, len: p.len * (0.78 + 0.22 * b), wd: p.wd * (0.7 + 0.3 * b) };
  }

  var TILT = 6; // наклон подписей в градусах (0 — строго горизонтально)

  // плашки с контактами следуют за лепестками при раскрытии
  function place(b) {
    PET.forEach(function (p) {
      if (!p.key) return;
      var g = geo(p, b), th = g.ang * RAD;
      var x = CX + Math.sin(th) * g.len * p.t;
      var y = CY - Math.cos(th) * g.len * p.t + p.dy * b;
      var rot = p.a < 0 ? TILT * b : (p.a > 0 ? -TILT * b : 0);
      var el = plates[p.key];
      el.style.left = (x / W * 100).toFixed(2) + "%";
      el.style.top = (y / H * 100).toFixed(2) + "%";
      el.style.setProperty("--r", rot.toFixed(1) + "deg");
    });
  }
  place(0);

  /* ---------- 6. Рисование из кодовых знаков ---------- */
  try {
    cv.width = W * 2;
    cv.height = H * 2;
    var ctx = cv.getContext("2d");
    var mask = document.createElement("canvas");
    mask.width = W;
    mask.height = H;
    var mctx = mask.getContext("2d", { willReadFrequently: true });

    function shape(x, y, ang, len, wd, curl, b0, b1, gch) {
      mctx.save();
      mctx.translate(x, y);
      mctx.rotate(ang);
      var g = mctx.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0, "rgb(255," + gch + "," + b0 + ")");
      g.addColorStop(1, "rgb(255," + gch + "," + b1 + ")");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.moveTo(0, 0);
      mctx.bezierCurveTo(wd, -len * 0.25, wd * 0.9 + curl * 0.4, -len * 0.75, curl, -len);
      mctx.bezierCurveTo(-wd * 0.9 + curl * 0.4, -len * 0.75, -wd, -len * 0.25, 0, 0);
      mctx.closePath();
      mctx.fill();
      mctx.restore();
    }

    function draw(b) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, W, H);

      mctx.strokeStyle = "rgb(255,255,70)";
      mctx.lineWidth = 8;
      mctx.lineCap = "round";
      mctx.beginPath();
      mctx.moveTo(CX, CY + 6);
      mctx.quadraticCurveTo(CX + 22, 280, CX - 8, 336);
      mctx.stroke();

      shape(189, 270, -62 * RAD, 78, 11, -14, 40, 170, 255);
      shape(184, 307, 58 * RAD, 70, 10, 12, 40, 150, 255);

      PET.forEach(function (p) {
        var g = geo(p, b);
        var sg = p.a < 0 ? -1 : (p.a > 0 ? 1 : 0);
        shape(CX, CY, g.ang * RAD, g.len, g.wd, sg * g.len * 0.2 * b, 45, p.br, 0);
      });

      if (b > 0.3) {
        var s = (b - 0.3) / 0.7;
        mctx.lineWidth = 2.4;
        [-34, -20, -8, 8, 20, 34].forEach(function (d) {
          var a = d * RAD * s, len = 28 + 20 * s;
          var x = CX + Math.sin(a) * len, y = CY - Math.cos(a) * len;
          mctx.strokeStyle = "rgb(255,0,150)";
          mctx.beginPath(); mctx.moveTo(CX, CY); mctx.lineTo(x, y); mctx.stroke();
          mctx.fillStyle = "rgb(255,0,255)";
          mctx.beginPath(); mctx.arc(x, y, 3, 0, Math.PI * 2); mctx.fill();
        });
      }
    }

    function sample(b) {
      draw(b);
      var d = mctx.getImageData(0, 0, W, H).data;
      var n = COLS * ROWS;
      var lum = new Float32Array(n), br = new Float32Array(n), stm = new Uint8Array(n);
      for (var r = 0; r < ROWS; r++) {
        for (var c = 0; c < COLS; c++) {
          var x = Math.floor(c * CELL + CELL / 2), y = Math.floor(r * CELL + CELL / 2);
          var p = (y * W + x) * 4, i = r * COLS + c;
          lum[i] = d[p] / 255;
          stm[i] = d[p + 1] > 128 ? 1 : 0;
          br[i] = d[p + 2] / 255;
        }
      }
      return { lum: lum, br: br, st: stm };
    }

    var cache = [];
    function getMask(b) {
      var k = Math.round(b * STEPS);
      return cache[k] || (cache[k] = sample(k / STEPS));
    }

    var colCache = {};
    function hsl(h, s, l) {
      var key = h + "," + Math.round(s) + "," + Math.round(l);
      return colCache[key] || (colCache[key] = "hsl(" + h + "," + Math.round(s) + "%," + Math.round(l) + "%)");
    }

    var N = COLS * ROWS;
    var noise = new Float32Array(N), chs = new Uint8Array(N);
    for (var q = 0; q < N; q++) {
      noise[q] = Math.random();
      chs[q] = Math.floor(Math.random() * GLYPHS.length);
    }
    var bloom = 0, visible = true, lastDraw = 0;

    function render(t) {
      var M = getMask(bloom);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.font = (CELL + 1) + "px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (var r = 0; r < ROWS; r++) {
        for (var c = 0; c < COLS; c++) {
          var i = r * COLS + c;
          var lum = M.lum[i];
          if (lum < 0.02 || (lum < 0.97 && noise[i] > lum)) continue;
          if (Math.random() < 0.04) chs[i] = Math.floor(Math.random() * GLYPHS.length);
          var x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
          var cf = M.br[i];
          var wave = (Math.sin(t * 0.002 - y * 0.05 + x * 0.02) + 1) / 2;
          var hue, s, l;
          if (M.st[i]) { hue = 252; s = 28 + 30 * cf; l = 14 + 22 * cf + wave * 5; }
          else { hue = 282; s = 25 + 60 * cf; l = 14 + 32 * cf + wave * 7 + 5 * bloom * cf; }
          ctx.fillStyle = hsl(hue, s, Math.min(l, 58));
          ctx.fillText(GLYPHS.charAt(chs[i]), x, y);
        }
      }
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(stage);

      // цветок раскрывается сам, когда блок доходит до экрана
      var done = false;
      var io = new IntersectionObserver(function (en) {
        if (done || !en[0].isIntersecting) return;
        done = true;
        io.disconnect();
        setTimeout(function () { setOpen(true); }, 500);
      }, { threshold: 0.6 });
      io.observe(stage);
    }

    var last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var target = open ? 1 : (hover ? 0.2 : 0);
      var prev = bloom;
      if (reduced) bloom = target;
      else bloom += clamp(target - bloom, -1.3 * dt, 0.9 * dt);
      if (bloom !== prev) place(bloom);
      if (!visible) return;
      var gap = bloom !== prev ? 33 : (reduced ? 250 : 110);
      if (now - lastDraw >= gap) { render(now); lastDraw = now; }
    }
    requestAnimationFrame(frame);
  } catch (err) {
    // без рисунка плашки с контактами всё равно работают
    wrap.classList.add("open");
    place(1);
  }
})();
