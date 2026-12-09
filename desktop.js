(function () {
  function banner(msg) {
    var d = document.createElement("div");
    d.style.cssText = "position:fixed;left:0;right:0;bottom:calc(var(--bar-h) + 8px);z-index:99;background:#400;color:#fff;font:11px monospace;padding:6px;white-space:pre-wrap";
    d.textContent = "desktop.js: " + msg;
    document.body.appendChild(d);
  }

  try {
    const mq = matchMedia("(min-width:900px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = matchMedia("(hover: none)").matches;
    const top = document.querySelector(".top");

    /* ---------- Язык ---------- */
    const TITLE = { ru: document.title, en: "Vladislav Ilin — SOC / Red & Blue" };
    const DICT = {
      "Владислав Ильин": "Vladislav Ilin",
      "Аналитик SOC · Detection Engineering · Red & Blue": "SOC Analyst · Detection Engineering · Red & Blue",
      "Атака": "Attack",
      "Защита": "Defense",
      "Смотрю на инфраструктуру глазами нарушителя.": "I look at infrastructure through the attacker's eyes.",
      "Нахожу атаку в журналах и закрываю повторение.": "I find the attack in the logs and close the door on a repeat.",
      "Навыки": "Skills",
      "Проекты": "Projects",
      "Пентест веб-приложений": "Web app pentesting",
      "SOC-мониторинг": "SOC monitoring",
      "Журналы Windows / Linux": "Windows / Linux logs",
      "Плейбуки реагирования": "Response playbooks",
      "Аудит корпоративной ЛВС": "Corporate LAN audit",
      "— инвентаризация сегментов, анализ L2/L3, модель внутреннего нарушителя.": "— segment inventory, L2/L3 analysis, insider threat model.",
      "[Заглушка]": "[Placeholder]",
      "— OSINT-проект или CTF-райтап.": "— an OSINT project or a CTF write-up.",
      "— ежедневный дайджест новостей ИБ на Python и LLM.": "— a daily infosec news digest built with Python and an LLM.",
      "Открыть": "Open",
      "— правила детектирования или лаборатория Wazuh.": "— detection rules or a Wazuh lab.",
      "Сегодня в ИБ": "Today in infosec",
      "Весь дайджест и архив": "Full digest and archive",
      "red pill · нажми": "red pill · press",
      "blue pill · нажми": "blue pill · press",
      "red pill · выбрана": "red pill · selected",
      "blue pill · выбрана": "blue pill · selected",
      "вернуть": "restore",
    };

    let lang = "ru";
    try { lang = localStorage.getItem("lang") || "ru"; } catch (e) {}
    if (lang !== "ru" && lang !== "en") lang = "ru";

    function tr(s) {
      if (lang !== "en" || !s) return s;
      const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
      const t = DICT[m[2]];
      return t ? m[1] + t + m[3] : s;
    }

    /* ---------- Нижняя панель: контакты слева, звук и язык справа ---------- */
    const LINKS = [
      { href: "https://t.me/Ilin_sec", short: "TG", long: { ru: "TELEGRAM", en: "TELEGRAM" }, ext: true },
      { href: "mailto:ilin.sec@yandex.ru", short: "MAIL", long: { ru: "ПОЧТА", en: "EMAIL" }, ext: false },
      { href: "https://github.com/GhostBetelgeise", short: "GH", long: { ru: "GITHUB", en: "GITHUB" }, ext: true },
    ];
    const bar = document.createElement("div");
    bar.className = "bar";
    const links = document.createElement("nav");
    links.className = "bar-links";
    links.setAttribute("aria-label", "Contacts");
    LINKS.forEach(function (l) {
      const a = document.createElement("a");
      a.className = "bar-btn bar-link";
      a.href = l.href;
      if (l.ext) { a.target = "_blank"; a.rel = "noopener"; }
      a.innerHTML = '<span class="bs">' + l.short + '</span><span class="bl"></span>';
      l.el = a;
      links.appendChild(a);
    });
    const ctl = document.createElement("div");
    ctl.className = "bar-ctl";
    ctl.id = "bar-ctl";
    bar.appendChild(links);
    bar.appendChild(ctl);
    document.body.appendChild(bar);

    function updateLinks() {
      LINKS.forEach(function (l) {
        const t = l.long[lang];
        l.el.querySelector(".bl").textContent = t;
        l.el.title = t;
      });
    }

    const encNodes = new Set();

    function applyLang() {
      document.documentElement.lang = lang;
      document.title = TITLE[lang];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      let n;
      while ((n = w.nextNode())) {
        const p = n.parentElement;
        if (!p) continue;
        if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.tagName)) continue;
        if (encNodes.has(n)) continue;
        if (p.closest(".bar,.term")) continue;
        if (n.__src === undefined) {
          if (!/\S/.test(n.nodeValue)) continue;
          n.__src = n.nodeValue;
        }
        const t = tr(n.__src);
        if (n.nodeValue !== t) n.nodeValue = t;
      }
    }

    const handsBox = document.querySelector(".hands");
    if (handsBox) {
      new MutationObserver(function (muts) {
        if (lang !== "en") return;
        muts.forEach(function (m) {
          m.addedNodes.forEach(function (nd) {
            if (nd.nodeType === 3 && nd.__src === undefined) {
              nd.__src = nd.nodeValue;
              const t = tr(nd.__src);
              if (t !== nd.nodeValue) nd.nodeValue = t;
            }
          });
        });
      }).observe(handsBox, { childList: true, subtree: true });
    }

    /* ---------- Строка терминала ---------- */
    const TERM = {
      ru: [
        "whoami → аналитик SOC",
        "mode → red & blue",
        "focus → detection engineering",
        touch ? "hint → нажми на руку, чтобы выбрать" : "hint → ← / → выбрать, Esc — сброс",
      ],
      en: [
        "whoami → SOC analyst",
        "mode → red & blue",
        "focus → detection engineering",
        touch ? "hint → tap a hand to choose" : "hint → ← / → choose, Esc — reset",
      ],
    };
    let termOut = null, li = 0, ci = 0, del = false;

    function resetTerm() {
      li = 0; ci = 0; del = false;
      if (termOut) termOut.textContent = reduced ? TERM[lang][0] : "";
    }

    if (top) {
      const term = document.createElement("div");
      term.className = "term";
      term.innerHTML = '<span class="term-prompt">$</span> <span class="term-text"></span><span class="term-cursor">▌</span>';
      top.append(term);
      termOut = term.querySelector(".term-text");
      (function tick() {
        if (reduced) { termOut.textContent = TERM[lang][0]; return; }
        const line = TERM[lang][li];
        if (!del) {
          ci++;
          termOut.textContent = line.slice(0, ci);
          if (ci >= line.length) { del = true; setTimeout(tick, 2200); return; }
          setTimeout(tick, 45);
        } else {
          ci--;
          termOut.textContent = line.slice(0, Math.max(ci, 0));
          if (ci <= 0) { del = false; li = (li + 1) % TERM[lang].length; setTimeout(tick, 300); return; }
          setTimeout(tick, 22);
        }
      })();
    }

    /* ---------- Шифрование текста сжатой стороны ---------- */
    const CIPHER = "0123456789ABCDEF#$%&*+=<>/\\|{}[]░▒▓";
    const rc = function () { return CIPHER[Math.floor(Math.random() * CIPHER.length)]; };

    function makeEnc(side) {
      const root = document.querySelector(".side." + side);
      if (!root) return null;
      const nodes = [];
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      let n;
      while ((n = w.nextNode())) {
        if (!/\S/.test(n.nodeValue)) continue;
        if (n.parentElement && n.parentElement.closest("h2")) continue;
        nodes.push({ node: n, orig: n.nodeValue, th: [], cur: [] });
        encNodes.add(n);
      }
      return { root: root, nodes: nodes, prog: 0, target: 0, frozenFor: null };
    }

    function renderEnc(e, flicker) {
      e.nodes.forEach(function (o) {
        const base = tr(o.orig);
        let s = "";
        for (let i = 0; i < base.length; i++) {
          const ch = base[i];
          if (/\s/.test(ch)) { s += ch; continue; }
          if (o.th[i] === undefined) { o.th[i] = Math.random(); o.cur[i] = rc(); }
          if (o.th[i] < e.prog) {
            if (flicker && Math.random() < 0.12) o.cur[i] = rc();
            s += o.cur[i];
          } else {
            s += ch;
          }
        }
        if (o.node.nodeValue !== s) o.node.nodeValue = s;
      });
    }

    const encs = { red: makeEnc("red"), blue: makeEnc("blue") };

    function syncEnc() {
      const f = document.body.dataset.focus || "";
      if (encs.red) encs.red.target = f === "blue" ? 1 : 0;
      if (encs.blue) encs.blue.target = f === "red" ? 1 : 0;
    }
    new MutationObserver(syncEnc).observe(document.body, { attributes: true, attributeFilter: ["data-focus"] });
    syncEnc();

    setInterval(function () {
      if (document.hidden) return;
      ["red", "blue"].forEach(function (k) {
        const e = encs[k];
        if (!e) return;
        const target = e.target;
        if (target > 0) e.root.classList.add("encrypted");

        if (reduced) e.prog = target;
        else if (e.prog < target) e.prog = Math.min(target, e.prog + 0.06);
        else if (e.prog > target) e.prog = Math.max(target, e.prog - 0.06);

        if (e.prog !== target) {
          renderEnc(e, true);
          e.frozenFor = null;
        } else if (e.frozenFor !== target) {
          renderEnc(e, false);
          e.frozenFor = target;
          if (target === 0) e.root.classList.remove("encrypted");
        }
      });
    }, 40);

    /* ---------- Применение языка ---------- */
    function refreshEnc() {
      ["red", "blue"].forEach(function (k) { if (encs[k]) renderEnc(encs[k], false); });
    }

    window.getLang = function () { return lang; };
    window.setLang = function (l) {
      if ((l !== "ru" && l !== "en") || l === lang) return;
      lang = l;
      try { localStorage.setItem("lang", l); } catch (e) {}
      applyLang();
      refreshEnc();
      resetTerm();
      updateLinks();
      window.dispatchEvent(new CustomEvent("langchange", { detail: l }));
    };

    updateLinks();
    applyLang();
    refreshEnc();

    /* ---------- Клавиши ← → Esc (только ПК) ---------- */
    addEventListener("keydown", function (e) {
      if (!mq.matches) return;
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      const focus = document.body.dataset.focus;
      const red = document.querySelector(".hand-red");
      const blue = document.querySelector(".hand-blue");
      if (e.key === "ArrowLeft" && red && focus !== "red") red.click();
      else if (e.key === "ArrowRight" && blue && focus !== "blue") blue.click();
      else if (e.key === "Escape" && focus) {
        const cur = document.querySelector(".hand-" + focus);
        if (cur) cur.click();
      }
    });

    /* ---------- Параллакс рук (один раз за кадр) ---------- */
    const hands = document.querySelector(".hands");
    if (hands && !reduced) {
      let tx = 0, ty = 0, pending = false;
      addEventListener("pointermove", function (e) {
        if (!mq.matches || e.pointerType !== "mouse") return;
        tx = (e.clientX / innerWidth - 0.5) * 14;
        ty = (e.clientY / innerHeight - 0.5) * 8;
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () {
          pending = false;
          hands.style.setProperty("--px", tx.toFixed(1) + "px");
          hands.style.setProperty("--py", ty.toFixed(1) + "px");
        });
      });
    }
  } catch (err) {
    banner(err && err.message ? err.message : err);
  }
})();


