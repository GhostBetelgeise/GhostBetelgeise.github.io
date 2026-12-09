const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Нижняя панель ---------- */
window.getDock = function () {
  var d = document.querySelector(".dock");
  if (!d) {
    d = document.createElement("div");
    d.className = "dock";
    var c = document.createElement("div");
    c.className = "dock-controls";
    d.appendChild(c);
    document.body.appendChild(d);
    if ("ResizeObserver" in window) {
      new ResizeObserver(function () {
        document.body.style.paddingBottom = d.offsetHeight + "px";
      }).observe(d);
    }
  }
  return d;
};

/* ---------- Дождь (половинное разрешение) ---------- */
const canvas = document.getElementById("rain");
const ctx = canvas.getContext("2d");
const chars = "01アイウエオカキクケコサシスセソ<>/{}#$%";
const SCALE = 0.5;
const STEP = 16 * SCALE;
let drops = [];
let colors = [];

function resize() {
  canvas.width = Math.ceil(innerWidth * SCALE);
  canvas.height = Math.ceil(innerHeight * SCALE);
  const cols = Math.floor(canvas.width / STEP);
  drops = Array(cols).fill(0).map(() => Math.random() * canvas.height / STEP);
  colors = Array(cols).fill(0).map((_, i) => {
    const t = i / Math.max(cols - 1, 1);
    return `hsl(${355 - t * 140}, 45%, 45%)`;
  });
}
resize();
addEventListener("resize", resize);

function draw() {
  ctx.fillStyle = "rgba(7,9,13,.12)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = STEP + "px monospace";
  drops.forEach((y, i) => {
    ctx.fillStyle = colors[i];
    ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * STEP, y * STEP);
    drops[i] = y * STEP > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
  });
}

let lastRain = 0;
function rainLoop(now) {
  requestAnimationFrame(rainLoop);
  if (document.hidden || now - lastRain < 80) return;
  lastRain = now;
  draw();
}
if (!reduced) requestAnimationFrame(rainLoop);

