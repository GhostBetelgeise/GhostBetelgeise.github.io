(function () {
  try {
    var I = window.I18N || { t: function (k) { return k; } };
    var LS = {
      get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
      set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    };
    var ui = LS.get("snd_ui", "1") === "1";
    var bg = LS.get("snd_bg", "0") === "1";

    var ac = null, master = null, amb = null;

    function ensure() {
      if (!ac) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return false;
        ac = new C();
        master = ac.createGain();
        master.gain.value = 0.7;
        var lp = ac.createBiquadFilter();
        lp.type = "lowpass"; lp.frequency.value = 2600; lp.Q.value = 0.4;
        master.connect(lp); lp.connect(ac.destination);
      }
      if (ac.state === "suspended") ac.resume();
      return true;
    }

    function tone(f0, f1, dur, type, vol, delay, attack) {
      var t = ac.currentTime + (delay || 0);
      var a = attack || 0.012;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    }

    function noise(dur, vol, delay, freq) {
      var t = ac.currentTime + (delay || 0);
      var n = Math.max(1, Math.floor(ac.sampleRate * dur));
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
      thock: function () {
        tone(170, 85, 0.09, "sine", 0.32, 0, 0.004);
        noise(0.03, 0.12, 0, 1400);
      },
      tick: function () { noise(0.012, 0.05, 0, 900); },
      pick: function (side) {
        var red = side === "red";
        // мягкий «клик» и долгий низкий аккорд под подъём пилюли
        tone(180, 110, 0.08, "triangle", 0.13);
        noise(0.04, 0.05, 0, 1200);
        tone(red ? 110 : 147, null, 1.6, "triangle", 0.08, 0.05, 0.5);
        tone(red ? 165 : 220, null, 1.6, "sine", 0.06, 0.05, 0.5);
        // сжатие совпадает со смыканием пальцев
        tone(red ? 100 : 120, red ? 36 : 40, 0.34, "square", 0.17, 1.9);
        noise(0.18, 0.2, 1.9, 650);
        // шифрование: тихая россыпь низких «капель»
        for (var i = 0; i < 6; i++) {
          tone(260 + Math.random() * 260, null, 0.05, "triangle", 0.025, 2.2 + i * 0.1);
        }
      },
      release: function () {
        tone(360, 110, 0.32, "sine", 0.2, 0, 0.01);
        noise(0.12, 0.1, 0, 1200);
      }
    };

    function ambStart() {
      if (amb || !ensure()) return;
      var g = ac.createGain();
      g.gain.value = 0;

      var len = ac.sampleRate * 3;
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var d = buf.getChannelData(0), last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
      var ns = ac.createBufferSource();
      ns.buffer = buf; ns.loop = true;
      var nlp = ac.createBiquadFilter();
      nlp.type = "lowpass"; nlp.frequency.value = 260;
      var ng = ac.createGain(); ng.gain.value = 0.9;
      ns.connect(nlp); nlp.connect(ng); ng.connect(g);

      var o1 = ac.createOscillator(), o2 = ac.createOscillator();
      var dl = ac.createBiquadFilter(), dg = ac.createGain();
      o1.type = "sawtooth"; o2.type = "sine";
      o1.frequency.value = 55; o2.frequency.value = 27.5;
      dl.type = "lowpass"; dl.frequency.value = 180;
      dg.gain.value = 0.12;
      var lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = 0.06; lg.gain.value = 60;
      lfo.connect(lg); lg.connect(dl.frequency);
      o1.connect(dl); o2.connect(dl); dl.connect(dg); dg.connect(g);

      g.connect(master);
      ns.start(); o1.start(); o2.start(); lfo.start();
      g.gain.linearRampToValueAtTime(0.14, ac.currentTime + 2.5);
      amb = { g: g, nodes: [ns, o1, o2, lfo] };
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

    var controls = (window.getDock ? window.getDock() : document.body).querySelector(".dock-controls") || document.body;
    function mk() {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "dock-btn";
      controls.appendChild(b);
      return b;
    }
    var bUi = mk(), bBg = mk();

    function paint() {
      bUi.textContent = I.t(ui ? "uiOn" : "uiOff");
      bUi.classList.toggle("on", ui);
      bUi.setAttribute("aria-pressed", ui ? "true" : "false");
      bUi.setAttribute("aria-label", I.t("uiAria"));
      bBg.textContent = I.t(bg ? "bgOn" : "bgOff");
      bBg.classList.toggle("on", bg);
      bBg.setAttribute("aria-pressed", bg ? "true" : "false");
      bBg.setAttribute("aria-label", I.t("bgAria"));
    }

    bUi.addEventListener("click", function () {
      ui = !ui;
      LS.set("snd_ui", ui ? "1" : "0");
      paint();
      if (ui && ensure()) SFX.thock();
    });
    bBg.addEventListener("click", function () {
      bg = !bg;
      LS.set("snd_bg", bg ? "1" : "0");
      paint();
      if (bg) {
        if (ensure()) { ambStart(); if (ui) SFX.thock(); }
      } else {
        ambStop();
        if (ui && ac) SFX.thock();
      }
    });
    paint();

    document.addEventListener("langchange", function () {
      paint();
      if (ui && ensure()) SFX.thock();
    });

    addEventListener("pointerdown", function () {
      if (bg) ambStart();
    }, { once: true });

    var prev = document.body.dataset.focus || "";
    new MutationObserver(function () {
      var f = document.body.dataset.focus || "";
      if (f === prev) return;
      prev = f;
      if (!ui || !ensure()) return;
      if (f) {
        SFX.pick(f);
        if (navigator.vibrate) navigator.vibrate([12, 60, 30]);
      } else {
        SFX.release();
      }
    }).observe(document.body, { attributes: true, attributeFilter: ["data-focus"] });

    document.querySelectorAll(".hand").forEach(function (el) {
      el.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse" || !ui) return;
        if (!ac || ac.state !== "running" || document.body.dataset.focus) return;
        SFX.tick();
      });
    });

    document.addEventListener("visibilitychange", function () {
      if (!ac) return;
      if (document.hidden) ac.suspend();
      else if (ui || bg) ac.resume();
    });
  } catch (err) {}
})();
