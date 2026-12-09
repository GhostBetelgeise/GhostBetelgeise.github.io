const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const canvas = document.getElementById("rain");
const ctx = canvas.getContext("2d");
const chars = "01アイウエオカキクケコサシスセソ<>/{}#$%";
const size = 16;
let drops = [];
let colors = [];

function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  const cols = Math.floor(canvas.width / size);
  drops = Array(cols).fill(0).map(() => Math.random() * canvas.height / size);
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
  ctx.font = size + "px monospace";
  drops.forEach((y, i) => {
    ctx.fillStyle = colors[i];
    ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * size, y * size);
    drops[i] = y * size > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
  });
}
if (!reduced) setInterval(draw, 70);

fetch("https://ghostbetelgeise.github.io/cyber-digest/data/latest.json")
  .then(r => r.json())
  .then(d => {
    const ul = document.getElementById("digest-list");
    d.items.slice(0, 5).forEach(i => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = i.link; a.textContent = i.title; a.target = "_blank"; a.rel = "noopener";
      li.append(a, " — " + i.summary);
      ul.append(li);
    });
  })
  .catch(() => { document.getElementById("digest").hidden = true; });