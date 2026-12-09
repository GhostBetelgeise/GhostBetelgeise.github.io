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
      "Контакты": "Contact",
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

    /* ---------- Блок «Контакты» (лилию рисует третий блок кода ниже) ---------- */
    const contact = document.createElement("section");
    contact.className = "contact";
    contact.id = "contact";
    contact.setAttribute("aria-labelledby", "contact-title");
    contact.innerHTML =
      '<h2 id="contact-title">Контакты</h2>' +
      '<div class="lily" id="lily" role="button" tabindex="0" aria-expanded="false" aria-controls="contact-list">' +
        '<canvas></canvas><span class="lily-hint" id="lily-hint"></span>' +
      '</div>' +
      '<ul class="contact-list" id="contact-list">' +
        '<li><span class="ck">telegram</span><a class="cv" href="https://t.me/Ilin_sec" target="_blank" rel="noopener" data-t="@Ilin_sec">@Ilin_sec</a></li>' +
        '<li><span class="ck">email</span><a class="cv" href="mailto:ilin.sec@yandex.ru" data-t="ilin.sec@yandex.ru">ilin.sec@yandex.ru</a><button type="button" class="ck-copy" id="copy-mail"></button></li>' +
        '<li><span class="ck">github</span><a class="cv" href="https://github.com/GhostBetelgeise" target="_blank" rel="noopener" data-t="GhostBetelgeise">GhostBetelgeise</a></li>' +
      '</ul>';
    const digestEl = document.getElementById("digest");
    (digestEl || document.querySelector(".split") || document.body).after(contact);

    /* ---------- Нижняя панель: контакты слева, звук и язык справа ---------- */
    const bar = document.createElement("div");
    bar.className = "bar";
    const contactBtn = document.createElement("button");
    contactBtn.type = "button";
    contactBtn.className = "bar-btn bar-contact";
    contactBtn.id = "bar-contact";
    contactBtn.innerHTML = '<span class="ico">✿</span><span class="bar-contact-t"></span>';
    const ctl = document.createElement("div");
    ctl.className = "bar-ctl";
    ctl.id = "bar-ctl";
    bar.appendChild(contactBtn);
    bar.appendChild(ctl);
    document.body.appendChild(bar);

    function updateBar() {
      contactBtn.querySelector(".bar-contact-t").textContent = lang === "ru" ? "КОНТАКТЫ" : "CONTACT";
      contactBtn.title = lang === "ru" ? "Показать контакты" : "Show contact details";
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
        if (p.closest(".bar,.term,.contact-list,.lily-hint")) continue;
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
      updateBar();
      window.dispatchEvent(new CustomEvent("langchange", { detail: l }));
    };

    updateBar();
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
   Звук: одна кнопка с эквалайзером и панель настроек.
   Отдельный блок, чтобы его ошибка не ломала остальной сайт.
   ========================================================== */
