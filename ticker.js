(function () {
  "use strict";

  var bar = document.querySelector("body > .bar");
  if (!bar || bar.querySelector(".nt-box")) return;

  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SPEED = 45; // пикселей в секунду
  var DATA_URL = "https://ghostbetelgeise.github.io/cyber-digest/data/latest.json";
  var getLang = function () { return window.getLang ? window.getLang() : "ru"; };

  var LABEL = { ru: "Лента новостей ИБ", en: "Infosec news feed" };
  var FALLBACK = {
    ru: [
      { title: "Cyber Digest — ежедневный дайджест новостей ИБ", link: "https://ghostbetelgeise.github.io/cyber-digest/" },
      { title: "Red & Blue: атака и защита в одном профиле", link: "" },
      { title: "SOC · DFIR · Detection engineering · OSINT", link: "" }
    ],
    en: [
      { title: "Cyber Digest — a daily infosec news digest", link: "https://ghostbetelgeise.github.io/cyber-digest/" },
      { title: "Red & Blue: attack and defense in one profile", link: "" },
      { title: "SOC · DFIR · Detection engineering · OSINT", link: "" }
    ]
  };

  // красный маркер для атак, синий для защиты
  var RED = /cve|0-?day|zero.?day|exploit|ransom|breach|leak|malware|botnet|\bapt\b|vulnerab|rce\b|уязвим|эксплойт|шифровальщик|утечк|взлом|атак|вредонос/i;
  var BLUE = /patch|update|advisory|hotfix|detect|defen[cs]e|mitigat|guidance|исправ|обновлен|патч|защит|рекомендац|обнаруж/i;

  /* ---------- Стили: бегущая строка между кнопками, эквалайзер скрыт ---------- */
  var css = `
body > .bar > .bar-ctl > .snd-btn { order: 0; }
body > .bar > .bar-ctl > .bar-lang { order: 2; }
body > .bar .snd-btn .eq { display: none; }

body > .bar > .nt-box {
  order: 1;
  flex: 1 1 0;
  min-width: 0;
  height: 36px;
  margin: 0 10px;
  box-sizing: border-box;
  overflow: hidden;
  pointer-events: auto;
  border: 1px solid #49405d;
  border-radius: 6px;
  background: rgba(16, 16, 25, .88);
  color: #8d96a3;
  font-size: 12px;
  letter-spacing: .04em;
  white-space: nowrap;
}
.nt-view {
  height: 100%;
  display: flex;
  align-items: center;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
          mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
}
.nt-track {
  display: inline-flex;
  flex: none;
  animation: nt-run var(--dur, 120s) linear infinite;
  will-change: transform;
}
/* пауза только при наведении мыши; после нажатия на ссылку строка едет дальше */
@media (hover: hover) and (pointer: fine) {
  .nt-box:hover .nt-track:not(.nt-go) { animation-play-state: paused; }
}
@keyframes nt-run { to { transform: translateX(calc(var(--shift, 50%) * -1)); } }

.nt-group { display: inline-flex; flex: none; }
.nt-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-right: 34px;
  color: inherit;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
}
a.nt-item:hover { color: #fff; }
a.nt-item:focus { outline: none; }
a.nt-item:focus-visible { outline: 1px solid rgba(207, 214, 222, .7); outline-offset: 2px; }
.nt-dot { width: 6px; height: 6px; flex: none; background: #6f5a9e; }
.nt-red .nt-dot { background: #e4636f; }
.nt-blue .nt-dot { background: #74a9ee; }

@media (min-width: 900px) {
  body > .bar > .nt-box { margin: 0 14px; font-size: 13px; }
}
@media (prefers-reduced-motion: reduce) {
  .nt-track { animation: none; }
  .nt-view { overflow-x: auto; -webkit-mask-image: none; mask-image: none; }
}
`;
  var style = document.createElement("style");
  style.id = "nt-css";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------- Разметка ---------- */
  var box = document.createElement("div");
  box.className = "nt-box";
  var view = document.createElement("div");
  view.className = "nt-view";
  box.appendChild(view);
  bar.appendChild(box);

  var data = null;

  function kindOf(it) {
    var s = it.title + " " + (it.tags || []).join(" ");
    if (RED.test(s)) return "red";
    if (BLUE.test(s)) return "blue";
    return "";
  }

  function itemEl(it) {
    var hasLink = it.link && it.link !== "#";
    var el = document.createElement(hasLink ? "a" : "span");
    el.className = "nt-item" + (kindOf(it) ? " nt-" + kindOf(it) : "");
    if (hasLink) {
      el.href = it.link;
      el.target = "_blank";
      el.rel = "noopener noreferrer";
    }
    var dot = document.createElement("i");
    dot.className = "nt-dot";
    var label = document.createElement("span");
    label.textContent = it.title;
    el.appendChild(dot);
    el.appendChild(label);
    return el;
  }

  function makeGroup(items) {
    var g = document.createElement("div");
    g.className = "nt-group";
    items.forEach(function (it) { g.appendChild(itemEl(it)); });
    return g;
  }

  function build() {
    var lg = getLang();
    var items = data && data.length ? data : FALLBACK[lg] || FALLBACK.ru;
    box.setAttribute("aria-label", LABEL[lg] || LABEL.ru);

    var track = document.createElement("div");
    track.className = "nt-track";
    var first = makeGroup(items);
    track.appendChild(first);
    view.replaceChildren(track);

    // добавляем копии, пока группа не станет шире окна, иначе петля даст провал
    var vw = view.clientWidth;
    var w = first.getBoundingClientRect().width;
    var guard = 0;
    while (w > 0 && w < vw * 1.1 && guard++ < 8) {
      items.forEach(function (it) { first.appendChild(itemEl(it)); });
      w = first.getBoundingClientRect().width;
    }

    if (!reduced && w > 0) {
      var clone = first.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
      track.style.setProperty("--shift", w + "px");
      track.style.setProperty("--dur", (w / SPEED).toFixed(1) + "s");
    }
  }

  // нажатие на ссылку: строка не останавливается, даже если курсор остался над ней
  view.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest("a");
    if (!link) return;
    var track = view.querySelector(".nt-track");
    if (track) track.classList.add("nt-go");
    link.blur();
  });
  box.addEventListener("pointerleave", function () {
    var track = view.querySelector(".nt-track");
    if (track) track.classList.remove("nt-go");
  });

  /* ---------- Данные дайджеста ---------- */
  function tagsOf(i) {
    var t = i.tags || i.categories || i.category || i.topic;
    if (!t) return [];
    return Array.isArray(t) ? t.map(String) : [String(t)];
  }

  function normalize(d) {
    var arr = Array.isArray(d) ? d : (d && (d.items || d.news || d.articles || d.entries || d.data)) || [];
    return arr.map(function (i) {
      return {
        title: i.title || i.headline || i.name,
        link: i.link || i.url || i.href || "",
        tags: tagsOf(i)
      };
    }).filter(function (i) { return i.title; });
  }

  build();

  var ready = window.digestReady && typeof window.digestReady.then === "function"
    ? window.digestReady
    : fetch(DATA_URL).then(function (r) { return r.json(); }).then(normalize);

  ready.then(function (items) {
    if (!items || !items.length) return;
    data = items.slice(0, 12);
    build();
  }).catch(function () {});

  window.addEventListener("langchange", build);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);

  if (window.ResizeObserver) {
    var lastW = Math.round(box.getBoundingClientRect().width), timer = null;
    new ResizeObserver(function (entries) {
      var w = Math.round(entries[0].contentRect.width);
      if (w === lastW) return;
      lastW = w;
      clearTimeout(timer);
      timer = setTimeout(build, 250);
    }).observe(box);
  }
})();