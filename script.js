/* ============ INSTELLINGEN (per countdown aanpassen) ============ */
const CONFIG = {
  start:  '2026-01-01T00:00:00',   // beginpunt van de voortgangsbalk
  target: '2027-01-01T00:00:00',   // moment waarop de countdown afloopt
  doneMessage: 'Gelukkig Nieuwjaar!',

  fireworks: {
    enabled: true,           // false = geen vuurwerk

    // Hoeveel vuurwerk
    launchDelayMin: 200,     // ms tussen raketten (minimaal)
    launchDelayMax: 700,    // ms tussen raketten (maximaal): lager = drukker
    doubleLaunchChance: 0.4, // kans (0 tot 1) dat er twee raketten tegelijk gaan
    maxRockets: 500,           // maximaal aantal raketten tegelijk in de lucht
    duration: 0,             // hoe lang het vuurwerk duurt in ms (0 = oneindig)

    // De explosie
    particlesMin: 700,        // minimaal aantal deeltjes per explosie
    particlesMax: 3100,       // maximaal aantal deeltjes per explosie
    particleSize: 1.6,       // grootte van een deeltje in pixels
    explosionPower: 4.5,     // hoe ver de deeltjes uitwaaieren
    particleLife: 0.75,         // levensduur: hoger = langer zichtbaar (0.5 tot 2)
    gravity: 0.03,           // hoe snel de vonken vallen

    // Uiterlijk
    trail: 0.22,             // lichtspoor: laag (0.05) = lange sporen, hoog (0.5) = kort
    explodeHeightMin: 0.05,  // hoogste punt van explosie (0 = bovenkant scherm)
    explodeHeightMax: 0.50,  // laagste punt van explosie (1 = onderkant scherm)
    colors: [45, 35, 200, 330, 10, 160], // tinten (0 tot 360): goud, blauw, roze, rood, groen
  },
};
/* zet ?test achter de url om de eindstand en het vuurwerk te bekijken. */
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
  document.body.classList.add('finished'); // verbergt de koptekst en ondertitel
  el.box.classList.add('done');
  el.box.textContent = CONFIG.doneMessage;
  el.bar.style.width = '100%';
  if (CONFIG.fireworks.enabled) startFireworks(CONFIG.fireworks);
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
function startFireworks(fw) {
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

  const rand = (a, b) => a + Math.random() * (b - a);
  const rockets = [];
  const sparks = [];

  function launch() {
    if (rockets.length >= fw.maxRockets) return;
    rockets.push({
      x: W * rand(0.15, 0.85),
      y: H,
      vy: -(H * 0.011 + Math.random() * H * 0.006),
      vx: (Math.random() - 0.5) * 1.2,
      targetY: H * rand(fw.explodeHeightMin, fw.explodeHeightMax),
      hue: fw.colors[Math.floor(Math.random() * fw.colors.length)],
    });
  }

  function explode(r) {
    const count = Math.round(rand(fw.particlesMin, fw.particlesMax));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * fw.explosionPower + 1;
      sparks.push({
        x: r.x, y: r.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1,
        decay: rand(0.008, 0.02) / fw.particleLife,
        hue: r.hue + (Math.random() - 0.5) * 20,
      });
    }
  }

  const startTime = performance.now();
  let nextLaunch = 0;

  function frame(t) {
    const stopping = fw.duration > 0 && t - startTime > fw.duration;

    // spoor: oude frame langzaam laten vervagen
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${fw.trail})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    if (!stopping && t > nextLaunch) {
      launch();
      if (Math.random() < fw.doubleLaunchChance) launch();
      nextLaunch = t + rand(fw.launchDelayMin, fw.launchDelayMax);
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
      s.vx *= 0.985; s.vy = s.vy * 0.985 + fw.gravity;
      s.life -= s.decay;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.fillStyle = `hsl(${s.hue} 100% ${55 + s.life * 25}% / ${Math.min(1, s.life)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, fw.particleSize, 0, Math.PI * 2);
      ctx.fill();
    }

    // Klaar? Canvas opruimen zodra alles is uitgedoofd
    if (stopping && !rockets.length && !sparks.length) {
      canvas.remove();
      window.removeEventListener('resize', resize);
      return;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

updateCountdown();
timer = setInterval(updateCountdown, 1000);