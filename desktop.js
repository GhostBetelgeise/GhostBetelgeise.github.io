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

    /* ---------- Верхняя полоса новостей (наполняет ticker.js) ---------- */
    const newsbar = document.createElement("div");
    newsbar.className = "newsbar";
    newsbar.id = "bar-news";
    const rain = document.getElementById("rain");
    if (rain) rain.after(newsbar); else document.body.prepend(newsbar);

    /* ---------- Нижняя панель: контакты + звук/язык (кнопки звука строит sound.js) ---------- */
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
        if (p.closest(".bar,.newsbar,.term")) continue;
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

/* ---------- Подключение ticker.js и sound.js, если их нет в index.html ---------- */
(function () {
  function note(text) {
    var n = document.createElement("div");
    n.style.cssText = "position:fixed;left:8px;right:8px;bottom:calc(var(--bar-h) + 8px);z-index:99;background:#400;color:#fff;font:11px monospace;padding:6px;white-space:pre-wrap";
    n.textContent = text;
    document.body.appendChild(n);
  }

  // открой сайт с #debug в адресе, и ошибки скриптов покажутся плашкой
  if (location.hash === "#debug") {
    window.addEventListener("error", function (e) {
      note("JS: " + e.message + " (" + String(e.filename || "").split("/").pop() + ":" + e.lineno + ")");
    });
  }

  function load() {
    ["ticker.js", "sound.js"].forEach(function (name) {
      if (document.querySelector('script[src^="' + name + '"]')) return;
      var s = document.createElement("script");
      s.src = name + "?v=11";
      s.onerror = function () { note(name + ": файл не найден в корне репозитория"); };
      document.body.appendChild(s);
    });
  }

  // проверяем после разбора страницы, чтобы не загрузить скрипт дважды
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