/* ==========================================================
   Звук: кнопки ЗВУК / ФОН / язык в нижней панели.
   Отдельный блок, чтобы его ошибка не ломала остальной сайт.
   ========================================================== */
(function () {
  var ctl = document.getElementById("bar-ctl");
  if (!ctl) return;

  var ls = function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  var save = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var sfxOn = ls("sfx", "1") === "1";
  var ambOn = ls("amb", "0") === "1";
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var getLang = function () { return window.getLang ? window.getLang() : "ru"; };

  var ac = null, bus = null, amb = null, servo = null;

  /* ---------- Кнопки (создаются первыми, чтобы были видны всегда) ---------- */
  var L = {
    ru: { sfx: "ЗВУК", amb: "ФОН", sfxA: "Звук интерфейса", ambA: "Фоновый звук", langA: "Сменить язык" },
    en: { sfx: "SOUND", amb: "AMBIENT", sfxA: "Interface sound", ambA: "Background sound", langA: "Switch language" }
  };

  function mk(cls) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bar-btn " + cls;
    return b;
  }
  var bSfx = mk("bar-sfx"), bAmb = mk("bar-amb"), bLang = mk("bar-lang");
  bLang.innerHTML = '<b data-l="ru">RU</b><i>·</i><b data-l="en">EN</b>';
  ctl.appendChild(bSfx);
  ctl.appendChild(bAmb);
  ctl.appendChild(bLang);

  function label(btn, text) { btn.innerHTML = '<span class="bar-dot"></span>' + text; }

  function paint() {
    var lg = getLang(), t = L[lg];
    label(bSfx, t.sfx);
    label(bAmb, t.amb);
    bSfx.dataset.on = sfxOn ? "1" : "0";
    bAmb.dataset.on = ambOn ? "1" : "0";
    bSfx.title = t.sfxA; bSfx.setAttribute("aria-label", t.sfxA);
    bAmb.title = t.ambA; bAmb.setAttribute("aria-label", t.ambA);
    bLang.title = t.langA; bLang.setAttribute("aria-label", t.langA);
    bSfx.setAttribute("aria-pressed", sfxOn ? "true" : "false");
    bAmb.setAttribute("aria-pressed", ambOn ? "true" : "false");
    Array.prototype.forEach.call(bLang.querySelectorAll("b"), function (b) {
      b.classList.toggle("on", b.dataset.l === lg);
    });
  }
  paint();

  /* ---------- Аудио ---------- */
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
    try {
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
    } catch (e) { return false; }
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

  var SFX = {
    tick: function () { tone(520, 470, 0.04, "sine", 0.025); },
    press: function () { tone(220, 150, 0.08, "triangle", 0.12); noise(0.03, 0.05, 0, 1500); },
    lang: function () {
      tone(392, null, 0.07, "sine", 0.07);
      tone(523, null, 0.09, "sine", 0.07, 0.07);
    },
    select: function () {
      tone(180, 110, 0.08, "triangle", 0.13);
      noise(0.04, 0.05, 0, 1200);
      for (var i = 0; i < 6; i++) {
        tone(260 + Math.random() * 260, null, 0.05, "triangle", 0.025, 0.1 + i * 0.12);
      }
    },
    catchPill: function (side) {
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

  // звуки привязаны к моментам анимации рук (событие "handstage" из hands.js)
  window.addEventListener("handstage", function (e) {
    try {
      var d = e.detail || {};
      if (!sfxOn) return;
      if (calm && d.stage !== "select" && d.stage !== "deselect") return;
      if (!ensure()) return;
      switch (d.stage) {
        case "select":
          SFX.select();
          if (navigator.vibrate) navigator.vibrate([12, 60, 30]);
          break;
        case "catch": SFX.catchPill(d.side); break;
        case "squeeze": SFX.squeeze(d.side); break;
        case "clench": SFX.clench(); break;
        case "deselect": SFX.deselect(); break;
        case "land": SFX.land(); break;
      }
    } catch (err) {}
  });

  // тихий «серво-гул» при движении пальцев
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
    try {
      if (!ac) return;
      var run = sfxOn && !calm && ac.state === "running" && window.HAND_STATE;
      if (!run) {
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
    } catch (err) {}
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
    try {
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
    } catch (err) { amb = null; }
  }

  function ambStop() {
    if (!amb) return;
    var a = amb; amb = null;
    clearTimeout(a.timer);
    try {
      a.g.gain.cancelScheduledValues(ac.currentTime);
      a.g.gain.setValueAtTime(a.g.gain.value, ac.currentTime);
      a.g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.8);
    } catch (err) {}
    setTimeout(function () {
      a.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
    }, 1000);
  }

  /* ---------- Нажатия на кнопки ---------- */
  bSfx.addEventListener("click", function () {
    sfxOn = !sfxOn;
    save("sfx", sfxOn ? "1" : "0");
    if (sfxOn && ensure()) SFX.press();
    paint();
  });
  bAmb.addEventListener("click", function () {
    ambOn = !ambOn;
    save("amb", ambOn ? "1" : "0");
    if (ambOn) {
      if (ensure()) { if (sfxOn) SFX.press(); ambStart(); }
    } else {
      ambStop();
    }
    paint();
  });
  bLang.addEventListener("click", function () {
    if (window.setLang) window.setLang(getLang() === "ru" ? "en" : "ru");
    if (sfxOn && ensure()) SFX.lang();
    paint();
  });
  window.addEventListener("langchange", paint);

  // первое касание страницы «будит» звук (браузеры требуют жест пользователя)
  addEventListener("pointerdown", function () {
    if (sfxOn || ambOn) ensure();
    if (ambOn) ambStart();
  }, { once: true });

  // тихий тик при наведении мыши на руку
  document.querySelectorAll(".hand").forEach(function (el) {
    el.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || !sfxOn) return;
      if (!ac || ac.state !== "running" || document.body.dataset.focus) return;
      SFX.tick();
    });
  });

  // пауза при скрытой вкладке
  document.addEventListener("visibilitychange", function () {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else if (sfxOn || ambOn) ac.resume();
  });
})();
