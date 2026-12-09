(function () {
  var root = document.getElementById("contact");
  if (!root || document.getElementById("lily2")) return;

  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var getLang = function () { return window.getLang ? window.getLang() : "ru"; };
  var MAIL = "ilin.sec@yandex.ru";

  // геометрия цветка (вид сверху, без ножки)
  var RAD = Math.PI / 180;
  var W = 400, H = 400, CELL = 7;
  var COLS = Math.floor(W / CELL), ROWS = Math.floor(H / CELL);
  var CX = 200, CY = 210, STEPS = 24;
  var GLYPHS = "01アイウエオカキクケコサシスセソ<>/{}#$%=+*";
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- 1. Убираем прежнюю лилию ---------- */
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
.lily2-row{
  position:relative;z-index:2;display:flex;flex-wrap:wrap;justify-content:center;
  gap:8px;min-height:46px;margin:2px 0 6px;
}
.chip{
  display:block;box-sizing:border-box;padding:.4em .7em;
  border:1px solid rgba(166,139,224,.45);border-radius:3px;
  background:rgba(9,10,16,.82);color:#e9edf3;
  text-align:center;text-decoration:none;
  font:inherit;font-size:clamp(8.5px,2.5vw,10.5px);line-height:1.35;white-space:nowrap;
  cursor:pointer;
  opacity:0;visibility:hidden;
  transform:translate(var(--dx,0px),var(--dy,0px)) scale(.2);
  transition:transform .5s ease-in,opacity .35s,visibility 0s .5s,border-color .2s,background .2s;
}
.lily2.open .chip{
  opacity:1;visibility:visible;transform:none;
  transition:transform .75s cubic-bezier(.2,.8,.2,1) var(--d,0s),opacity .4s var(--d,0s),visibility 0s,border-color .2s,background .2s;
}
.chip:hover,.chip:focus-visible{border-color:#c9b6ff;background:rgba(40,28,70,.92);outline:none}
.pl-k{display:block;font-size:.88em;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#b79cf0}
.pl-v{display:block;color:#fff}
.lily2-stage{
  position:relative;width:min(100%,320px);aspect-ratio:1/1;
  cursor:pointer;-webkit-tap-highlight-color:transparent;
}
.lily2-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.lily2-hint{
  -webkit-appearance:none;appearance:none;
  margin-top:2px;padding:4px 10px;border:0;background:none;
  font:600 10px var(--font-text);letter-spacing:.12em;text-transform:uppercase;
  color:#9a82d4;cursor:pointer;
}
.lily2-hint:hover{color:#c9b6ff}
@media (prefers-reduced-motion:reduce){
  .chip,.lily2.open .chip{transition:none;transform:none}
}
`;
  var st = document.createElement("style");
  st.id = "lily2-css";
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- 3. Разметка: ряд плашек, под ним цветок ---------- */
  var T = {
    ru: { open: "раскрыть цветок", close: "свернуть", copied: "✓ скопировано", mail: "ПОЧТА", copyT: "Скопировать адрес", bar: "КОНТАКТЫ", barT: "Показать контакты" },
    en: { open: "open the flower", close: "close", copied: "✓ copied", mail: "EMAIL", copyT: "Copy the address", bar: "CONTACT", barT: "Show contact details" }
  };

  var wrap = document.createElement("div");
  wrap.className = "lily2";
  wrap.id = "lily2";
  var row = document.createElement("div");
  row.className = "lily2-row";

  var chips = {};
  var chipList = [];
  [
    { key: "tg", href: "https://t.me/Ilin_sec", name: "TELEGRAM", v: "@Ilin_sec", delay: ".45s" },
    { key: "mail", href: "", name: "", v: MAIL, delay: ".6s" },
    { key: "gh", href: "https://github.com/GhostBetelgeise", name: "GITHUB", v: "GhostBetelgeise", delay: ".75s" }
  ].forEach(function (c) {
    var el = document.createElement(c.href ? "a" : "button");
    el.className = "chip";
    el.style.setProperty("--d", c.delay);
    if (c.href) { el.href = c.href; el.target = "_blank"; el.rel = "noopener"; }
    else { el.type = "button"; }
    el.innerHTML = '<span class="pl-k"></span><span class="pl-v"></span>';
    el.querySelector(".pl-k").textContent = c.name;
    el.querySelector(".pl-v").textContent = c.v;
    chips[c.key] = el;
    chipList.push(el);
    row.appendChild(el);
  });

  var stage = document.createElement("div");
  stage.className = "lily2-stage";
  var cv = document.createElement("canvas");
  stage.appendChild(cv);

  var hint = document.createElement("button");
  hint.type = "button";
  hint.className = "lily2-hint";

  wrap.appendChild(row);
  wrap.appendChild(stage);
  wrap.appendChild(hint);
  root.appendChild(wrap);

  /* ---------- 4. Состояние, тексты, вылет плашек из цветка ---------- */
  var open = false, hover = false, copied = false, copyTimer = null;

  // на сколько сдвинуть каждую плашку, чтобы в закрытом виде она лежала в центре цветка
  function calcOffsets() {
    var sr = stage.getBoundingClientRect();
    var rr = row.getBoundingClientRect();
    var fx = sr.left + sr.width * CX / W;
    var fy = sr.top + sr.height * CY / H;
    chipList.forEach(function (el) {
      var cx = rr.left + el.offsetLeft + el.offsetWidth / 2;
      var cy = rr.top + el.offsetTop + el.offsetHeight / 2;
      el.style.setProperty("--dx", (fx - cx).toFixed(1) + "px");
      el.style.setProperty("--dy", (fy - cy).toFixed(1) + "px");
    });
  }

  function paint() {
    var t = T[getLang()];
    hint.textContent = open ? t.close : t.open;
    hint.setAttribute("aria-expanded", open ? "true" : "false");
    chips.mail.querySelector(".pl-k").textContent = copied ? t.copied : t.mail;
    chips.mail.title = t.copyT;
    chips.mail.setAttribute("aria-label", t.copyT + ": " + MAIL);
    if (barBtn) {
      barBtn.querySelector(".bar-contact-t").textContent = t.bar;
      barBtn.title = t.barT;
    }
  }
  paint();
  calcOffsets();
  window.addEventListener("langchange", function () { paint(); calcOffsets(); });
  window.addEventListener("resize", calcOffsets);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(calcOffsets);

  function setOpen(v) {
    if (v === open) return;
    open = v;
    calcOffsets();
    wrap.classList.toggle("open", open);
    paint();
    window.dispatchEvent(new CustomEvent("handstage", { detail: { stage: open ? "bloom" : "fold", side: "purple" } }));
  }

  hint.addEventListener("click", function () { setOpen(!open); });
  stage.addEventListener("click", function () { setOpen(!open); });
  stage.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
  stage.addEventListener("pointerleave", function () { hover = false; });

  if (barBtn) {
    barBtn.addEventListener("click", function () {
      root.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      setTimeout(function () { setOpen(true); }, reduced ? 0 : 450);
    });
  }

  // копирование почты по нажатию на плашку
  chips.mail.addEventListener("click", function () {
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

  /* ---------- 5. Лепестки цветка: шесть, внутренние и внешние ---------- */
  var PET = [
    { a: -60, len: 148, wd: 46, br: 190 },
    { a: 60, len: 148, wd: 46, br: 190 },
    { a: 180, len: 148, wd: 46, br: 190 },
    { a: -120, len: 160, wd: 42, br: 230 },
    { a: 120, len: 160, wd: 42, br: 230 },
    { a: 0, len: 164, wd: 42, br: 250 }
  ];

  function geo(p, b) {
    var f = 0.12 + 0.88 * b;
    return { ang: p.a * f, len: p.len * (0.7 + 0.3 * b), wd: p.wd * (0.6 + 0.4 * b) };
  }

  /* ---------- 6. Рисование из кодовых знаков ---------- */
  try {
    cv.width = W * 2;
    cv.height = H * 2;
    var ctx = cv.getContext("2d");
    var mask = document.createElement("canvas");
    mask.width = W;
    mask.height = H;
    var mctx = mask.getContext("2d", { willReadFrequently: true });

    function shape(x, y, ang, len, wd, b0, b1) {
      mctx.save();
      mctx.translate(x, y);
      mctx.rotate(ang);
      var g = mctx.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0, "rgb(255,0," + b0 + ")");
      g.addColorStop(1, "rgb(255,0," + b1 + ")");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.moveTo(0, 0);
      mctx.bezierCurveTo(wd, -len * 0.25, wd * 0.9, -len * 0.75, 0, -len);
      mctx.bezierCurveTo(-wd * 0.9, -len * 0.75, -wd, -len * 0.25, 0, 0);
      mctx.closePath();
      mctx.fill();
      mctx.strokeStyle = "rgb(255,0," + Math.min(255, b1 + 30) + ")";
      mctx.lineWidth = 2;
      mctx.lineCap = "round";
      mctx.beginPath();
      mctx.moveTo(0, -len * 0.12);
      mctx.lineTo(0, -len * 0.82);
      mctx.stroke();
      mctx.restore();
    }

    function draw(b) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, W, H);

      PET.forEach(function (p) {
        var g = geo(p, b);
        shape(CX, CY, g.ang * RAD, g.len, g.wd, 45, p.br);
      });

      // сердцевина: тычинки и пестик
      if (b > 0.35) {
        var s = (b - 0.35) / 0.65;
        mctx.lineWidth = 2.4;
        for (var k = 0; k < 6; k++) {
          var a = (k * 60 + 30) * RAD, len = 20 + 22 * s;
          var x = CX + Math.sin(a) * len, y = CY - Math.cos(a) * len;
          mctx.strokeStyle = "rgb(255,0,150)";
          mctx.beginPath(); mctx.moveTo(CX, CY); mctx.lineTo(x, y); mctx.stroke();
          mctx.fillStyle = "rgb(255,0,255)";
          mctx.beginPath(); mctx.arc(x, y, 3.2, 0, Math.PI * 2); mctx.fill();
        }
        mctx.fillStyle = "rgb(255,0,230)";
        mctx.beginPath(); mctx.arc(CX, CY, 6, 0, Math.PI * 2); mctx.fill();
      }
    }

    function sample(b) {
      draw(b);
      var d = mctx.getImageData(0, 0, W, H).data;
      var n = COLS * ROWS;
      var lum = new Float32Array(n), br = new Float32Array(n);
      for (var r = 0; r < ROWS; r++) {
        for (var c = 0; c < COLS; c++) {
          var x = Math.floor(c * CELL + CELL / 2), y = Math.floor(r * CELL + CELL / 2);
          var p = (y * W + x) * 4, i = r * COLS + c;
          lum[i] = d[p] / 255;
          br[i] = d[p + 2] / 255;
        }
      }
      return { lum: lum, br: br };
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
          var s = 25 + 60 * cf;
          var l = 14 + 32 * cf + wave * 7 + 5 * bloom * cf;
          ctx.fillStyle = hsl(282, s, Math.min(l, 58));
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
      }, { threshold: 0.5 });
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
      if (!visible) return;
      var gap = bloom !== prev ? 33 : (reduced ? 250 : 110);
      if (now - lastDraw >= gap) { render(now); lastDraw = now; }
    }
    requestAnimationFrame(frame);
  } catch (err) {
    // без рисунка плашки с контактами всё равно работают
    wrap.classList.add("open");
  }
})();