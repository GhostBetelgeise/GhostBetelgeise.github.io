(function () {
  try {
    var STATES = ["off", "sfx", "amb"];
    var LABEL = { off: "ЗВУК: ВЫКЛ", sfx: "ЗВУК: ЭФФЕКТЫ", amb: "ЗВУК: ФОН" };
    var mode = "sfx";
    try { mode = localStorage.getItem("snd") || "sfx"; } catch (e) {}
    if (STATES.indexOf(mode) < 0) mode = "sfx";

    var ac = null, master = null, amb = null;

    function ensure() {
      if (!ac) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return false;
        ac = new C();
        master = ac.createGain();
        master.gain.value = 0.6;
        master.connect(ac.destination);
      }
      if (ac.state === "suspended") ac.resume();
      return true;
    }

    function tone(f0, f1, dur, type, vol, delay) {
      var t = ac.currentTime + (delay || 0);
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    }

    function noise(dur, vol, delay, freq) {
      var t = ac.currentTime + (delay || 0);
      var n = Math.floor(ac.sampleRate * dur);
      var buf = ac.createBuffer(1, n, ac.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      var s = ac.createBufferSource();
      s.buffer = buf;
      var f = ac.createBiquadFilter();
      f.type = "lowpass"; f.frequency.value = freq || 1200;
      var g = ac.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t);
    }

    var SFX = {
      tick: function () { tone(1400, 900, 0.03, "square", 0.05); },
      toggle: function () { tone(660, 990, 0.08, "square", 0.12); },
      pick: function (side) {
        var red = side === "red";
        tone(red ? 180 : 260, red ? 720 : 1040, 0.28, red ? "sawtooth" : "triangle", 0.16);
        tone(red ? 90 : 130, red ? 360 : 520, 0.28, "square", 0.06);
        tone(red ? 140 : 200, 50, 0.22, "square", 0.22, 0.55);
        noise(0.14, 0.25, 0.55, 900);
        for (var i = 0; i < 7; i++) tone(500 + Math.random() * 1100, null, 0.04, "square", 0.04, 0.7 + i * 0.07);
      },
      release: function () {
        tone(700, 160, 0.25, "sawtooth", 0.14);
        noise(0.1, 0.12, 0, 2500);
      }
    };

    function ambStart() {
      if (amb || !ensure()) return;
      var g = ac.createGain(); g.gain.value = 0;
      var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 220;
      var o1 = ac.createOscillator(), o2 = ac.createOscillator(), lfo = ac.createOscillator();
      var lg = ac.createGain();
      o1.type = "sawtooth"; o2.type = "sawtooth";
      o1.frequency.value = 55; o2.frequency.value = 55.4;
      lfo.frequency.value = 0.07; lg.gain.value = 80;
      lfo.connect(lg); lg.connect(lp.frequency);
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master);
      o1.start(); o2.start(); lfo.start();
      g.gain.linearRampToValueAtTime(0.05, ac.currentTime + 2);
      amb = { g: g, nodes: [o1, o2, lfo] };
    }

    function ambStop() {
      if (!amb || !ac) { amb = null; return; }
      var a = amb; amb = null;
      a.g.gain.cancelScheduledValues(ac.currentTime);
      a.g.gain.setValueAtTime(a.g.gain.value, ac.currentTime);
      a.g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.6);
      setTimeout(function () {
        a.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
      }, 800);
    }

    // Кнопка
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "snd-toggle";
    function paint() {
      btn.textContent = LABEL[mode];
      btn.dataset.mode = mode;
      btn.setAttribute("aria-pressed", mode !== "off" ? "true" : "false");
    }
    btn.addEventListener("click", function () {
      mode = STATES[(STATES.indexOf(mode) + 1) % STATES.length];
      try { localStorage.setItem("snd", mode); } catch (e) {}
      if (mode === "off") ambStop();
      else if (ensure()) {
        SFX.toggle();
        if (mode === "amb") ambStart(); else ambStop();
      }
      paint();
    });
    paint();
    document.body.appendChild(btn);

    // После первого касания запускаем фон, если он был включён раньше
    addEventListener("pointerdown", function () {
      if (mode === "amb") ambStart();
    }, { once: true });

    // Звук выбора/сброса
    var prev = document.body.dataset.focus || "";
    new MutationObserver(function () {
      var f = document.body.dataset.focus || "";
      if (f === prev) return;
      prev = f;
      if (mode === "off" || !ensure()) return;
      if (f) {
        SFX.pick(f);
        if (navigator.vibrate) navigator.vibrate([12, 60, 30]);
      } else {
        SFX.release();
      }
    }).observe(document.body, { attributes: true, attributeFilter: ["data-focus"] });

    // Щелчок при наведении мыши
    document.querySelectorAll(".hand").forEach(function (el) {
      el.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse" || mode === "off") return;
        if (!ac || ac.state !== "running" || document.body.dataset.focus) return;
        SFX.tick();
      });
    });

    // Пауза при скрытой вкладке
    document.addEventListener("visibilitychange", function () {
      if (!ac) return;
      if (document.hidden) ac.suspend();
      else if (mode !== "off") ac.resume();
    });
  } catch (err) {}
})();