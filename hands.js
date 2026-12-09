(function () {
  const handsBox = document.querySelector(".hands");
  if (!handsBox) return;

  function fail(err) {
    handsBox.textContent = "Ошибка рук: " + (err && err.message ? err.message : err);
    handsBox.style.cssText = "color:#c2434f;font:12px monospace;padding:8px;text-align:center";
  }

  try {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const HW = 200, HH = 310, CELL = 6;
    const COLS = Math.floor(HW / CELL), ROWS = Math.floor(HH / CELL);
    const GLYPHS = "01アイウエオカキクケコサシスセソ<>/{}#$%=+*";
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const smooth = (t) => t * t * (3 - 2 * t);

    // Рука свисает сверху. Координаты экранные (y вниз).
    // Пальцы: основание, веер, длина, полуширина, сторона загиба внутрь
    const FINGERS = [
      { x: 62,  y: 138, fan: -14, L: 62, w: 7,   s: 1 },
      { x: 86,  y: 138, fan: -6,  L: 84, w: 8,   s: 1 },
      { x: 110, y: 138, fan: 3,   L: 96, w: 8.5, s: -1 },
      { x: 134, y: 138, fan: 11,  L: 84, w: 8,   s: -1 },
      { x: 146, y: 88,  fan: 55,  L: 62, w: 9,   s: -1, thumb: true },
    ];
    const FR = [0.42, 0.33, 0.25];
    const SEG_B = [20, 100, 190];

    const PILL = { x0: 100, x1: 94, y0: 268, y1: 116, half: 9, r: 6.5, tilt: 12 };
    const TABLE = { x: 100, y: 286, rx: 46, ry: 4 };

    const mask = document.createElement("canvas");
    mask.width = HW;
    mask.height = HH;
    const mctx = mask.getContext("2d", { willReadFrequently: true });

    function seg(x0, y0, w0, x1, y1, w1) {
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      mctx.beginPath();
      mctx.moveTo(x0 + nx * w0, y0 + ny * w0);
      mctx.lineTo(x1 + nx * w1, y1 + ny * w1);
      mctx.lineTo(x1 - nx * w1, y1 - ny * w1);
      mctx.lineTo(x0 - nx * w0, y0 - ny * w0);
      mctx.closePath();
      mctx.fill();
      mctx.beginPath();
      mctx.arc(x0, y0, w0, 0, Math.PI * 2);
      mctx.fill();
    }

    // k: 0 = рука раскрыта, 1 = кулак
    function drawFinger(f, k) {
      const open = [f.fan, f.fan + f.s * 8, f.fan + f.s * 16];
      const closed = f.thumb ? [-30, -70, -110] : [f.s * 60, f.s * 150, f.s * 220];
      const ws = [f.w, f.w * 0.85, f.w * 0.6, f.w * 0.15];
      let px = f.x, py = f.y;
      for (let j = 0; j < 3; j++) {
        const a = (open[j] + (closed[j] - open[j]) * k) * Math.PI / 180;
        const len = f.L * FR[j];
        const nx = px + Math.sin(a) * len;
        const ny = py + Math.cos(a) * len;
        mctx.fillStyle = "rgb(255,0," + SEG_B[j] + ")";
        seg(px, py, ws[j], nx, ny, ws[j + 1]);
        px = nx; py = ny;
      }
    }

    function sampleMask(mirror, k) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, HW, HH);
      if (mirror) mctx.setTransform(-1, 0, 0, 1, HW, 0);

      // ладонь и предплечье: белый цвет, запястье растворяется у верхнего края
      const g = mctx.createLinearGradient(0, 0, 0, 70);
      g.addColorStop(0, "#000");
      g.addColorStop(1, "#fff");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.moveTo(72, 0);
      mctx.lineTo(128, 0);
      mctx.bezierCurveTo(128, 30, 132, 44, 142, 62);
      mctx.bezierCurveTo(152, 80, 156, 108, 150, 138);
      mctx.lineTo(50, 138);
      mctx.bezierCurveTo(44, 108, 48, 80, 58, 62);
      mctx.bezierCurveTo(68, 44, 72, 30, 72, 0);
      mctx.closePath();
      mctx.fill();

      // пальцы: R=255, G=0, B кодирует сустав
      FINGERS.forEach(function (f) { drawFinger(f, k); });

      const data = mctx.getImageData(0, 0, HW, HH).data;
      const n = COLS * ROWS;
      const lum = new Float32Array(n), fing = new Float32Array(n), segv = new Float32Array(n);
      for (let r = 0; r < ROWS; r++) {
        for (let col = 0; col < COLS; col++) {
          const x = Math.floor(col * CELL + CELL / 2);
          const y = Math.floor(r * CELL + CELL / 2);
          const p = (y * HW + x) * 4;
          const i = r * COLS + col;
          lum[i] = data[p] / 255;
          fing[i] = (data[p] - data[p + 1]) / 255;
          segv[i] = data[p + 2] / 255;
        }
      }
      return { lum: lum, fing: fing, seg: segv };
    }

    const HANDS = [];
    let focus = null;

    function makeHand(el) {
      const side = el.dataset.side;
      const cv = document.createElement("canvas");
      cv.width = HW * 2;
      cv.height = HH * 2;
      el.prepend(cv);

      const hint = document.createElement("span");
      hint.className = "hand-hint";
      el.append(hint);

      el.setAttribute("role", "button");
      el.tabIndex = 0;
      el.setAttribute("aria-label", side === "red" ? "Выбрать красную таблетку" : "Выбрать синюю таблетку");

      const n = COLS * ROWS;
      const h = {
        el: el, side: side, cv: cv, ctx: cv.getContext("2d"), hintEl: hint,
        hue: side === "red" ? 355 : 215,
        mirror: side === "red",
        rise: 0, curl: 0, lastCurl: -1, m: null,
        hover: false, sel: false, dim: false,
        noise: Float32Array.from({ length: n }, function () { return Math.random(); }),
        ch: Uint8Array.from({ length: n }, function () { return Math.floor(Math.random() * GLYPHS.length); }),
      };
      HANDS.push(h);
      return h;
    }

    function applyTargets() {
      HANDS.forEach(function (h) {
        h.sel = focus === h.side;
        h.dim = !!focus && !h.sel;
        h.hintEl.textContent = h.sel ? h.side + " pill · выбрана"
          : (h.dim ? "вернуть" : h.side + " pill · нажми");
      });
    }

    function setFocus(side) {
      focus = side;
      document.body.dataset.focus = side || "";
      applyTargets();
    }

    function stepHand(h) {
      const sR = reducedMotion ? 1 : 0.1;
      const sC = reducedMotion ? 1 : 0.09;
      const hoverOn = h.hover && !focus;

      let riseT = h.sel ? 1 : (hoverOn ? 0.4 : 0);
      let curlT;
      if (h.sel) {
        curlT = 1;
      } else {
        curlT = hoverOn ? 0.25 : 0;
        if (h.curl > curlT + 0.03) riseT = Math.max(riseT, h.rise);
      }

      h.rise += clamp(riseT - h.rise, -sR, sR);
      if (h.sel && h.rise < 0.98) curlT = 0;
      if (hoverOn && h.rise < 0.38) curlT = 0;
      h.curl += clamp(curlT - h.curl, -sC, sC);
    }

    function renderHand(h, t) {
      stepHand(h);
      const er = smooth(h.rise);
      const ec = smooth(h.curl);
      if (h.curl !== h.lastCurl) { h.m = sampleMask(h.mirror, ec); h.lastCurl = h.curl; }
      const M = h.m;

      const c = h.ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, h.cv.width, h.cv.height);
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.font = (CELL + 1) + "px monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";

      const pillX = PILL.x0 + (PILL.x1 - PILL.x0) * er;
      const pillY = PILL.y0 + (PILL.y1 - PILL.y0) * er;
      const pScale = 1 - 0.25 * ec;
      const pHalf = PILL.half * pScale;
      const pR = PILL.r * pScale;
      const pillAlpha = h.dim ? 0.28 : (0.6 + 0.4 * er) * (1 - 0.6 * ec);
      const visible = 1 - 0.4 * ec;
      const tilt = PILL.tilt * Math.PI / 180;
      const cos = Math.cos(tilt), sin = Math.sin(tilt);

      for (let r = 0; r < ROWS; r++) {
        for (let col = 0; col < COLS; col++) {
          const i = r * COLS + col;
          const x = col * CELL + CELL / 2;
          const y = r * CELL + CELL / 2;

          const ux = h.mirror ? HW - x : x;
          const dx = ux - pillX, dy = y - pillY;
          const lx = dx * cos - dy * sin;
          const ly = dx * sin + dy * cos;
          const px = clamp(lx, -pHalf, pHalf);
          const dist = Math.hypot(lx - px, ly);

          // пилюля (поверх руки; в кулаке видна только часть символов)
          if (dist <= pR && h.noise[i] <= visible) {
            if (Math.random() < 0.08) h.ch[i] = Math.floor(Math.random() * GLYPHS.length);
            const flick = ec > 0.5 ? 0.6 + 0.4 * Math.sin(t * 0.008 + i) : 1;
            c.globalAlpha = pillAlpha * flick;
            c.fillStyle = lx > 0 ? "hsl(" + h.hue + ",90%,62%)" : "hsl(" + h.hue + ",45%,34%)";
            c.fillText(lx > 0 && ec < 0.5 ? "▓" : GLYPHS[h.ch[i]], x, y);
            c.globalAlpha = 1;
            continue;
          }

          // рука
          const lum = M.lum[i];
          if (lum >= 0.02 && !(lum < 0.97 && h.noise[i] > lum)) {
            const isFinger = M.fing[i] > 0.5;
            if (Math.random() < (isFinger ? 0.16 : 0.05)) h.ch[i] = Math.floor(Math.random() * GLYPHS.length);
            const wave = (Math.sin(t * 0.004 - y * 0.05) + 1) / 2;
            let s, l;
            if (isFinger) {
              const tip = clamp(M.seg[i] * 1.2, 0, 1);
              s = 45 + 40 * tip;
              l = 34 + 30 * tip + wave * 16 + 8 * ec;
            } else {
              const yy = clamp(y / 140, 0, 1);
              s = 12 + 10 * yy;
              l = 14 + wave * 12 + yy * 6;
            }
            if (Math.random() < 0.012) { s = 70; l = 78; }
            c.fillStyle = "hsl(" + h.hue + "," + s + "%," + l + "%)";
            c.fillText(GLYPHS[h.ch[i]], x, y);
            continue;
          }

          // слабое свечение вокруг сжатой пилюли
          if (ec > 0.3 && dist <= pR + 7 && h.noise[i] < 0.35) {
            const flick = 0.5 + 0.5 * Math.sin(t * 0.006 + i * 1.7);
            c.globalAlpha = 0.28 * ec * flick;
            c.fillStyle = "hsl(" + h.hue + ",85%,60%)";
            c.fillText(GLYPHS[h.ch[i]], x, y);
            c.globalAlpha = 1;
            continue;
          }

          // «стол»
          const tx = (x - TABLE.x) / TABLE.rx, ty = (y - TABLE.y) / TABLE.ry;
          if (tx * tx + ty * ty <= 1 && h.noise[i] < 0.7) {
            c.fillStyle = "hsl(" + h.hue + ",30%," + (16 + 8 * (1 - Math.abs(tx))) + "%)";
            c.fillText(h.noise[i] < 0.35 ? "·" : "-", x, y);
          }
        }
      }
    }

    handsBox.removeAttribute("aria-hidden");

    document.querySelectorAll(".hand").forEach(function (el) {
      const h = makeHand(el);
      const toggle = function () { setFocus(focus === h.side ? null : h.side); };
      el.addEventListener("click", toggle);
      el.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(); }
      });
      el.addEventListener("pointerenter", function (ev) {
        if (ev.pointerType === "mouse") h.hover = true;
      });
      el.addEventListener("pointerleave", function () { h.hover = false; });
    });
    applyTargets();

    setInterval(function () {
      if (document.hidden) return;
      try {
        const t = performance.now();
        HANDS.forEach(function (h) { renderHand(h, t); });
      } catch (err) { fail(err); }
    }, reducedMotion ? 250 : 60);
  } catch (err) {
    fail(err);
  }
})();