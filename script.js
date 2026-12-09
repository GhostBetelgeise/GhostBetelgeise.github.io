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
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reduced) setInterval(draw, 70);

// x, угол открытой, угол закрытой, длина, изгиб, ширина основания
const FINGERS = [
  [72, -24, 26, 58, -6, 8],
  [88, -10, 14, 82, -4, 8],
  [106, 4, -8, 92, 3, 8],
  [123, 17, -24, 76, 6, 8],
];
const THUMB = [140, 64, 20, 56, 5, 10];

function claw(L, k, w) {
  return `M${-w} 0 C${-w} ${-0.4 * L} ${-4 + k * 0.3} ${-0.75 * L} ${k} ${-L} ` +
         `C${4 + k * 0.6} ${-0.75 * L} ${w} ${-0.4 * L} ${w} 0 Z`;
}

function handSVG(side) {
  const mirror = side === "red";
  const g = `fg-${side}`, m = `m-${side}`, mg = `mg-${side}`, pg = `pg-${side}`;
  const rim = 'stroke="currentColor" stroke-opacity=".35" stroke-width=".8"';
  const defs =
    `<defs>` +
    `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="currentColor"/><stop offset=".3" stop-color="currentColor" stop-opacity=".5"/>` +
    `<stop offset=".62" stop-color="#1a1e26"/><stop offset="1" stop-color="#161a21"/></linearGradient>` +
    `<linearGradient id="${pg}" gradientUnits="userSpaceOnUse" x1="0" y1="170" x2="0" y2="260">` +
    `<stop offset="0" stop-color="#161a21"/><stop offset="1" stop-color="#10131a"/></linearGradient>` +
    `<linearGradient id="${mg}" gradientUnits="userSpaceOnUse" x1="0" y1="215" x2="0" y2="300">` +
    `<stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>` +
    `<mask id="${m}" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="300">` +
    `<rect width="200" height="300" fill="url(#${mg})"/></mask></defs>`;

  const veins = ["M84 232 C80 252 86 272 82 298", "M98 226 C96 250 102 274 98 298",
                 "M112 232 C116 252 110 274 114 298", "M72 244 C68 262 72 282 68 298"]
    .map(d => `<path d="${d}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.1"/>`).join("");
  const palm =
    `<g mask="url(#${m})"><path d="M70 300 C68 262 60 238 58 214 C56 192 62 176 76 170 L128 170 ` +
    `C142 176 148 196 145 218 C142 244 134 270 132 300 Z" fill="url(#${pg})" ${rim}/>${veins}</g>` +
    `<path d="M80 176 C82 196 78 208 82 222 M118 176 C116 196 120 208 116 222" fill="none" stroke="#252b36" stroke-width="1"/>`;

  const pill =
    `<g class="pill"><rect x="-22" y="-10" width="44" height="20" rx="10" fill="#0c0e13" stroke="currentColor" stroke-width="1.3"/>` +
    `<path class="pill-fill" d="M0 -10 H12 a10 10 0 0 1 0 20 H0 Z" fill="currentColor"/></g>`;

  const fingers = FINGERS.map(([x, a, c, L, k, w], i) =>
    `<path class="cf" style="--x:${x}px;--a:${a}deg;--c:${c}deg;--i:${i}" d="${claw(L, k, w)}" fill="url(#${g})" ${rim}/>`
  ).join("");
  const [tx, ta, tc, tL, tk, tw] = THUMB;
  const thumb =
    `<path class="cf" style="--x:${tx}px;--y:214px;--a:${ta}deg;--c:${tc}deg;--i:4" d="${claw(tL, tk, tw)}" fill="url(#${g})" ${rim}/>`;

  const body = palm + pill + fingers + thumb;
  const wrap = mirror ? `<g transform="translate(200 0) scale(-1 1)">${body}</g>` : body;
  return `<svg viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg">${defs}${wrap}</svg>`;
}

const hands = document.querySelectorAll(".hand");
hands.forEach(el => {
  el.innerHTML = handSVG(el.dataset.side);
  el.addEventListener("click", () => el.classList.toggle("open"));
});
if (reduced) hands.forEach(el => el.classList.add("open"));
else hands.forEach((el, i) => setTimeout(() => el.classList.add("open"), 400 + i * 500));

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