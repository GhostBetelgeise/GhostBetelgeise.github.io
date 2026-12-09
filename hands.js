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

    // x основания, угол раскрытой, угол сжатой, длина, изгиб внутрь, ширина
    const CLAWS = [
      [62, -24, 3, 70, 6, 9],
      [78, -10, 1, 98, 4, 9],
      [96, 4, 0, 108, -2, 9],
      [113, 17, -1, 90, -6, 9],
    ];
    const THUMB = [130, 64, 35, 64, -4, 11];
    const REACH = 0.22;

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
      mctx.scale(1, 1 + REACH * (1 - e));
      clawPath(L, k, w);
      mctx.fill();
      mctx.restore();
    }

    // e: 1 = рука раскрыта, 0 = когти сомкнуты вокруг пилюли
    function sampleMask(mirror, e) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, HW, HH);
      if (mirror) { mctx.translate(HW, 0); mctx.scale(-1, 1); }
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
        e: 1, target: 1, lastE: -1, lum: null, hover: false, dim: false,
        noise: Float32Array.from({ length: n }, function () { return Math.random(); }),
        ch: Uint8Array.from({ length: n }, function () { return Math.floor(Math.random() * GLYPHS.length); }),
      };
      HANDS.push(h);
      return h;
    }

    function applyTargets() {
      HANDS.forEach(function (h) {
        const selected = focus === h.side;
        h.dim = !!focus && !selected;
        let grip = selected ? 1 : 0;
        if (!selected && h.hover) grip = 0.55;
        h.target = 1 - grip;
        h.hintEl.textContent = selected ? h.side + " pill · выбрана"
          : (h.dim ? "вернуть" : h.side + " pill · нажми");
      });
    }

    function setFocus(side) {
      focus = side;
      document.body.dataset.focus = side || "";
      applyTargets();
    }

    function renderHand(h, t) {
      h.e += (h.target - h.e) * (reducedMotion ? 1 : 0.12);
      if (Math.abs(h.target - h.e) < 0.003) h.e = h.target;
      if (h.e !== h.lastE) { h.lum = sampleMask(h.mirror, h.e); h.lastE = h.e; }

      const grip = 1 - h.e;
      const c = h.ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, h.cv.width, h.cv.height);
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.font = (CELL + 1) + "px monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";

      const pillScale = 1 - 0.3 * grip;
      const pHalf = PILL.half * pillScale;
      const pR = PILL.r * pillScale;
      const pillAlpha = h.dim ? 0.28 : 0.6 - 0.25 * grip;
      const visible = 0.6 + 0.4 * (1 - grip);
      const tilt = PILL.tilt * Math.PI / 180;
      const cos = Math.cos(tilt), sin = Math.sin(tilt);

      for (let r = 0; r < ROWS; r++) {
        for (let col = 0; col < COLS; col++) {
          const i = r * COLS + col;
          const x = col * CELL + CELL / 2;
          const y = r * CELL + CELL / 2;

          // рука поверх пилюли
          const lum = h.lum[i];
          if (lum >= 0.02 && !(lum < 0.97 && h.noise[i] > lum)) {
            const d = Math.hypot(x - 90, y - 85);
            const f = clamp((d - 40) / 75, 0, 1);
            if (Math.random() < 0.05 + 0.12 * f) h.ch[i] = Math.floor(Math.random() * GLYPHS.length);
            const wave = (Math.sin(t * 0.004 - d * 0.07) + 1) / 2;
            let s = 12 + 68 * f;
            let l = 20 + 34 * f + wave * 16 * (0.3 + f) + 10 * grip * f;
            if (Math.random() < 0.015) { s = 70; l = 78; }
            c.fillStyle = "hsl(" + h.hue + "," + s + "%," + l + "%)";
            c.fillText(GLYPHS[h.ch[i]], x, y);
            continue;
          }

          // пилюля
          const ux = h.mirror ? HW - x : x;
          const dx = ux - PILL.x, dy = y - PILL.y;
          const lx = dx * cos - dy * sin;
          const ly = dx * sin + dy * cos;
          const px = clamp(lx, -pHalf, pHalf);
          const dist = Math.hypot(lx - px, ly);

          if (dist <= pR) {
            if (h.noise[i] > visible) continue;
            if (Math.random() < 0.08) h.ch[i] = Math.floor(Math.random() * GLYPHS.length);
            const flick = 0.6 + 0.4 * Math.sin(t * 0.008 + i);
            c.globalAlpha = pillAlpha * (grip > 0.5 ? flick : 1);
            c.fillStyle = lx > 0
              ? "hsl(" + h.hue + ",90%,62%)"
              : "hsl(" + h.hue + ",45%,34%)";
            c.fillText(lx > 0 && grip < 0.5 ? "▓" : GLYPHS[h.ch[i]], x, y);
            c.globalAlpha = 1;
            continue;
          }

          // слабое свечение вокруг схваченной пилюли
          if (grip > 0.3 && dist <= pR + 10 && h.noise[i] < 0.4) {
            const flick = 0.5 + 0.5 * Math.sin(t * 0.006 + i * 1.7);
            c.globalAlpha = 0.28 * grip * flick;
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
        if (ev.pointerType === "mouse") { h.hover = true; applyTargets(); }
      });
      el.addEventListener("pointerleave", function () { h.hover = false; applyTargets(); });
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