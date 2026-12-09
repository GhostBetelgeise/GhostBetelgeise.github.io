(function () {
  "use strict";

  const root = document.getElementById("contact");
  if (!root || document.getElementById("tc")) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mail = "ilin.sec@yandex.ru";

  const contacts = [
    { label: "telegram", value: "@Ilin_sec", href: "https://t.me/Ilin_sec", external: true },
    { label: "email", value: mail, href: "mailto:" + mail },
    { label: "github", value: "GhostBetelgeise", href: "https://github.com/GhostBetelgeise", external: true }
  ];

  const text = {
    ru: { copy: "Копировать", copied: "Скопировано", error: "Не удалось скопировать" },
    en: { copy: "Copy", copied: "Copied", error: "Could not copy" }
  };

  function words() {
    return text[window.getLang && window.getLang()] || text.ru;
  }

  const box = document.createElement("div");
  box.id = "tc";
  box.className = "tc";

  const cursor = document.createElement("span");
  cursor.className = "tc-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.textContent = "▌";

  const status = document.createElement("span");
  status.className = "tc-status";
  status.setAttribute("role", "status");

  const rows = contacts.map(function (contact) {
    const line = document.createElement("div");
    line.className = "tc-line";

    const key = document.createElement("span");
    key.className = "tc-k";

    const arrow = document.createElement("span");
    arrow.className = "tc-a";
    arrow.setAttribute("aria-hidden", "true");

    const value = document.createElement("a");
    value.className = "tc-v";
    value.href = contact.href;
    value.hidden = true;
    value.setAttribute("aria-label", contact.label + ": " + contact.value);
    if (contact.external) {
      value.target = "_blank";
      value.rel = "noopener noreferrer";
    }

    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "tc-copy";
    copy.hidden = true;
    copy.textContent = "⧉";

    function labelCopy() {
      const label = words().copy + ": " + contact.value;
      copy.title = label;
      copy.setAttribute("aria-label", label);
    }

    let timer;
    labelCopy();
    window.addEventListener("langchange", labelCopy);

    copy.addEventListener("click", async function () {
      let ok = false;
      try {
        await navigator.clipboard.writeText(contact.value);
        ok = true;
      } catch (error) {
        // Ссылка остаётся доступной, даже если браузер запретил копирование.
      }

      clearTimeout(timer);
      const message = ok ? words().copied : words().error;
      copy.textContent = ok ? "✓" : "!";
      copy.title = message;
      status.textContent = message + ": " + contact.value;

      timer = setTimeout(function () {
        copy.textContent = "⧉";
        labelCopy();
      }, 1200);
    });

    line.append(key, arrow, value, copy);
    box.appendChild(line);

    return { contact, line, key, arrow, value, copy };
  });

  box.appendChild(status);

  ["lily", "lily2", "contact-list"].forEach(function (id) {
    const old = document.getElementById(id);
    if (old && root.contains(old)) old.remove();
  });

  root.appendChild(box);

  function delay(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  async function type(el, value) {
    el.after(cursor);
    for (let i = 1; i <= value.length; i++) {
      if (reduced.matches) break;
      el.textContent = value.slice(0, i);
      await delay(24 + Math.random() * 18);
    }
    el.textContent = value;
  }

  let started = false;

  async function start() {
    if (started) return;
    started = true;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];

      if (reduced.matches) {
        row.key.textContent = row.contact.label;
        row.arrow.textContent = "→";
        row.value.textContent = row.contact.value;
        row.value.hidden = false;
      } else {
        await type(row.key, row.contact.label);
        await type(row.arrow, "→");
        row.value.hidden = false;
        await type(row.value, row.contact.value);
      }

      row.copy.hidden = false;
      if (i < rows.length - 1 && !reduced.matches) await delay(220);
    }

    cursor.remove();
  }

  if (reduced.matches || !("IntersectionObserver" in window)) {
    start();
  } else {
    const observer = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
      observer.disconnect();
      start();
    });
    observer.observe(box);
  }
})();