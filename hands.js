(function () {
  const handsBox = document.querySelector(".hands");
  if (!handsBox) return;

  function fail(err) {
    handsBox.textContent = "Ошибка рук: " + (err && err.message ? err.message : err);
    handsBox.style.cssText = "color:#c2434f;font:12px monospace;padding:8px;text-align:center";
  }

  try {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---- Скорость и мерцание (меняй здесь) ----
    const RISE_SPEED = 1.0;      // подъём пилюли: доля пути в секунду
    const CURL_SPEED = 0.6;      // сжатие пальцев: доля в секунду
    const RELEASE_BOOST = 1.5;   // во сколько раз быстрее возврат
    const HOVER_DELAY = 150;     // мс до реакции на наведение
    const FLICKER_FINGER = 0.05; // шанс смены символа на пальцах за кадр
    const FLICKER_PALM = 0.02;   // то же для ладони
    const WAVE_SPEED = 0.0022;   // скорость волны свечения
    const MAX_LIGHT = 56;        // потолок яркости символов
    const IDLE_GAP = 110;        // мс между кадрами в покое
    const MOVE_GAP = 33;         // мс между кадрами при движении

    const HW = 180, HH = 306, CELL = 7;
    const COLS = Math.floor(HW / CELL), ROWS = Math.floor(HH / CELL);
    const GLYPHS = "01アイウエオカキクケコサシスセソ<>/{}#$%=+*";
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const smooth = (t) => t * t * (3 - 2 * t);
    const RAD = Math.PI / 180;

    const KNUCKLE_Y = 126;

    const FINGERS = [
      { x: 59,  y: KNUCKLE_Y, fan: -16, L: 78,  w: 6, s: 1,  order: 0 },
      { x: 76,  y: KNUCKLE_Y, fan: -6,  L: 104, w: 7, s: 1,  order: 1 },
      { x: 93,  y: KNUCKLE_Y, fan: 3,   L: 118, w: 7, s: -1, order: 2 },
      { x: 110, y: KNUCKLE_Y, fan: 12,  L: 104, w: 7, s: -1, order: 3 },
      { x: 124, y: 84, L: 78, w: 8.5, thumb: true },
    ];
    const FR = [0.42, 0.33, 0.25];

    const PILL = { x0: 88, x1: 88, y0: 276, y1: 97, half: 10, r: 6.5, tilt: 12 };
    const TABLE = { x: 88, y: 292, rx: 38, ry: 3.5 };
    const MASK_STEPS = 40;

    // состояние рук для звука + события ключевых моментов
    window.HAND_STATE = {};
    function emit(stage, side) {
      window.dispatchEvent(new CustomEvent("handstage", { detail: { stage: stage, side: side } }));
    }

    const mask = document.createElement("canvas");
    mask.width = HW;
    mask.height = HH;
    const mctx = mask.getContext("2d", { willReadFrequently: true });

    function segGrad(x0, y0, w0, x1, y1, w1, b0, b1, mw) {
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const g = mctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgb(255,0," + b0 + ")");
      g.addColorStop(1, "rgb(255,0," + b1 + ")");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.moveTo(x0 + nx * w0, y0 + ny * w0);
      mctx.lineTo(x1 + nx * w1, y1 + ny * w1);
      mctx.lineTo(x1 - nx * w1, y1 - ny * w1);
      mctx.lineTo(x0 - nx * w0, y0 - ny * w0);
      mctx.closePath();
      mctx.fill();
      mctx.fillStyle = "rgb(255,0," + b0 + ")";
      mctx.beginPath();
      mctx.arc(x0, y0, w0 * mw, 0, Math.PI * 2);
      mctx.fill();
    }

    function drawFinger(f, k) {
      const Bs = [10, 90, 170, 255];
      const ws = [f.w, f.w * 0.9, f.w * 0.75, f.w * 0.2];
      let px = f.x, py = f.y;

      if (f.thumb) {
        const e = smooth(clamp(k * 2 - 1, 0, 1));
        const open = [42, 35, 28], closed = [-65, -82, -98];
        for (let j = 0; j < 3; j++) {
          const a = (open[j] + (closed[j] - open[j]) * e) * RAD;
          const len = f.L * FR[j];
          const nx = px + Math.sin(a) * len;
          const ny = py + Math.cos(a) * len;
          segGrad(px, py, ws[j], nx, ny, ws[j + 1], Bs[j], Bs[j + 1], 1);
          px = nx; py = ny;
        }
        return;
      }

      const e = smooth(clamp(k * 1.45 - 0.15 * f.order, 0, 1));
      const A = [95 * e, 8 + 187 * e, 16 + 259 * e];
      const psi = (f.fan * (1 - e) - f.s * 14 * e) * RAD;
      for (let j = 0; j < 3; j++) {
        const ar = A[j] * RAD;
        const v = f.L * FR[j] * Math.cos(ar);
        const nx = px + Math.sin(psi) * v;
        const ny = py + Math.cos(psi) * v;
        const mw = 1 + 0.2 * Math.abs(Math.sin(ar));
        segGrad(px, py, ws[j], nx, ny, ws[j + 1], Bs[j], Bs[j + 1], mw);
        px = nx; py = ny;
      }
    }

    function sampleMask(mirror, k) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, HW, HH);
      if (mirror) mctx.setTransform(-1, 0, 0, 1, HW, 0);

      const g = mctx.createLinearGradient(0, 0, 0, 60);
      g.addColorStop(0, "#000");
      g.addColorStop(1, "#fff");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.moveTo(64, 0);
      mctx.lineTo(116, 0);
      mctx.lineTo(116, 46);
      mctx.bezierCurveTo(118, 54, 126, 62, 130, 78);
      mctx.bezierCurveTo(134, 96, 128, 112, 120, KNUCKLE_Y);
      mctx.lineTo(52, KNUCKLE_Y);
      mctx.bezierCurveTo(52, 96, 58, 70, 62, 46);
      mctx.closePath();
      mctx.fill();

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

    const colCache = new Map();
    function hsl(hue, s, l) {
      const ss = Math.round(s), ll = Math.round(l);
      const key = (hue * 1000 + ss) * 1000 + ll;
      let v = colCache.get(key);
      if (!v) { v = "hsl(" + hue + "," + ss + "%," + ll + "%)"; colCache.set(key, v); }
      return v;
    }

    // Пилюля: двухцветная капсула со швом, бликом и объёмом
    function drawPill(c, hue, cx, cy, half, r, rot, alpha) {
      c.save();
      c.globalAlpha = alpha;
      c.translate(cx, cy);
      c.rotate(rot);

      c.beginPath();
      c.moveTo(-half, -r);
      c.lineTo(half, -r);
      c.arc(half, 0, r, -Math.PI / 2, Math.PI / 2);
      c.lineTo(-half, r);
      c.arc(-half, 0, r, Math.PI / 2, Math.PI * 1.5);
      c.closePath();

      c.save();
      c.clip();
      c.fillStyle = hsl(hue, 78, 48);
      c.fillRect(-half - r, -r, half + r, 2 * r);
      c.fillStyle = hsl(hue, 22, 84);
      c.fillRect(0, -r, half + r, 2 * r);
      const g = c.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, "rgba(255,255,255,.4)");
      g.addColorStop(0.45, "rgba(255,255,255,0)");
      g.addColorStop(1, "rgba(0,0,0,.4)");
      c.fillStyle = g;
      c.fillRect(-half - r, -r, 2 * (half + r), 2 * r);
      c.restore();

      c.strokeStyle = "rgba(0,0,0,.35)";
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(0, -r);
      c.lineTo(0, r);
      c.stroke();

      c.strokeStyle = hsl(hue, 55, 20);
      c.lineWidth = 0.8;
      c.stroke();

      c.restore();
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
        rise: 0, curl: 0, vR: 0, vC: 0, mcache: [], pullPx: null,
        hoverSince: null, sel: false, dim: false,
        visible: true, lastDraw: 0,
        noise: Float32Array.from({ length: n }, function () { return Math.random(); }),
        ch: Uint8Array.from({ length: n }, function () { return Math.floor(Math.random() * GLYPHS.length); }),
      };
      HANDS.push(h);
      return h;
    }

    function getMask(h, ec) {
      const idx = Math.round(ec * MASK_STEPS);
      return h.mcache[idx] || (h.mcache[idx] = sampleMask(h.mirror, idx / MASK_STEPS));
    }

    function warm() {
      for (let a = 0; a < HANDS.length; a++) {
        const h = HANDS[a];
        for (let i = 0; i <= MASK_STEPS; i++) {
          if (!h.mcache[i]) {
            h.mcache[i] = sampleMask(h.mirror, i / MASK_STEPS);
            setTimeout(warm, 30);
            return;
          }
        }
      }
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
      const was = focus;
      focus = side;
      document.body.dataset.focus = side || "";
      applyTargets();
      emit(side ? "select" : "deselect", side || was);
    }

    function stepHand(h, dt, now) {
      const hoverOn = !focus && h.hoverSince !== null && now - h.hoverSince > HOVER_DELAY;
      const r0 = h.rise, c0 = h.curl;

      let riseT = h.sel ? 1 : (hoverOn ? 0.4 : 0);
      let curlT;
      if (h.sel) {
        curlT = 1;
      } else {
        curlT = hoverOn ? 0.25 : 0;
        if (h.curl > curlT + 0.03) riseT = Math.max(riseT, h.rise);
      }

      const sR = reducedMotion ? 1 : (riseT >= h.rise ? RISE_SPEED : RISE_SPEED * RELEASE_BOOST) * dt;
      h.rise += clamp(riseT - h.rise, -sR, sR);

      if (h.sel && h.rise < 0.98) curlT = 0;
      if (hoverOn && h.rise < 0.38) curlT = 0;

      const sC = reducedMotion ? 1 : (curlT >= h.curl ? CURL_SPEED : CURL_SPEED * RELEASE_BOOST) * dt;
      h.curl += clamp(curlT - h.curl, -sC, sC);

      const d = Math.max(dt, 0.001);
      h.vR = (h.rise - r0) / d;
      h.vC = (h.curl - c0) / d;

      // ключевые моменты для звука
      if (h.sel && r0 < 0.98 && h.rise >= 0.98) emit("catch", h.side);
      if (h.sel && c0 < 0.55 && h.curl >= 0.55) emit("squeeze", h.side);
      if (h.sel && c0 < 0.98 && h.curl >= 0.98) emit("clench", h.side);
      if (!h.sel && r0 >= 0.15 && h.rise < 0.15 && h.curl < 0.05) emit("land", h.side);

      return h.rise !== r0 || h.curl !== c0;
    }

    function renderHand(h, t) {
      const er = smooth(h.rise);
      const ec = smooth(h.curl);
      const M = getMask(h, ec);

      const pull = clamp((h.curl - 0.3) / 0.7, 0, 1);
      const pullPx = -pull * 0.5 * h.cv.clientHeight;
      if (h.pullPx === null || Math.abs(h.pullPx - pullPx) >= 0.5) {
        h.cv.style.marginBottom = pullPx.toFixed(1) + "px";
        h.pullPx = pullPx;
      }

      const c = h.ctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, h.cv.width, h.cv.height);
      c.setTransform(2, 0, 0, 2, 0, 0);

      const pillX = PILL.x0 + (PILL.x1 - PILL.x0) * er;
      const pillY = PILL.y0 + (PILL.y1 - PILL.y0) * er;
      const pScale = 1 - 0.25 * ec;
      const pHalf = PILL.half * pScale;
      const pR = PILL.r * pScale;
      const pillAlpha = (h.dim ? 0.28 : (0.7 + 0.3 * er) * (1 - 0.65 * ec))
        * (ec > 0.5 ? 0.75 + 0.25 * Math.sin(t * 0.003) : 1);
      const tilt = PILL.tilt * RAD;
      const cos = Math.cos(tilt), sin = Math.sin(tilt);

      // пилюля рисуется под рукой, пальцы закрывают её частично
      drawPill(
        c, h.hue,
        h.mirror ? HW - pillX : pillX, pillY,
        pHalf, pR,
        h.mirror ? tilt : -tilt,
        pillAlpha
      );

      c.font = (CELL + 1) + "px monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      const haloCol = hsl(h.hue, 70, 55);

      for (let r = 0; r < ROWS; r++) {
        for (let col = 0; col < COLS; col++) {
          const i = r * COLS + col;
          const x = col * CELL + CELL / 2;
          const y = r * CELL + CELL / 2;

          const lum = M.lum[i];
          if (lum >= 0.02 && !(lum < 0.97 && h.noise[i] > lum)) {
            const isFinger = M.fing[i] > 0.5;
            if (Math.random() < (isFinger ? FLICKER_FINGER : FLICKER_PALM)) {
              h.ch[i] = Math.floor(Math.random() * GLYPHS.length);
            }

            let cf;
            if (isFinger) {
              cf = 0.3 + 0.7 * M.seg[i] + (h.noise[i] - 0.5) * 0.06;
            } else {
              const u = clamp((y - 30) / (KNUCKLE_Y - 30), 0, 1);
              cf = 0.33 * smooth(u);
            }
            cf = clamp(cf, 0, 1);

            const wave = (Math.sin(t * WAVE_SPEED - y * 0.05) + 1) / 2;
            const s = 10 + 70 * cf;
            const l = Math.min(MAX_LIGHT, 15 + 34 * cf + wave * (7 + 8 * cf) + 5 * ec * cf);
            c.fillStyle = hsl(h.hue, s, l);
            c.fillText(GLYPHS[h.ch[i]], x, y);
            continue;
          }

          // слабое свечение вокруг сжатой пилюли
          if (ec > 0.3 && h.noise[i] < 0.35) {
            const ux = h.mirror ? HW - x : x;
            const dx = ux - pillX, dy = y - pillY;
            const lx = dx * cos - dy * sin;
            const ly = dx * sin + dy * cos;
            const px = clamp(lx, -pHalf, pHalf);
            if (Math.hypot(lx - px, ly) <= pR + 6) {
              const flick = 0.5 + 0.5 * Math.sin(t * 0.003 + i * 1.7);
              c.globalAlpha = 0.25 * ec * flick;
              c.fillStyle = haloCol;
              c.fillText(GLYPHS[h.ch[i]], x, y);
              c.globalAlpha = 1;
              continue;
            }
          }

          const tx = (x - TABLE.x) / TABLE.rx, ty = (y - TABLE.y) / TABLE.ry;
          if (tx * tx + ty * ty <= 1 && h.noise[i] < 0.7 && er < 0.5) {
            c.fillStyle = hsl(h.hue, 30, 16 + 8 * (1 - Math.abs(tx)));
            c.fillText(h.noise[i] < 0.35 ? "·" : "-", x, y);
          }
        }
      }
    }

    handsBox.removeAttribute("aria-hidden");

    const io = "IntersectionObserver" in window
      ? new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            for (let i = 0; i < HANDS.length; i++) {
              if (HANDS[i].el === en.target) HANDS[i].visible = en.isIntersecting;
            }
          });
        })
      : null;

    document.querySelectorAll(".hand").forEach(function (el) {
      const h = makeHand(el);
      const toggle = function () { setFocus(focus === h.side ? null : h.side); };
      el.addEventListener("click", toggle);
      el.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(); }
      });
      el.addEventListener("pointerenter", function (ev) {
        if (ev.pointerType === "mouse") h.hoverSince = performance.now();
      });
      el.addEventListener("pointerleave", function () { h.hoverSince = null; });
      if (io) io.observe(el);
    });
    applyTargets();
    setTimeout(warm, 400);

    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (let i = 0; i < HANDS.length; i++) {
        const h = HANDS[i];
        const moved = stepHand(h, dt, now);
        window.HAND_STATE[h.side] = { rise: h.rise, curl: h.curl, dRise: h.vR, dCurl: h.vC };
        if (!h.visible) continue;
        const gap = moved ? MOVE_GAP : (reducedMotion ? 250 : IDLE_GAP);
        if (now - h.lastDraw >= gap) {
          try { renderHand(h, now); } catch (err) { fail(err); }
          h.lastDraw = now;
        }
      }
    }
    requestAnimationFrame(frame);
  } catch (err) {
    fail(err);
  }
})();