(function () {
  var ctl = document.getElementById("bar-ctl");
  if (!ctl) return;
  var bar = ctl.parentNode;

  var ls = function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  var save = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var sfxOn = ls("sfx", "1") === "1";
  var ambOn = ls("amb", "0") === "1";
  var vol = parseInt(ls("vol", "80"), 10);
  if (isNaN(vol) || vol < 0 || vol > 100) vol = 80;
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var getLang = function () { return window.getLang ? window.getLang() : "ru"; };

  var ac = null, bus = null, master = null, amb = null, servo = null;

  var L = {
    ru: { title: "ЗВУК", ui: "Интерфейс", amb: "Фон", vol: "Громкость", on: "ВКЛ", off: "ВЫКЛ", btn: "Настройки звука", langA: "Сменить язык" },
    en: { title: "SOUND", ui: "Interface", amb: "Ambient", vol: "Volume", on: "ON", off: "OFF", btn: "Sound settings", langA: "Switch language" }
  };

  /* ---------- Элементы ---------- */
  var SVG = '<svg class="snd-ico" viewBox="0 0 16 16" aria-hidden="true">' +
    '<path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor"/>' +
    '<path class="w" d="M11.2 5.4a3.6 3.6 0 0 1 0 5.2M12.9 3.6a6 6 0 0 1 0 8.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path class="x" d="M11.4 5.8l3.6 4.4m0-4.4l-3.6 4.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>' +
    '</svg>';

  var sndBtn = document.createElement("button");
  sndBtn.type = "button";
  sndBtn.className = "bar-btn snd-btn";
  sndBtn.setAttribute("aria-controls", "snd-panel");
  sndBtn.setAttribute("aria-expanded", "false");
  sndBtn.innerHTML = SVG + '<span class="eq" aria-hidden="true">▁▁▁▁</span>';
  var eqEl = sndBtn.querySelector(".eq");

  var bLang = document.createElement("button");
  bLang.type = "button";
  bLang.className = "bar-btn bar-lang";
  bLang.innerHTML = '<b data-l="ru">RU</b><i>·</i><b data-l="en">EN</b>';

  var panel = document.createElement("div");
  panel.className = "snd-panel";
  panel.id = "snd-panel";
  panel.setAttribute("role", "group");
  panel.innerHTML =
    '<div class="snd-title"></div>' +
    '<div class="snd-row"><span class="snd-l" data-k="ui"></span><button type="button" class="snd-t" data-k="ui"></button></div>' +
    '<div class="snd-row"><span class="snd-l" data-k="amb"></span><button type="button" class="snd-t" data-k="amb"></button></div>' +
    '<div class="snd-row snd-vol"><span class="snd-l" data-k="vol"></span>' +
    '<input type="range" class="snd-range" min="0" max="100" step="1">' +
    '<output class="snd-pct"></output></div>';

  ctl.appendChild(sndBtn);
  ctl.appendChild(bLang);
  bar.appendChild(panel);

  var tUi = panel.querySelector('.snd-t[data-k="ui"]');
  var tAmb = panel.querySelector('.snd-t[data-k="amb"]');
  var range = panel.querySelector(".snd-range");
  var pct = panel.querySelector(".snd-pct");

  function paint() {
    var lg = getLang(), t = L[lg];
    panel.querySelector(".snd-title").textContent = t.title;
    panel.querySelector('.snd-l[data-k="ui"]').textContent = t.ui;
    panel.querySelector('.snd-l[data-k="amb"]').textContent = t.amb;
    panel.querySelector('.snd-l[data-k="vol"]').textContent = t.vol;

    tUi.textContent = sfxOn ? t.on : t.off;
    tUi.dataset.on = sfxOn ? "1" : "0";
    tUi.setAttribute("aria-pressed", sfxOn ? "true" : "false");
    tUi.setAttribute("aria-label", t.ui + ": " + (sfxOn ? t.on : t.off));
    tAmb.textContent = ambOn ? t.on : t.off;
    tAmb.dataset.on = ambOn ? "1" : "0";
    tAmb.setAttribute("aria-pressed", ambOn ? "true" : "false");
    tAmb.setAttribute("aria-label", t.amb + ": " + (ambOn ? t.on : t.off));

    range.value = vol;
    range.setAttribute("aria-label", t.vol);
    pct.textContent = vol + "%";

    sndBtn.dataset.on = (sfxOn || ambOn) ? "1" : "0";
    sndBtn.title = t.btn;
    sndBtn.setAttribute("aria-label", t.btn);
    bLang.title = t.langA;
    bLang.setAttribute("aria-label", t.langA);
    Array.prototype.forEach.call(bLang.querySelectorAll("b"), function (b) {
      b.classList.toggle("on", b.dataset.l === lg);
    });
  }
  paint();

  function openPanel(v) {
    panel.classList.toggle("open", v);
    sndBtn.setAttribute("aria-expanded", v ? "true" : "false");
  }

  /* ---------- Аудио ---------- */
  function volGain() { return Math.pow(vol / 100, 2); }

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
        master = ac.createGain(); master.gain.value = volGain();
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

  function applyVol() {
    if (master && ac) master.gain.setTargetAtTime(volGain(), ac.currentTime, 0.03);
  }

  function tone(f0, f1, dur, type, v, delay, attack) {
    var t = ac.currentTime + (delay || 0), a = attack || 0.01;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, v, delay, freq) {
    var t = ac.currentTime + (delay || 0);
    var n = Math.floor(ac.sampleRate * dur);
    var buf = ac.createBuffer(1, n, ac.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = ac.createBufferSource(); s.buffer = buf;
    var f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq || 1200;
    var g = ac.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t);
  }

  var SFX = {
    tick: function () { tone(520, 470, 0.04, "sine", 0.025); },
    preview: function () { tone(440, null, 0.06, "sine", 0.07); },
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
    land: function () { tone(240, 200, 0.05, "sine", 0.05); },
    bloom: function () {
      tone(523, null, 0.14, "sine", 0.07);
      tone(659, null, 0.16, "sine", 0.06, 0.09);
      tone(784, null, 0.24, "sine", 0.05, 0.18);
    },
    fold: function () { tone(440, 300, 0.22, "triangle", 0.07); }
  };

  var eqKick = 0;

  // звуки привязаны к событиям рук и лилии (событие "handstage")
  window.addEventListener("handstage", function (e) {
    try {
      var d = e.detail || {};
      if (!sfxOn) return;
      if (calm && d.stage !== "select" && d.stage !== "deselect" && d.stage !== "bloom") return;
      if (!ensure()) return;
      eqKick = Math.min(1, eqKick + 0.7);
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
        case "bloom": SFX.bloom(); break;
        case "fold": SFX.fold(); break;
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

  /* ---------- Эквалайзер ---------- */
  var EQCH = "▁▂▃▄▅▆▇█";
  var eqV = [0.1, 0.1, 0.1, 0.1], eqLast = "";

  function eqTick() {
    var playing = !!(amb && ac && ac.state === "running");
    var ampl = 0.35 + 0.65 * (vol / 100);
    var t = performance.now();
    var s = "";
    for (var i = 0; i < 4; i++) {
      var target;
      if (playing) {
        target = calm
          ? 0.3 + 0.12 * i
          : (0.26 + 0.34 * (0.5 + 0.5 * Math.sin(t * 0.004 * (1 + i * 0.37) + i * 1.7)) + 0.2 * Math.random()) * ampl;
      } else {
        target = 0.06;
      }
      target = Math.min(1, target + eqKick * (0.4 + 0.6 * Math.random()) * ampl);
      eqV[i] += (target - eqV[i]) * 0.45;
      s += EQCH.charAt(Math.max(0, Math.min(7, Math.round(eqV[i] * 7))));
    }
    eqKick *= 0.8;
    if (s !== eqLast) { eqEl.textContent = s; eqLast = s; }
    eqEl.classList.toggle("live", playing);
  }
  setInterval(function () { if (!document.hidden) eqTick(); }, 90);

  /* ---------- Нажатия ---------- */
  sndBtn.addEventListener("click", function () {
    var v = !panel.classList.contains("open");
    openPanel(v);
    if (v && (sfxOn || ambOn)) ensure();
  });

  tUi.addEventListener("click", function () {
    sfxOn = !sfxOn;
    save("sfx", sfxOn ? "1" : "0");
    if (sfxOn && ensure()) { SFX.press(); eqKick = 0.7; }
    paint();
  });

  tAmb.addEventListener("click", function () {
    ambOn = !ambOn;
    save("amb", ambOn ? "1" : "0");
    if (ambOn) {
      if (ensure()) { if (sfxOn) SFX.press(); ambStart(); }
    } else {
      ambStop();
    }
    paint();
  });

  var lastPrev = 0;
  range.addEventListener("input", function () {
    vol = parseInt(range.value, 10) || 0;
    save("vol", String(vol));
    pct.textContent = vol + "%";
    if (ac) applyVol();
    var now = performance.now();
    if (sfxOn && ensure() && now - lastPrev > 120) { lastPrev = now; SFX.preview(); }
  });

  bLang.addEventListener("click", function () {
    if (window.setLang) window.setLang(getLang() === "ru" ? "en" : "ru");
    if (sfxOn && ensure()) SFX.lang();
    paint();
  });
  window.addEventListener("langchange", paint);

  document.addEventListener("pointerdown", function (e) {
    if (!panel.classList.contains("open")) return;
    if (panel.contains(e.target) || sndBtn.contains(e.target)) return;
    openPanel(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && panel.classList.contains("open")) {
      e.stopPropagation();
      openPanel(false);
      sndBtn.focus();
    }
  });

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

  document.addEventListener("visibilitychange", function () {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else if (sfxOn || ambOn) ac.resume();
  });
})();


/* ==========================================================
   Контакты: лилия из кодовых знаков. Нажатие раскрывает цветок
   и «расшифровывает» контактные данные.
   ========================================================== */
(function () {
  var root = document.getElementById("contact");
  if (!root) return;
  var box = document.getElementById("lily");
  var hint = document.getElementById("lily-hint");
  var copyBtn = document.getElementById("copy-mail");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var getLang = function () { return window.getLang ? window.getLang() : "ru"; };
  var MAIL = "ilin.sec@yandex.ru";

  var T = {
    ru: { closed: "контакты · нажми", opened: "контакты · свернуть", copy: "копировать", copied: "✓ скопировано" },
    en: { closed: "contact · press", opened: "contact · close", copy: "copy", copied: "✓ copied" }
  };
  var open = false, hover = false, copiedTimer = null;

  function paintTexts() {
    var t = T[getLang()];
    hint.textContent = open ? t.opened : t.closed;
    if (!copiedTimer) copyBtn.textContent = t.copy;
    box.setAttribute("aria-label", open ? "Свернуть контакты" : "Показать контакты");
  }
  paintTexts();
  window.addEventListener("langchange", paintTexts);

  var CIPHER = "0123456789ABCDEF#$%&*+=<>/\\|{}[]";
  function scramble(el, delay) {
    var final = el.dataset.t, n = final.length, step = 0, total = 16;
    if (reduced) { el.textContent = final; return; }
    function frame(k) {
      var s = "";
      for (var i = 0; i < n; i++) {
        s += i < k ? final.charAt(i) : CIPHER.charAt(Math.floor(Math.random() * CIPHER.length));
      }
      return s;
    }
    el.textContent = frame(0);
    setTimeout(function run() {
      step++;
      el.textContent = step >= total ? final : frame(Math.floor(n * step / total));
      if (step < total) setTimeout(run, 35);
    }, delay);
  }

  function setOpen(v) {
    if (v === open) return;
    open = v;
    root.classList.toggle("open", open);
    box.setAttribute("aria-expanded", open ? "true" : "false");
    paintTexts();
    window.dispatchEvent(new CustomEvent("handstage", { detail: { stage: open ? "bloom" : "fold", side: "purple" } }));
    if (open) {
      Array.prototype.forEach.call(root.querySelectorAll(".cv"), function (el, i) { scramble(el, i * 160); });
    }
  }

  box.addEventListener("click", function () { setOpen(!open); });
  box.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!open); }
  });
  box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
  box.addEventListener("pointerleave", function () { hover = false; });

  var bc = document.getElementById("bar-contact");
  if (bc) {
    bc.addEventListener("click", function () {
      root.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      setTimeout(function () { setOpen(true); }, reduced ? 0 : 450);
    });
  }

  // копирование почты
  copyBtn.addEventListener("click", function () {
    function done() {
      copyBtn.textContent = T[getLang()].copied;
      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(function () { copiedTimer = null; paintTexts(); }, 1800);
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
      } catch (e) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(MAIL).then(done, fallback);
    else fallback();
  });

  /* ---------- Рисование лилии ---------- */
  try {
    var RAD = Math.PI / 180;
    var W = 180, H = 260, CELL = 6;
    var COLS = Math.floor(W / CELL), ROWS = Math.floor(H / CELL);
    var CX = 90, CY = 96, STEPS = 24;
    var GLYPHS = "01アイウエオカキクケコサシスセソ<>/{}#$%=+*";
    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

    var cv = box.querySelector("canvas");
    cv.width = W * 2;
    cv.height = H * 2;
    var ctx = cv.getContext("2d");
    var mask = document.createElement("canvas");
    mask.width = W;
    mask.height = H;
    var mctx = mask.getContext("2d", { willReadFrequently: true });

    // лепесток или лист: форма «линзы» вдоль оси, загнутая на конце
    function shape(x, y, ang, len, wd, curl, b0, b1, gch) {
      mctx.save();
      mctx.translate(x, y);
      mctx.rotate(ang);
      var g = mctx.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0, "rgb(255," + gch + "," + b0 + ")");
      g.addColorStop(1, "rgb(255," + gch + "," + b1 + ")");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.moveTo(0, 0);
      mctx.bezierCurveTo(wd, -len * 0.25, wd * 0.9 + curl * 0.4, -len * 0.75, curl, -len);
      mctx.bezierCurveTo(-wd * 0.9 + curl * 0.4, -len * 0.75, -wd, -len * 0.25, 0, 0);
      mctx.closePath();
      mctx.fill();
      mctx.restore();
    }

    function draw(b) {
      mctx.setTransform(1, 0, 0, 1, 0, 0);
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, W, H);

      mctx.strokeStyle = "rgb(255,255,70)";
      mctx.lineWidth = 7;
      mctx.lineCap = "round";
      mctx.beginPath();
      mctx.moveTo(CX, CY + 6);
      mctx.quadraticCurveTo(CX + 16, 170, CX - 4, 256);
      mctx.stroke();

            shape(97, 175, -64 * RAD, 70, 9, -12, 40, 170, 255);
      shape(94, 214, 58 * RAD, 62, 8, 10, 40, 150, 255);

      var maxA = (10 + 72 * b) * RAD, L = 62 + 18 * b, wd = 15 + 4 * b;
      [[-1, 0.88, 190], [1, 0.88, 190], [-0.5, 0.96, 215], [0.5, 0.96, 215], [0, 1, 250]].forEach(function (p) {
        var sg = p[0] < 0 ? -1 : (p[0] > 0 ? 1 : 0);
        shape(CX, CY, p[0] * maxA, L * p[1], wd, sg * L * 0.2 * b, 45, p[2], 0);
      });

      if (b > 0.3) {
        var s = (b - 0.3) / 0.7;
        mctx.lineWidth = 2.2;
        [-34, -20, -8, 8, 20, 34].forEach(function (d) {
          var a = d * RAD * s, len = 26 + 18 * s;
          var x = CX + Math.sin(a) * len, y = CY - Math.cos(a) * len;
          mctx.strokeStyle = "rgb(255,0,150)";
          mctx.beginPath(); mctx.moveTo(CX, CY); mctx.lineTo(x, y); mctx.stroke();
          mctx.fillStyle = "rgb(255,0,255)";
          mctx.beginPath(); mctx.arc(x, y, 3, 0, Math.PI * 2); mctx.fill();
        });
      }
    }

    function sample(b) {
      draw(b);
      var d = mctx.getImageData(0, 0, W, H).data;
      var n = COLS * ROWS;
      var lum = new Float32Array(n), br = new Float32Array(n), st = new Uint8Array(n);
      for (var r = 0; r < ROWS; r++) {
        for (var c = 0; c < COLS; c++) {
          var x = Math.floor(c * CELL + CELL / 2), y = Math.floor(r * CELL + CELL / 2);
          var p = (y * W + x) * 4, i = r * COLS + c;
          lum[i] = d[p] / 255;
          st[i] = d[p + 1] > 128 ? 1 : 0;
          br[i] = d[p + 2] / 255;
        }
      }
      return { lum: lum, br: br, st: st };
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
          var hue, s, l;
          if (M.st[i]) { hue = 252; s = 28 + 30 * cf; l = 14 + 22 * cf + wave * 5; }
          else { hue = 282; s = 25 + 60 * cf; l = 16 + 36 * cf + wave * 8 + 6 * bloom * cf; }
          ctx.fillStyle = hsl(hue, s, Math.min(l, 62));
          ctx.fillText(GLYPHS.charAt(chs[i]), x, y);
        }
      }
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(box);
    }

    var last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var target = open ? 1 : (hover ? 0.22 : 0);
      var prev = bloom;
      if (reduced) bloom = target;
      else bloom += clamp(target - bloom, -1.3 * dt, 0.9 * dt);
      if (!visible) return;
      var moved = bloom !== prev;
      var gap = moved ? 33 : (reduced ? 250 : 110);
      if (now - lastDraw >= gap) { render(now); lastDraw = now; }
    }
    requestAnimationFrame(frame);
  } catch (err) {
    box.style.display = "none";
    root.classList.add("open");
  }
})();



/* ---------- Подключение lily.js (контакты на лепестках) ---------- */
(function () {
  function load() {
    if (document.querySelector('script[src^="lily.js"]')) return;
    var s = document.createElement("script");
    s.src = "lily.js?v=1";
    s.onerror = function () {
      var n = document.createElement("div");
      n.style.cssText = "position:fixed;left:8px;right:8px;bottom:calc(var(--bar-h) + 8px);z-index:99;background:#400;color:#fff;font:11px monospace;padding:6px";
      n.textContent = "lily.js: файл не найден в корне репозитория";
      document.body.appendChild(n);
    };
    document.body.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
