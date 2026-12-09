const canvas = document.getElementById("rain");
const ctx = canvas.getContext("2d");
const chars = "01アイウエオカキクケコサシスセソ<>/{}#$%";
const size = 16;
let drops = [];

function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  drops = Array(Math.floor(canvas.width / size)).fill(0).map(() => Math.random() * canvas.height / size);
}
resize();
addEventListener("resize", resize);

function draw() {
  ctx.fillStyle = "rgba(5,7,10,.12)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = size + "px monospace";
  drops.forEach((y, i) => {
    const x = i * size;
    ctx.fillStyle = x < canvas.width / 2 ? "#ff2b3d" : "#2b8cff";
    ctx.fillText(chars[Math.floor(Math.random() * chars.length)], x, y * size);
    drops[i] = y * size > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
  });
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(draw, 55);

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