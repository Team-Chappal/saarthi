// SAARTHI — page contract: paper stage, scenes, captions, sound events and text read-check.
import { W, H, C, paper, setTXT, wrap, measure, rrect } from './engine.js';
import { scenesA } from './scenes_a.js';
import { scenesB } from './scenes_b.js';

const cv = document.getElementById('c');
const g = cv.getContext('2d');

await Promise.all(
  [300, 400, 500, 600, 700].map((w) => document.fonts.load(`${w} 40px Jost`)),
);

const res = await fetch('timing.json');
if (!res.ok) throw new Error('timing.json is missing: run node scripts/make_timing.mjs');
const timing = await res.json();
const SC = timing.scenes;

// Scene-local line windows: scenes_a/scenes_b address narration lines as L[sceneId][lineId].t0.
const L = {};
for (const [id, l] of Object.entries(timing.lines)) {
  (L[l.scene] ||= {})[id] = { t0: l.t0 - SC[l.scene].t0, t1: l.t1 - SC[l.scene].t0, text: l.text };
}

const EV = [];
const env = {
  scenes: SC,
  L,
  ev(id, t, type, extra = {}) {
    EV.push({ t: +(SC[id].t0 + t).toFixed(4), type, ...extra });
  },
};

const SCENES = [...scenesA(env), ...scenesB(env)];
EV.sort((a, b) => a.t - b.t);
const total = SCENES.reduce((m, s) => Math.max(m, s.dur), 0);
window.DUR = timing.dur ?? total;
window.EV = EV;
window.SCENES = SCENES.map((s) => ({ id: s.id, dur: s.dur }));

const CAP_H = 116;
function drawCaption(cue, t) {
  const a = Math.min(1, (t - cue.t0) / 0.22, (cue.t1 - t) / 0.22);
  if (a <= 0) return;
  g.save();
  g.globalAlpha = Math.min(1, a);
  // soft paper fade so the caption band always sits on clean paper
  const gr = g.createLinearGradient(0, H - 190, 0, H);
  gr.addColorStop(0, 'rgba(243,239,230,0)');
  gr.addColorStop(0.42, 'rgba(243,239,230,0.92)');
  gr.addColorStop(1, 'rgba(243,239,230,1)');
  g.fillStyle = gr;
  g.fillRect(0, H - 190, W, 190);

  const x = 120;
  const maxW = 1620;
  const size = 30, weight = 500, lh = 39;
  g.font = `${weight} ${size}px 'Jost', 'Segoe UI', sans-serif`;
  g.letterSpacing = '0px';
  const lines = wrap(g, cue.text, size, weight, maxW);
  const shown = lines.slice(0, 2);
  const baseLast = H - 36;
  const ruleY = H - 128;
  const dy = (1 - Math.min(1, (t - cue.t0) / 0.3)) * 8;

  // rule + orange marker (kept above the two-line caption band)
  g.strokeStyle = C.tint;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x + 26, ruleY);
  g.lineTo(1800, ruleY);
  g.stroke();
  g.fillStyle = C.accent;
  g.beginPath();
  g.arc(x + 8, ruleY, 7, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = C.ink;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  shown.forEach((line, i) => {
    const y = baseLast - (shown.length - 1 - i) * lh + dy;
    g.fillText(line, x, y);
  });

  // small unit label above the rule, right aligned
  g.font = "600 17px 'Jost', 'Segoe UI', sans-serif";
  g.letterSpacing = '2.6px';
  g.fillStyle = C.mute;
  g.textAlign = 'right';
  g.fillText('SAARTHI', 1800, ruleY - 14);

  g.restore();
}

function findScene(t) {
  for (const s of SCENES) {
    const sc = SC[s.id];
    if (t >= sc.t0 && t < sc.t1) return { s, t0: sc.t0, t1: sc.t1, lt: t - sc.t0 };
  }
  return null;
}

const Q = new URLSearchParams(location.search);
const NO_SUB = Q.has('nosub');

function render(t, capture = false) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  paper(g);

  const cur = findScene(t);
  if (cur) {
    g.save();
    cur.s.draw(g, cur.lt, cur.t0);
    g.restore();
  }

  if (!NO_SUB && !capture) {
    for (const cue of timing.captions) {
      if (t >= cue.t0 && t < cue.t1) drawCaption(cue, t);
    }
  }
}

window.render = (t) => render(t);
window.TEXTS = (t) => {
  const out = [];
  setTXT(out);
  try { render(t, true); } finally { setTXT(null); }
  return out;
};
window.READY = true;