/* ---------- Язык RU / EN ---------- */
(function () {
  var PAIRS = [
    ["Владислав Ильин", "Vladislav Ilin"],
    ["Аналитик SOC · Detection Engineering · Red & Blue", "SOC Analyst · Detection Engineering · Red & Blue"],
    ["Атака", "Attack"],
    ["Защита", "Defense"],
    ["Смотрю на инфраструктуру глазами нарушителя.", "I look at infrastructure through the attacker's eyes."],
    ["Нахожу атаку в журналах и закрываю повторение.", "I find the attack in the logs and make sure it can't repeat."],
    ["Навыки", "Skills"],
    ["Проекты", "Projects"],
    ["Пентест веб-приложений", "Web app pentesting"],
    ["SOC-мониторинг", "SOC monitoring"],
    ["Журналы Windows / Linux", "Windows / Linux logs"],
    ["Плейбуки реагирования", "Response playbooks"],
    ["Аудит корпоративной ЛВС", "Corporate LAN audit"],
    ["— инвентаризация сегментов, анализ L2/L3, модель внутреннего нарушителя.", "— segment inventory, L2/L3 analysis, insider threat model."],
    ["[Заглушка]", "[Placeholder]"],
    ["— OSINT-проект или CTF-райтап.", "— an OSINT project or a CTF write-up."],
    ["— правила детектирования или лаборатория Wazuh.", "— detection rules or a Wazuh lab."],
    ["— ежедневный дайджест новостей ИБ на Python и LLM.", "— a daily infosec news digest built with Python and an LLM."],
    ["Открыть", "Open"],
    ["Сегодня в ИБ", "Today in infosec"],
    ["Весь дайджест и архив", "Full digest & archive"],
    ["Почта", "Email"]
  ];
  var map = {};
  PAIRS.forEach(function (p) { map[p[0]] = p[1]; });

  var STR = {
    ru: {
      ariaRed: "Выбрать красную таблетку", ariaBlue: "Выбрать синюю таблетку",
      t1: "whoami → аналитик SOC", t2: "mode → red & blue", t3: "focus → detection engineering",
      hTouch: "hint → нажми на руку, чтобы выбрать", hDesk: "hint → ← / → выбрать, Esc — сброс",
      uiOn: "UI: ВКЛ", uiOff: "UI: ВЫКЛ", bgOn: "ФОН: ВКЛ", bgOff: "ФОН: ВЫКЛ",
      uiAria: "Звук интерфейса", bgAria: "Фоновый звук", tickerAria: "Лента новостей ИБ", langAria: "Язык",
      metaDesc: "Аналитик SOC. Мониторинг, расследование инцидентов, detection engineering, OSINT и основы пентеста."
    },
    en: {
      ariaRed: "Choose the red pill", ariaBlue: "Choose the blue pill",
      t1: "whoami → SOC analyst", t2: "mode → red & blue", t3: "focus → detection engineering",
      hTouch: "hint → tap a hand to choose", hDesk: "hint → ← / → choose, Esc — reset",
      uiOn: "UI: ON", uiOff: "UI: OFF", bgOn: "BG: ON", bgOff: "BG: OFF",
      uiAria: "Interface sound", bgAria: "Background sound", tickerAria: "Infosec news ticker", langAria: "Language",
      metaDesc: "SOC analyst. Monitoring, incident investigation, detection engineering, OSINT and pentest fundamentals."
    }
  };

  var touch = matchMedia("(hover: none)").matches;
  var lang = "ru";
  try {
    var saved = localStorage.getItem("lang");
    lang = (saved === "en" || saved === "ru") ? saved
      : ((navigator.language || "").toLowerCase().indexOf("ru") === 0 ? "ru" : "en");
  } catch (e) {}

  var nodes = [];
  (function collect() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      var p = n.parentElement;
      if (!p || p.closest("script,style,canvas,.dock")) continue;
      var raw = n.nodeValue, tr = raw.trim();
      if (!tr || !map[tr]) continue;
      var at = raw.indexOf(tr);
      nodes.push({ node: n, lead: raw.slice(0, at), tail: raw.slice(at + tr.length), ru: tr, en: map[tr] });
    }
  })();

  function t(key) { return (STR[lang] && STR[lang][key]) || key; }

  function convertHint(el) {
    var s = el.textContent, out = s;
    if (lang === "en") {
      out = out.replace("нажми", touch ? "tap" : "click").replace("выбрана", "selected").replace("вернуть", "back");
    } else {
      out = out.replace(/\b(tap|click)\b/, "нажми").replace("selected", "выбрана").replace("back", "вернуть");
    }
    if (out !== s) el.textContent = out;
  }

  function applyAria() {
    var r = document.querySelector(".hand-red"), b = document.querySelector(".hand-blue");
    if (r) r.setAttribute("aria-label", t("ariaRed"));
    if (b) b.setAttribute("aria-label", t("ariaBlue"));
    var tk = document.querySelector(".ticker");
    if (tk) tk.setAttribute("aria-label", t("tickerAria"));
  }

  var wrap = document.createElement("div");
  wrap.className = "dock-lang";
  wrap.setAttribute("role", "group");
  ["ru", "en"].forEach(function (code) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "dock-btn";
    b.textContent = code.toUpperCase();
    b.dataset.lang = code;
    b.addEventListener("click", function () { set(code); });
    wrap.appendChild(b);
  });
  window.getDock().querySelector(".dock-controls").appendChild(wrap);

  function paintLang() {
    wrap.setAttribute("aria-label", t("langAria"));
    wrap.querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("on", b.dataset.lang === lang);
    });
  }

  function apply() {
    nodes.forEach(function (o) {
      o.node.nodeValue = o.lead + (lang === "en" ? o.en : o.ru) + o.tail;
    });
    document.documentElement.lang = lang;
    document.title = lang === "en" ? "Vladislav Ilin — SOC / Red & Blue" : "Владислав Ильин — SOC / Red & Blue";
    var m = document.querySelector('meta[name="description"]');
    if (m) m.setAttribute("content", t("metaDesc"));
    applyAria();
    document.querySelectorAll(".hand-hint").forEach(convertHint);
    paintLang();
  }

  function set(code) {
    if (code === lang) return;
    document.dispatchEvent(new Event("langbefore"));
    lang = code;
    try { localStorage.setItem("lang", code); } catch (e) {}
    apply();
    document.dispatchEvent(new Event("langchange"));
  }

  var box = document.querySelector(".hands");
  if (box) {
    new MutationObserver(function () {
      document.querySelectorAll(".hand-hint").forEach(convertHint);
    }).observe(box, { childList: true, characterData: true, subtree: true });
  }
  addEventListener("load", applyAria);

  window.I18N = { t: t, set: set, get lang() { return lang; } };
  apply();
})();

/* ---------- Дайджест ---------- */
function normalize(d) {
  const arr = Array.isArray(d) ? d
    : (d && (d.items || d.news || d.articles || d.entries || d.data)) || [];
  return arr.map(i => ({
    title: i.title || i.headline || i.name,
    link: i.link || i.url || i.href || "#",
    summary: i.summary || i.description || i.text || "",
  })).filter(i => i.title);
}

fetch("https://ghostbetelgeise.github.io/cyber-digest/data/latest.json")
  .then(r => r.json())
  .then(d => {
    const items = normalize(d).slice(0, 5);
    if (!items.length) throw new Error("empty");
    const ul = document.getElementById("digest-list");
    items.forEach(i => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = i.link; a.textContent = i.title; a.target = "_blank"; a.rel = "noopener";
      li.append(a);
      if (i.summary) li.append(" — " + i.summary);
      ul.append(li);
    });
  })
  .catch(() => { document.getElementById("digest").hidden = true; });
