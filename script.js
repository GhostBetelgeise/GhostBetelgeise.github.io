const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Дождь (половинное разрешение, ~12 кадров/с) ---------- */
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

/* ---------- Дайджест: один запрос на всю страницу ---------- */
function normalize(d) {
  const arr = Array.isArray(d) ? d
    : (d && (d.items || d.news || d.articles || d.entries || d.data)) || [];
  return arr.map(i => ({
    title: i.title || i.headline || i.name,
    link: i.link || i.url || i.href || "#",
    summary: i.summary || i.description || i.text || "",
  })).filter(i => i.title);
}

// desktop.js берёт готовый результат отсюда (для ленты внизу)
window.digestReady = fetch("https://ghostbetelgeise.github.io/cyber-digest/data/latest.json")
  .then(r => r.json())
  .then(normalize)
  .catch(() => []);

window.digestReady.then(all => {
  const items = all.slice(0, 5);
  if (!items.length) { document.getElementById("digest").hidden = true; return; }
  const ul = document.getElementById("digest-list");
  items.forEach(i => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = i.link; a.textContent = i.title; a.target = "_blank"; a.rel = "noopener";
    li.append(a);
    if (i.summary) li.append(" — " + i.summary);
    ul.append(li);
  });
});
