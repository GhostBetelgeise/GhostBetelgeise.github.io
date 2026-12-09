(function () {
  try {
    var fl = document.createElement("link");
    fl.rel = "stylesheet";
       fl.href = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@500;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap";
    document.head.appendChild(fl);
  } catch (e) {}

  function banner(msg) {
    var d = document.createElement("div");
    d.style.cssText = "position:fixed;left:0;right:0;bottom:110px;z-index:99;background:#400;color:#fff;font:11px monospace;padding:6px;white-space:pre-wrap";
    d.textContent = "desktop.js: " + msg;
    document.body.appendChild(d);
  }

  try {
    const I = window.I18N || { t: function (k) { return k; } };
    const mq = matchMedia("(min-width:900px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = matchMedia("(hover: none)").matches;
    const top = document.querySelector(".top");
    const ONLY_DESKTOP = false;

    // Строка терминала
    let li = 0, ci = 0, del = false, out = null;
    function getLines() {
      return [I.t("t1"), I.t("t2"), I.t("t3"), touch ? I.t("hTouch") : I.t("hDesk")];
    }
    if (top) {
      const term = document.createElement("div");
      term.className = "term";
      term.innerHTML = '<span class="term-prompt">$</span> <span class="term-text"></span><span class="term-cursor">▌</span>';
      top.append(term);
      out = term.querySelector(".term-text");
      (function tick() {
        const lines = getLines();
        if (reduced) { out.textContent = lines[0]; return; }
        const line = lines[li % lines.length];
        if (!del) {
          ci++;
          out.textContent = line.slice(0, ci);
          if (ci >= line.length) { del = true; setTimeout(tick, 2200); return; }
          setTimeout(tick, 45);
        } else {
          ci--;
          out.textContent = line.slice(0, Math.max(ci, 0));
          if (ci <= 0) { del = false; li = (li + 1) % lines.length; setTimeout(tick, 300); return; }
          setTimeout(tick, 22);
        }
      })();
    }

    // Лента новостей (в нижней панели)
    const FALLBACK = [
      { title: "Cyber Digest — ежедневный дайджест новостей ИБ", link: "https://ghostbetelgeise.github.io/cyber-digest/" },
      { title: "Red & Blue: атака и защита в одном профиле", link: "#" },
      { title: "SOC · DFIR · Detection engineering · OSINT", link: "#" },
    ];

    function normalize(d) {
      const arr = Array.isArray(d) ? d
        : (d && (d.items || d.news || d.articles || d.entries || d.data)) || [];
      return arr.map(function (i) {
        return { title: i.title || i.headline || i.name, link: i.link || i.url || i.href || "#" };
      }).filter(function (i) { return i.title; });
    }

    function buildTicker(items) {
      let list = items.slice(0, 10);
      while (list.length < 8) list = list.concat(items);
      const bar = document.createElement("div");
      bar.className = "ticker";
      bar.setAttribute("aria-label", I.t("tickerAria"));
      const track = document.createElement("div");
      track.className = "ticker-track";
      for (let n = 0; n < 2; n++) {
        list.forEach(function (i) {
          const a = document.createElement("a");
          a.href = i.link;
          if (i.link !== "#") { a.target = "_blank"; a.rel = "noopener"; }
          a.textContent = i.title;
          track.append(a);
        });
      }
      bar.append(track);
      (window.getDock ? window.getDock() : document.body).appendChild(bar);
    }

    fetch("https://ghostbetelgeise.github.io/cyber-digest/data/latest.json")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        const items = normalize(d);
        buildTicker(items.length ? items : FALLBACK);
      })
      .catch(function () { buildTicker(FALLBACK); });

    // Шифрование текста сжатой стороны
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
        const orig = n.nodeValue;
        nodes.push({
          node: n, orig: orig,
          th: Array.from({ length: orig.length }, function () { return Math.random(); }),
          cur: Array.from({ length: orig.length }, rc),
        });
      }
      return { root: root, nodes: nodes, prog: 0, target: 0, frozenFor: null };
    }

    function renderEnc(e, flicker) {
      e.nodes.forEach(function (o) {
        let s = "";
        for (let i = 0; i < o.orig.length; i++) {
          const ch = o.orig[i];
          if (/\s/.test(ch)) { s += ch; continue; }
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

    // смена языка: сначала возвращаем настоящий текст, потом пересобираем шифр
    document.addEventListener("langbefore", function () {
      ["red", "blue"].forEach(function (k) {
        const e = encs[k];
        if (e) { e.prog = 0; renderEnc(e, false); }
      });
    });
    document.addEventListener("langchange", function () {
      encs.red = makeEnc("red");
      encs.blue = makeEnc("blue");
      syncEnc();
      ["red", "blue"].forEach(function (k) {
        if (encs[k]) encs[k].prog = encs[k].target;
      });
      li = 0; ci = 0; del = false;
      if (out) out.textContent = "";
      const tk = document.querySelector(".ticker");
      if (tk) tk.setAttribute("aria-label", I.t("tickerAria"));
    });

    setInterval(function () {
      if (document.hidden) return;
      const active = !ONLY_DESKTOP || mq.matches;
      ["red", "blue"].forEach(function (k) {
        const e = encs[k];
        if (!e) return;
        const target = active ? e.target : 0;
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

    // Звук
    var sc = document.createElement("script");
    sc.src = "sound.js?v=5";
    document.body.appendChild(sc);
  } catch (err) {
    banner(err && err.message ? err.message : err);
  }
})();
