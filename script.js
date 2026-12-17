const START = new Date('2026-12-01T00:00:00'); // beginpunt voor de voortgangsbalk
const TARGET = new Date('2027-01-01T00:00:00');

const el = {
  box: document.getElementById('countdown'),
  d: document.getElementById('d'),
  h: document.getElementById('h'),
  m: document.getElementById('m'),
  s: document.getElementById('s'),
  bar: document.getElementById('bar'),
};

const pad = n => String(n).padStart(2, '0');

function updateCountdown() {
  const now = new Date();
  const diff = TARGET - now;

  if (diff <= 0) {
    el.box.classList.add('done');
    el.box.textContent = 'Gelukkig Nieuwjaar! 🎆';
    el.bar.style.width = '100%';
    clearInterval(timer);
    return;
  }

  const total = Math.floor(diff / 1000);
  el.d.textContent = Math.floor(total / 86400);
  el.h.textContent = pad(Math.floor(total / 3600) % 24);
  el.m.textContent = pad(Math.floor(total / 60) % 60);
  el.s.textContent = pad(total % 60);

  const progress = (now - START) / (TARGET - START);
  el.bar.style.width = Math.min(100, Math.max(0, progress * 100)) + '%';
}

updateCountdown();
const timer = setInterval(updateCountdown, 1000);