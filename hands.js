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

    // x основания, угол раскрытой, угол сжатой, длина, изгиб, ширина
    const CLAWS = [
      [62, -24, 26, 70, -7, 9],
      [78, -10, 14, 98, -5, 9],
      [96, 4, -8, 108, 3, 9],
      [113, 17, -24, 90, 7, 9],
    ];
    const THUMB = [130, 64, 20, 64, 6, 11];

    // Пилюля и «стол» под рукой
    const PILL = { x: 90, y: 252, half: 18, r: 13, tilt: 12 };
    const TABLE = { x: 90, y: 276, rx: 54, ry: 5 };

    const mask = document.createElement("canvas");
    mask.width = HW;
    mask.height = HH;
    const mctx = mask.getContext("2d", { willReadFrequently: true });

    function clawPath(L, k, w) {
      mctx.beginPath();
      mctx.moveTo(-w, 0);
      mctx.bezierCurveTo(-w, -0.4 * L, -4 + k * 0.3, -0.75 * L, k, -L);
      mctx.bezierCurveTo(4 + k * 0.6, -0.75 * L, w, -0.4 * L, w, 0);
      mctx.closePath();
    }

    function drawClaw(x, y, a, c, L, k, w, e) {
      const ang = (c + (a - c) * e) * Math.PI / 180;
      mctx.save();
      mctx.translate(x, y);
      mctx.rotate(ang);
      mctx.scale(0.85 + 0.15 * e, 0.42 + 0.58 * e);
      clawPath(L, k, w);
      mctx.fill();
      mctx.restore();
    }

    function sampleMask(mirror, e) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, HW, HH);
      if (mirror) { mctx.translate(HW, 0); mctx.scale(-1, 1); }
      // переворот по вертикали: рука свисает сверху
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

      mctx.fillStyle = "#fff";
      CLAWS.forEach(function (cl) { drawClaw(cl[0], 172, cl[1], cl[2], cl[3], cl[4], cl[5], e); });
      drawClaw(THUMB[0], 214, THUMB[1], THUMB[2], THUMB[3], THUMB[4], THUMB[5], e);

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

    function makeHand(el) {
      const side = el.dataset.side;
      const cv = document.createElement("canvas");
      cv.width = HW * 2;
      cv.height = HH * 2;
      el.prepend(cv);

      const hint = document.createElement("span");
      hint.className = "hand-hint";
      hint.textContent = side === "red" ? "red pill · нажми" : "blue pill · нажми";
      el.append(hint);

      el.setAttribute("role", "button");
      el.tabIndex = 0;
      el.setAttribute("aria-label", side === "red" ? "Выбрать красную таблетку" : "Выбрать синюю таблетку");

      const n = COLS * ROWS;
      const h = {
        el: el, side: side, cv: cv, ctx: cv.getContext("2d"),
        hue: side === "red" ? 355 : 215,
        mirror: side === "red",
        e: 0, target: 0, lastE: -1, lum: null,
        noise: Float32Array.from({ length: n }, function () { return Math.random(); }),
        ch: Uint8Array.from({ length: n }, function () { return Math.floor(Math.random() * GLYPHS.length); }),
      };
      HANDS.push(h);
      return h;
    }

    function renderHand(h, t) {
      h.e += (h.target - h.e) * (reducedMotion ? 1 : 0.1);
      if (Math.abs(h.target - h.e) < 0.003) h.e = h.target;
      if (h.e !== h.lastE) { h.lum = sampleMask(h.mirror, h.e); h.lastE = h.e; }

      const c = h.ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, h.cv.width, h.cv.height);
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.font = (CELL + 1) + "px monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";

      const pillAlpha = 0.3 + 0.7 * h.e;
      const pulse = Math.sin(t * 0.004) * 6;
      const tilt = PILL.tilt * Math.PI / 180;
      const cos = Math.cos(tilt), sin = Math.sin(tilt);

      for (let r = 0; r < ROWS; r++) {
        for (let col = 0; col < COLS; col++) {
          const i = r * COLS + col;
          const x = col * CELL + CELL / 2;
          const y = r * CELL + CELL / 2;

          // пилюля
          const ux = h.mirror ? HW - x : x;
          const dx = ux - PILL.x, dy = y - PILL.y;
          const lx = dx * cos - dy * sin;
          const ly = dx * sin + dy * cos;
          const px = clamp(lx, -PILL.half, PILL.half);
          if (Math.hypot(lx - px, ly) <= PILL.r) {
            if (Math.random() < 0.08) h.ch[i] = Math.floor(Math.random() * GLYPHS.length);
            c.globalAlpha = pillAlpha;
            c.fillStyle = lx > 0
              ? "hsl(" + h.hue + ",90%," + (58 + pulse * h.e) + "%)"
              : "hsl(" + h.hue + ",45%,34%)";
            c.fillText(lx > 0 ? "▓" : GLYPHS[h.ch[i]], x, y);
            c.globalAlpha = 1;
            continue;
          }

          // «стол» под пилюлей
          const tx = (x - TABLE.x) / TABLE.rx, ty = (y - TABLE.y) / TABLE.ry;
          if (tx * tx + ty * ty <= 1) {
            if (h.noise[i] < 0.7) {
              c.fillStyle = "hsl(" + h.hue + ",30%," + (16 + 8 * (1 - Math.abs(tx))) + "%)";
              c.fillText(h.noise[i] < 0.35 ? "·" : "-", x, y);
            }
            continue;
          }

          // рука
          const lum = h.lum[i];
          if (lum < 0.02) continue;
          if (lum < 0.97 && h.noise[i] > lum) continue;

          const d = Math.hypot(x - 90, y - 85);
          const f = clamp((d - 40) / 75, 0, 1);

          if (Math.random() < 0.05 + 0.12 * f) h.ch[i] = Math.floor(Math.random() * GLYPHS.length);

          const wave = (Math.sin(t * 0.004 - d * 0.07) + 1) / 2;
          let s = 12 + 68 * f;
          let l = 20 + 34 * f + wave * 16 * (0.3 + f);
          if (Math.random() < 0.015) { s = 70; l = 78; }
          c.fillStyle = "hsl(" + h.hue + "," + s + "%," + l + "%)";
          c.fillText(GLYPHS[h.ch[i]], x, y);
        }
      }
    }

    handsBox.removeAttribute("aria-hidden");
    let focus = null;

    function setFocus(side) {
      focus = side;
      document.body.dataset.focus = side || "";
      HANDS.forEach(function (h) { h.target = (!side || h.side === side) ? 1 : 0; });
    }

    document.querySelectorAll(".hand").forEach(function (el, i) {
      const h = makeHand(el);
      const toggle = function () { setFocus(focus === h.side ? null : h.side); };
      el.addEventListener("click", toggle);
      el.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(); }
      });
      if (reducedMotion) h.target = 1;
      else setTimeout(function () { if (!focus) h.target = 1; }, 400 + i * 500);
    });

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