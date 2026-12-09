(function () {
  try {
    var ls = function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
    var save = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
    var sfxOn = ls("sfx", "1") === "1";
    var ambOn = ls("amb", "0") === "1";
    var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var getLang = function () { return window.getLang ? window.getLang() : "ru"; };

    var ac = null, bus = null, amb = null, servo = null;

    function makeIR() {
      var len = Math.floor(ac.sampleRate * 1.2);
      var b = ac.createBuffer(2, len, ac.sampleRate);
      for (var c = 0; c < 2; c++) {
        var d = b.getChannelData(c);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      return b;
    }

    function ensure() {
      if (!ac) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return false;
        ac = new C();
        var master = ac.createGain(); master.gain.value = 0.7;
        var comp = ac.createDynamicsCompressor();
        comp.threshold.value = -18; comp.ratio.value = 4;
        var lp = ac.createBiquadFilter();
        lp.type = "lowpass"; lp.frequency.value = 4200; lp.Q.value = 0.5;
        bus = ac.createGain();
        bus.connect(lp); lp.connect(comp); comp.connect(master); master.connect(ac.destination);
        var conv = ac.createConvolver(); conv.buffer = makeIR();
        var wet = ac.createGain(); wet.gain.value = 0.22;
        lp.connect(conv); conv.connect(wet); wet.connect(comp);
      }
      if (ac.state === "suspended") ac.resume();
      return true;
    }

    function tone(f0, f1, dur, type, vol, delay, attack) {
      var t = ac.currentTime + (delay || 0), a = attack || 0.01;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(bus);
      o.start(t); o.stop(t + dur + 0.05);
    }

    function noise(dur, vol, delay, freq) {
      var t = ac.currentTime + (delay || 0);
      var n = Math.floor(ac.sampleRate * dur);
      var buf = ac.createBuffer(1, n, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      var s = ac.createBufferSource(); s.buffer = buf;
      var f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq || 1200;
      var g = ac.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(bus);
      s.start(t);
    }

    // звуки привязаны к моментам анимации рук (событие "handstage")
    var SFX = {
      tick: function () { tone(520, 470, 0.04, "sine", 0.025); },
      press: function () { tone(220, 150, 0.08, "triangle", 0.12); noise(0.03, 0.05, 0, 1500); },
      lang: function () {
        tone(392, null, 0.07, "sine", 0.07);
        tone(523, null, 0.09, "sine", 0.07, 0.07);
      },
      select: function (side) {
        // щелчок + россыпь низких «капель» во время шифрования текста
        tone(180, 110, 0.08, "triangle", 0.13);
        noise(0.04, 0.05, 0, 1200);
        for (var i = 0; i < 6; i++) {
          tone(260 + Math.random() * 260, null, 0.05, "triangle", 0.025, 0.1 + i * 0.12);
        }
      },
      catchPill: function (side) {
        // пилюля легла в ладонь
        tone(side === "red" ? 90 : 110, 60, 0.18, "sine", 0.14);
        noise(0.05, 0.06, 0, 500);
      },
      squeeze: function (side) {
        var red = side === "red";
        tone(red ? 100 : 120, red ? 36 : 40, 0.34, "square", 0.17);
        noise(0.18, 0.2, 0, 650);
      },
      clench: function () { tone(70, 50, 0.15, "sine", 0.1); },
      deselect: function () {
        tone(330, 130, 0.26, "triangle", 0.1);
        noise(0.08, 0.06, 0, 1800);
      },
      land: function () { tone(240, 200, 0.05, "sine", 0.05); }
    };

    window.addEventListener("handstage", function (e) {
      var d = e.detail || {};
      if (!sfxOn) return;
      if (calm && d.stage !== "select" && d.stage !== "deselect") return;
      if (!ensure()) return;
      switch (d.stage) {
        case "select":
          SFX.select(d.side);
          if (navigator.vibrate) navigator.vibrate([12, 60, 30]);
          break;
        case "catch": SFX.catchPill(d.side); break;
        case "squeeze": SFX.squeeze(d.side); break;
        case "clench": SFX.clench(); break;
        case "deselect": SFX.deselect(); break;
        case "land": SFX.land(); break;
      }
    });

    // тихий «серво-гул»: высота растёт с прогрессом анимации, громкость — со скоростью
    function servoEnsure() {
      if (servo || !ac) return;
      var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = "triangle"; o.frequency.value = 90;
      f.type = "lowpass"; f.frequency.value = 420;
      g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(bus);
      o.start();
      servo = { o: o, g: g };
    }

    function servoTick() {
      requestAnimationFrame(servoTick);
      if (!ac || !servo && !(sfxOn && ac.state === "running")) return;
      var quiet = !sfxOn || ac.state !== "running" || !window.HAND_STATE || calm;
      if (quiet) {
        if (servo) servo.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
        return;
      }
      servoEnsure();
      var best = 0, prog = 0;
      ["red", "blue"].forEach(function (k) {
        var s = window.HAND_STATE[k];
        if (!s) return;
        var sp = Math.abs(s.dRise) + Math.abs(s.dCurl);
        if (sp > best) { best = sp; prog = s.rise * 0.5 + s.curl * 0.5; }
      });
      servo.o.frequency.setTargetAtTime(80 + 110 * prog, ac.currentTime, 0.05);
      servo.g.gain.setTargetAtTime(Math.min(0.04, best * 0.04), ac.currentTime, 0.06);
    }
    requestAnimationFrame(servoTick);

    // фон: гул серверной — дрон, вентиляция и редкое щёлканье реле
    function relayLoop() {
      if (!amb) return;
      if (ac.state === "running") noise(0.025, 0.05, 0, 1800);
      amb.timer = setTimeout(relayLoop, 8000 + Math.random() * 14000);
    }

    function ambStart() {
      if (amb || !ensure()) return;
      var g = ac.createGain(); g.gain.value = 0;
      var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 260;
      var o1 = ac.createOscillator(), o2 = ac.createOscillator(), o3 = ac.createOscillator();
      var lfo = ac.createOscillator(), lg = ac.createGain(), d3 = ac.createGain();
      o1.type = "triangle"; o1.frequency.value = 55;
      o2.type = "triangle"; o2.frequency.value = 55.3;
      o3.type = "sine"; o3.frequency.value = 82.4;
      d3.gain.value = 0.5;
      lfo.frequency.value = 0.06; lg.gain.value = 70;
      lfo.connect(lg); lg.connect(lp.frequency);
      o1.connect(lp); o2.connect(lp); o3.connect(d3); d3.connect(lp);
      lp.connect(g);

      var nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      var nd = nb.getChannelData(0);
      for (var i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      var ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true;
      var bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 190; bp.Q.value = 0.7;
      var ng = ac.createGain(); ng.gain.value = 1.4;
      ns.connect(bp); bp.connect(ng); ng.connect(g);

      g.connect(bus);
      o1.start(); o2.start(); o3.start(); lfo.start(); ns.start();
      g.gain.linearRampToValueAtTime(0.07, ac.currentTime + 2.5);
      amb = { g: g, nodes: [o1, o2, o3, lfo, ns], timer: null };
      amb.timer = setTimeout(relayLoop, 6000);
    }

    function ambStop() {
      if (!amb) return;
      var a = amb; amb = null;
      clearTimeout(a.timer);
      a.g.gain.cancelScheduledValues(ac.currentTime);
      a.g.gain.setValueAtTime(a.g.gain.value, ac.currentTime);
      a.g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.8);
      setTimeout(function () {
        a.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
      }, 1000);
    }

    /* ---------- Кнопки в нижней полосе ---------- */
    var L = {
      ru: { sfx: "ЗВУК", amb: "ФОН", sfxA: "Звук интерфейса", ambA: "Фоновый звук", langA: "Сменить язык" },
      en: { sfx: "SOUND", amb: "AMBIENT", sfxA: "Interface sound", ambA: "Background sound", langA: "Switch language" }
    };

    var ctl = document.getElementById("bar-ctl");
    if (!ctl) {
      ctl = document.createElement("div");
      ctl.className = "bar-ctl";
      document.body.appendChild(ctl);
    }

    function mk(cls) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bar-btn " + cls;
      return b;
    }
    var bSfx = mk("bar-sfx"), bAmb = mk("bar-amb"), bLang = mk("bar-lang");
    bLang.innerHTML = '<b data-l="ru">RU</b><i>·</i><b data-l="en">EN</b>';
    ctl.append(bSfx, bAmb, bLang);

    function label(btn, text) {
      btn.innerHTML = '<span class="bar-dot"></span>' + text;
    }

    function paint() {
      var lg = getLang(), t = L[lg];
      label(bSfx, t.sfx);
      label(bAmb, t.amb);
      bSfx.dataset.on = sfxOn ? "1" : "0";
      bAmb.dataset.on = ambOn ? "1" : "0";
      bSfx.title = bSfx.ariaLabel = t.sfxA;
      bAmb.title = bAmb.ariaLabel = t.ambA;
      bLang.title = bLang.ariaLabel = t.langA;
      bSfx.setAttribute("aria-pressed", sfxOn ? "true" : "false");
      bAmb.setAttribute("aria-pressed", ambOn ? "true" : "false");
      Array.prototype.forEach.call(bLang.querySelectorAll("b"), function (b) {
        b.classList.toggle("on", b.dataset.l === lg);
      });
    }

    bSfx.addEventListener("click", function () {
      sfxOn = !sfxOn;
      save("sfx", sfxOn ? "1" : "0");
      if (sfxOn && ensure()) SFX.press();
      paint();
    });
    bAmb.addEventListener("click", function () {
      ambOn = !ambOn;
      save("amb", ambOn ? "1" : "0");
      if (ambOn) { if (ensure()) { if (sfxOn) SFX.press(); ambStart(); } }
      else ambStop();
      paint();
    });
    bLang.addEventListener("click", function () {
      if (window.setLang) window.setLang(getLang() === "ru" ? "en" : "ru");
      if (sfxOn && ensure()) SFX.lang();
      paint();
    });
    window.addEventListener("langchange", paint);
    paint();

    // фон, включённый в прошлый визит, стартует после первого касания
    addEventListener("pointerdown", function () {
      if (ambOn) ambSt
