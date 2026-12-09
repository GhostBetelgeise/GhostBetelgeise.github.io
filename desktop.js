(function () {
  try {
    const mq = matchMedia("(min-width:1000px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Строка терминала
    const top = document.querySelector(".top");
    if (top) {
      const term = document.createElement("div");
      term.className = "term";
      term.innerHTML = '<span class="term-prompt">$</span> <span class="term-text"></span><span class="term-cursor">▌</span>';
      top.append(term);
      const out = term.querySelector(".term-text");
      const lines = [
        "whoami → аналитик SOC · detection engineering",
        "mode → red & blue: вижу и атаку, и защиту",
        "hint → ← / → выбрать таблетку, Esc — сбросить",
      ];
      let li = 0, ci = 0, del = false;
      (function tick() {
        if (!mq.matches) { setTimeout(tick, 1000); return; }
        if (reduced) { out.textContent = lines[0]; return; }
        const line = lines[li];
        if (!del) {
          ci++;
          out.textContent = line.slice(0, ci);
          if (ci === line.length) { del = true; setTimeout(tick, 2200); return; }
          setTimeout(tick, 45);
        } else {
          ci--;
          out.textContent = line.slice(0, ci);
          if (ci === 0) { del = false; li = (li + 1) % lines.length; setTimeout(tick, 300); return; }
          setTimeout(tick, 22);
        }
      })();
    }

    // Лента новостей из дайджеста
    fetch("https://ghostbetelgeise.github.io/cyber-digest/data/latest.json")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        const items = (d.items || []).slice(0, 10);
        if (!items.length || !top) return;
        const bar = document.createElement("div");
        bar.className = "ticker";
        bar.setAttribute("aria-label", "Лента новостей ИБ");
        const track = document.createElement("div");
        track.className = "ticker-track";
        for (let n = 0; n < 2; n++) {
          items.forEach(function (i) {
            const a = document.createElement("a");
            a.href = i.link;
            a.target = "_blank";
            a.rel = "noopener";
            a.textContent = i.title;
            track.append(a);
          });
        }
        bar.append(track);
        document.body.insertBefore(bar, top);
      })
      .catch(function () {});

    // Клавиши ← → Esc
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

    // Лёгкий параллакс рук за курсором
    const hands = document.querySelector(".hands");
    if (hands && !reduced) {
      addEventListener("pointermove", function (e) {
        if (!mq.matches || e.pointerType !== "mouse") return;
        const nx = e.clientX / innerWidth - 0.5;
        const ny = e.clientY / innerHeight - 0.5;
        hands.style.setProperty("--px", (nx * 14).toFixed(1) + "px");
        hands.style.setProperty("--py", (ny * 8).toFixed(1) + "px");
      });
    }
  } catch (err) {}
})();