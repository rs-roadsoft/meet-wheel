export const TEAM = ['Volodymyr', 'Nastya', 'Oleksandra', 'Dmitry', 'Aleksii', 'Kostyantyn', 'Anastasia', 'Anna'];
const COLORS = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b7fd1', '#f78c6b', '#8ecae6', '#c9f27b'];
const N = TEAM.length, SEG = Math.PI * 2 / N, TAU = Math.PI * 2;

// A spin is fully described by these numbers, so every Meet participant can replay it identically.
export function randomSpin() {
  return {
    id: Math.random().toString(36).slice(2),
    pick: Math.floor(Math.random() * N),
    jitter: (Math.random() - .5) * 0.7,
    turns: 5 + Math.floor(Math.random() * 3),
    dur: 4500 + Math.random() * 1000,
    at: Date.now(),
  };
}

export function createWheel({ onSpinRequest }) {
  const ctx = document.getElementById('c').getContext('2d');
  const winnerEl = document.getElementById('winner');
  let angle = 0, spinning = false, ac;

  function draw() {
    const R = 490, cx = 500, cy = 500;
    ctx.clearRect(0, 0, 1000, 1000);
    for (let i = 0; i < N; i++) {
      const a0 = angle + i * SEG;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a0 + SEG); ctx.closePath();
      ctx.fillStyle = COLORS[i]; ctx.fill();
      ctx.strokeStyle = '#0f1115'; ctx.lineWidth = 4; ctx.stroke();
      const mid = ((a0 + SEG / 2) % TAU + TAU) % TAU, flip = mid > Math.PI / 2 && mid < Math.PI * 1.5;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a0 + SEG / 2 + (flip ? Math.PI : 0));
      ctx.fillStyle = '#111'; ctx.textAlign = flip ? 'left' : 'right'; ctx.textBaseline = 'middle';
      ctx.font = '700 46px system-ui,sans-serif';
      ctx.fillText(TEAM[i], flip ? -(R - 30) : R - 30, 0); ctx.restore();
    }
  }

  function tick() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = 900;
      g.gain.setValueAtTime(.06, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .05);
      o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .05);
    } catch (e) { }
  }

  function showWinner(pick) {
    winnerEl.innerHTML = `<div class="lbl">Presenting today</div><div class="name">${TEAM[pick]}</div>`;
  }

  // Play a spin. With animate=false the wheel jumps straight to the result (late joiners).
  function play(s, animate = true) {
    if (s.pick < 0 || s.pick >= N) return;
    const target = -(s.pick * SEG + SEG / 2) + s.jitter * SEG;
    if (!animate) { angle = ((target % TAU) + TAU) % TAU; draw(); showWinner(s.pick); return; }
    spinning = true; winnerEl.innerHTML = '';
    const delta = ((target - angle) % TAU + TAU) % TAU + TAU * s.turns;
    const start = angle, t0 = performance.now();
    let last = null;
    (function frame(now) {
      const p = Math.min(1, (now - t0) / s.dur);
      angle = start + delta * (1 - Math.pow(1 - p, 4)); draw();
      const seg = Math.floor((((-angle) % TAU) + TAU) % TAU / SEG);
      if (seg !== last) { if (last !== null) tick(); last = seg; }
      if (p < 1) requestAnimationFrame(frame);
      else { angle %= TAU; spinning = false; showWinner(s.pick); }
    })(t0);
  }

  const request = () => { if (!spinning) onSpinRequest(); };
  document.getElementById('c').onclick = request;
  document.getElementById('hub').onclick = request;
  document.addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); request(); } });
  draw();
  return { play };
}
