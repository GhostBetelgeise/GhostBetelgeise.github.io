(function () {
  const handsBox = document.querySelector(".hands");
  if (!handsBox) return;

  function fail(err) {
    handsBox.textContent = "Ошибка рук: " + (err && err.message ? err.message : err);
    handsBox.style.cssText = "color:#c2434f;font:12px monospace;padding:8px;text-align:center";
  }

  try {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const HW = 180, HH = 300, CELL = 8;
    const COLS = Math.floor(HW / CELL), ROWS = Math.floor(HH / CELL);
    const GLYPHS = "01アイウエオカキクケコサシスセソ<>/{}#$%=+*";
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const smooth = (t) => t * t * (3 - 2 * t);

    // Пальцы: основание, веер, длина, ширина, сторона загиба внутрь
    const FINGERS = [
      { x: 62,  y: 128, fan: -20, L: 70,  w: 8, s: 1 },
      { x: 78,  y: 128, fan: -8,  L: 98,  w: 8, s: 1 },
      { x: 96,  y: 128, fan: 5,   L: 108, w: 8, s: -1 },
      { x: 113, y: 128, fan: 16,  L: 90,  w: 8, s: -1 },
      { x: 130, y: 86,  fan: 52,  L: 64,  w: 10, s: -1, thumb: true },
    ];
    const FR = [0.42, 0.33, 0.25];

    const PILL = { x: 90, y0: 252, y1: 162, half: 18, r: 13, tilt: 12 };
    const TABLE = { x: 90, y: 276, rx: 54, ry: 5 };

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
      const open = [f.fan, f.fan + f.s * 10, f.fan + f.s * 20];
      const closed = f.thumb ? [-28, -75, -120] : [0, f.s * 110, f.s * 200];
      const ws = [f.w, f.w * 0.85, f.w * 0.6, f.w * 0.15];
      let px = f.x, py = f.y;
      for (let j = 0; j < 3; j++) {
        const a = (open[j] + (closed[j] - open[j]) * k) * Math.PI / 180;
        const len = f.L * FR[j];
        const nx = px + Math.sin(a) * len;
        const ny = py + Math.cos(a) * len;
        seg(px, py, ws[j], nx, ny, ws[j + 1]);
        px = nx; py = ny;
      }
    }

    function sampleMask(mirror, k) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, HW, HH);
      if (mirror) mctx.setTransform(-1, 0, 0, 1, HW, 0);

      // ладонь и предплечье (запястье растворяется у верхнего края)
      mctx.save();
      mctx.translate(0, HH);
      mctx.scale(1, -1);
      const g = mctx.createLinearGradient(0, 170, 0, HH);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.45, "#fff");
      g.addColorStop(1, "#000");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.moveTo(60, 300);
      mctx.bezierCurveTo(58, 262, 50, 238, 48, 214);
      mctx.bezierCurveTo(46, 192, 52, 176, 66, 170);
      mctx.lineTo(118, 170);
      mctx.bezierCurveTo(132, 176, 138, 196, 135, 218);
      mctx.bezierCurveTo(132, 244, 124, 270, 122, 300);
      mctx.closePath();
      mctx.fill();
      mctx.restore();

      mctx.fillStyle = "#fff";
      FINGERS.forEach(function (f) { drawFinger(f, k); });

      const data = mctx.getImageData(0, 0, HW, HH).data;
      const out = new Float32Array(COLS * ROWS);
      for (let r = 0; r < ROWS; r++) {
        for (let col = 0; col < COLS; col++) {
          const x = Math.floor(col * CELL + CELL / 2);
          const y = Math.floor(r * CELL + CELL / 2);
          out[r * COLS + col] = data[(y * HW + x) * 4] / 255;
        }
      }
      return out;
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
        rise: 0, curl: 0, lastCurl: -1, lum: null,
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
      if (h.curl !== h.lastCurl) { h.lum = sampleMask(h.mirror, ec); h.lastCurl = h.curl; }

      const c = h.ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, h.cv.width, h.cv.height);
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.font = (CELL + 1) + "px monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";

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
          const dx = ux - PILL.x, dy = y - pillY;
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
          const lum = h.lum[i];
          if (lum >= 0.02 && !(lum < 0.97 && h.noise[i] > lum)) {
            const d = Math.hypot(x - 90, y - 85);
            const f = clamp((d - 40) / 75, 0, 1);
            if (Math.random() < 0.05 + 0.12 * f) h.ch[i] = Math.floor(Math.random() * GLYPHS.length);
            const wave = (Math.sin(t * 0.004 - d * 0.07) + 1) / 2;
            let s = 12 + 68 * f;
            let l = 20 + 34 * f + wave * 16 * (0.3 + f) + 10 * ec * f;
            if (Math.random() < 0.015) { s = 70; l = 78; }
            c.fillStyle = "hsl(" + h.hue + "," + s + "%," + l + "%)";
            c.fillText(GLYPHS[h.ch[i]], x, y);
            continue;
          }

          // слабое свечение вокруг сжатой пилюли
          if (ec > 0.3 && dist <= pR + 10 && h.noise[i] < 0.4) {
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