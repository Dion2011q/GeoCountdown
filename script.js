/* ============ INSTELLINGEN (per countdown aanpassen) ============ */
const CONFIG = {
  target: '2027-01-01T00:00:00',   // moment waarop de countdown afloopt
  start:  '2026-12-01T00:00:00',   // beginpunt van de balk
  doneMessage: 'Gelukkig Nieuwjaar! 🎆',
  fireworks: true,                 // false = geen vuurwerk
};
/* Tip: zet ?test achter de url (bv. index.html?test) om de eindstand
   en het vuurwerk meteen te bekijken. */
/* ================================================================ */

const TARGET = new Date(CONFIG.target);
const START = new Date(CONFIG.start);
const TEST = new URLSearchParams(location.search).has('test');
let timer; // vooraf declareren, anders crasht finish() bij een directe aanroep

const el = {
  box: document.getElementById('countdown'),
  d: document.getElementById('d'),
  h: document.getElementById('h'),
  m: document.getElementById('m'),
  s: document.getElementById('s'),
  bar: document.getElementById('bar'),
};

const pad = n => String(n).padStart(2, '0');

let finished = false;
function finish() {
  if (finished) return;   // voorkomt dat het vuurwerk dubbel start
  finished = true;
  clearInterval(timer);
  el.box.classList.add('done');
  el.box.textContent = CONFIG.doneMessage;
  el.bar.style.width = '100%';
  if (CONFIG.fireworks) startFireworks();
}

function updateCountdown() {
  const now = new Date();
  const diff = TARGET - now;

  if (diff <= 0 || TEST) return finish();

  const total = Math.floor(diff / 1000);
  el.d.textContent = Math.floor(total / 86400);
  el.h.textContent = pad(Math.floor(total / 3600) % 24);
  el.m.textContent = pad(Math.floor(total / 60) % 60);
  el.s.textContent = pad(total % 60);

  const progress = (now - START) / (TARGET - START);
  el.bar.style.width = Math.min(100, Math.max(0, progress * 100)) + '%';
}

/* ------------------------- Vuurwerk ------------------------- */
function startFireworks() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'fireworks';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  let W, H, dpr;
  function resize() {
    dpr = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const COLORS = [45, 35, 200, 330, 10, 160]; // tinten (HSL), veel goud
  const rockets = [];
  const sparks = [];

  function launch() {
    rockets.push({
      x: W * (0.15 + Math.random() * 0.7),
      y: H,
      vy: -(H * 0.011 + Math.random() * H * 0.006),
      vx: (Math.random() - 0.5) * 1.2,
      targetY: H * (0.15 + Math.random() * 0.35),
      hue: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
  }

  function explode(r) {
    const count = 70 + Math.floor(Math.random() * 40);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * 4.5 + 1;
      sparks.push({
        x: r.x, y: r.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, decay: 0.008 + Math.random() * 0.012,
        hue: r.hue + (Math.random() - 0.5) * 20,
      });
    }
  }

  let last = 0, nextLaunch = 0;
  function frame(t) {
    // spoor: oude frame langzaam laten vervagen
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    if (t > nextLaunch) {
      launch();
      if (Math.random() < 0.4) launch();
      nextLaunch = t + 350 + Math.random() * 650;
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx; r.y += r.vy; r.vy *= 0.985;
      ctx.fillStyle = `hsl(${r.hue} 100% 80%)`;
      ctx.fillRect(r.x, r.y, 2, 6);
      if (r.y <= r.targetY || r.vy > -1.5) { explode(r); rockets.splice(i, 1); }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy;
      s.vx *= 0.985; s.vy = s.vy * 0.985 + 0.05; // zwaartekracht
      s.life -= s.decay;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.fillStyle = `hsl(${s.hue} 100% ${55 + s.life * 25}% / ${s.life})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

updateCountdown();
timer = setInterval(updateCountdown, 1000);