// Shared drawing helpers for the SAARTHI film: labels, cards, pills, clock, phone,
// beat dots, arrows, check marks. Everything is drawn on the 1920×1080 paper canvas.
import { C, W, H, clamp, lerp, seg, ss, eo, eio, bell, popS, mix, text, measure, wrap, rrect, line, dot, checkMark, arrowHead, quadPts } from './engine.js';

export { measure, wrap };

// small caps chapter tag, top-left
export function tag(g, s, T, t0 = 0, o = {}) {
  const a = eo(seg(T, t0, t0 + .45)) * (o.a ?? 1); if (a <= 0) return;
  text(g, s, o.x ?? 112, (o.y ?? 80) + 8 * (1 - eo(seg(T, t0, t0 + .5))), { size: o.size ?? 21, w: 600, col: o.col ?? C.mute, track: 3.0, a });
}

// generic rounded box with alpha
export function box(g, x, y, w, h, { fill = C.paper, stroke = C.ink, lw = 3.5, r = 24, dash = null, a = 1 } = {}) {
  if (a <= 0) return;
  rrect(g, x, y, w, h, r, { fill, stroke, lw, dash });
  if (a < 1) { /* caller handles alpha via composite helper below */ }
}
export function rbox(g, x, y, w, h, { fill = C.paper, stroke = C.ink, lw = 3.5, r = 24, dash = null, a = 1, rot = null } = {}) {
  if (a <= 0 || w <= 0 || h <= 0) return;
  g.save(); g.globalAlpha *= clamp(a);
  if (rot != null) { g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.translate(-(x + w / 2), -(y + h / 2)); }
  rrect(g, x, y, w, h, r, { fill, stroke, lw, dash });
  g.restore();
}

// pill label; y is the vertical CENTRE; returns {w,h}
export function pill(g, s, x, cy, o = {}) {
  const size = o.size ?? 26, w = o.w ?? 600, padX = o.padX ?? 20, track = o.track ?? 0;
  const tw = measure(g, s, size, w, track);
  const h = o.h ?? Math.round(size * 1.62 + 14), pw = o.wd ?? Math.round(tw + padX * 2);
  const x0 = o.align === 'center' ? x - pw / 2 : o.align === 'right' ? x - pw : x;
  const a = o.a ?? 1; if (a <= 0) return { w: pw, h };
  g.save(); g.globalAlpha *= clamp(a);
  rrect(g, x0, cy - h / 2, pw, h, o.r ?? h / 2, { fill: o.fill ?? C.tint, stroke: o.stroke ?? null, lw: o.lw ?? 3, dash: o.dash ?? null });
  text(g, s, x0 + pw / 2, cy + size * .345, { size, w, col: o.col ?? C.ink, align: 'center', track });
  g.restore();
  return { w: pw, h, x0 };
}
export function pillW(g, s, o = {}) {
  const size = o.size ?? 26, w = o.w ?? 600, padX = o.padX ?? 20, track = o.track ?? 0;
  return o.wd ?? Math.round(measure(g, s, size, w, track) + padX * 2);
}

// rise-and-fade entrance for a text or group
export function ent(T, t0, d = .42, dy = 18) {
  const u = seg(T, t0, t0 + d), a = eo(seg(T, t0, t0 + Math.min(.28, d)));
  return { a, dy: dy * (1 - eo(u)), u };
}

// clock face: circle + 12 ticks + hour/minute hands (hh=0..23, mm=0..59)
export function clock(g, cx, cy, r, hh, mm, { col = C.ink, lw = 5, fill = C.paper, a = 1, thick = 1 } = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= clamp(a); g.lineCap = 'round';
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  g.strokeStyle = col; g.lineWidth = lw; g.stroke();
  for (let i = 0; i < 12; i++) {
    const an = i / 12 * Math.PI * 2, len = i % 3 === 0 ? .17 : .09;
    g.lineWidth = i % 3 === 0 ? lw * .9 : lw * .6;
    g.beginPath(); g.moveTo(cx + Math.sin(an) * r * (1 - len), cy - Math.cos(an) * r * (1 - len)); g.lineTo(cx + Math.sin(an) * r * .86, cy - Math.cos(an) * r * .86); g.stroke();
  }
  const ha = ((hh % 12) + mm / 60) / 12 * Math.PI * 2, ma = mm / 60 * Math.PI * 2;
  g.strokeStyle = col; g.lineWidth = lw * 1.25 * thick;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ha) * r * .46, cy - Math.cos(ha) * r * .46); g.stroke();
  g.lineWidth = lw * .95 * thick;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ma) * r * .68, cy - Math.cos(ma) * r * .68); g.stroke();
  g.fillStyle = col; g.beginPath(); g.arc(cx, cy, Math.max(3, lw * .85), 0, Math.PI * 2); g.fill();
  g.restore();
}

// phone outline
export function phone(g, x, y, w, h, { r = null, fill = C.paper, stroke = C.ink, lw = 4.5, a = 1, rot = null } = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= clamp(a);
  if (rot != null) { g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.translate(-(x + w / 2), -(y + h / 2)); }
  rrect(g, x, y, w, h, r ?? w * .13, { fill, stroke, lw });
  g.strokeStyle = stroke; g.lineWidth = lw * .8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x + w * .34, y + h * .045); g.lineTo(x + w * .66, y + h * .045); g.stroke();
  g.restore();
}

// pulse orb with one expanding soft ring
export function pulseDot(g, x, y, r, T, { col = C.accent, a = 1 } = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= clamp(a);
  for (let k = 0; k < 2; k++) {
    const ph = ((T * .9 + k * .5) % 1);
    g.strokeStyle = col; g.globalAlpha = clamp(a) * (1 - ph) * .5; g.lineWidth = 4;
    g.beginPath(); g.arc(x, y, r * (1 + ph * 1.5), 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = clamp(a); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.restore();
}

// four beat dots, top-right (problem scene)
export function beatDots(g, idx, T, t0 = 0) {
  const a = eo(seg(T, t0, t0 + .3)); if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  for (let i = 0; i < 4; i++) {
    const x = 1700 + i * 30, y = 72;
    g.beginPath(); g.arc(x, y, i === idx ? 8 : 5.5, 0, Math.PI * 2);
    g.fillStyle = i === idx ? C.accent : i < idx ? C.mute : C.tint; g.fill();
  }
  g.restore();
}

// horizontal arrow from x0 to x1 at y, optional draw (0..1)
export function arrowH(g, x0, x1, y, { col = C.ink, lw = 4, draw = 1, head = 14 } = {}) {
  if (draw <= 0 || Math.abs(x1 - x0) < 2) return;
  const xe = lerp(x0, x1, draw), dir = Math.sign(x1 - x0) || 1;
  line(g, x0, y, xe, y, col, lw, 1);
  arrowHead(g, xe, y, dir > 0 ? 0 : Math.PI, head, col, lw);
}

// check inside an accent circle; y is centre; returns nothing
export function checkBadge(g, cx, cy, r, draw = 1, { col = C.accent, fill = C.paper, lw = 4 } = {}) {
  if (draw <= 0) return;
  g.save(); g.globalAlpha *= eo(clamp(draw * 1.6));
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  g.strokeStyle = col; g.lineWidth = lw; g.stroke(); g.restore();
  checkMark(g, cx, cy, r * .95, col, lw, clamp(draw * 1.3 - .15));
}

// speech-bubble card with a little tail; (x,y,w,h) top-left box; y points down
export function bubble(g, x, y, w, h, s, T, t0, o = {}) {
  const a = eo(seg(T, t0, t0 + .26)); if (a <= 0) return;
  const dy = 16 * (1 - eo(seg(T, t0, t0 + .38)));
  g.save(); g.globalAlpha *= a;
  const yy = y + dy;
  rrect(g, x, yy, w, h, o.r ?? Math.min(24, h * .34), { fill: o.fill ?? C.tint, stroke: o.stroke ?? C.ink, lw: o.lw ?? 3.5 });
  if (o.tail !== false) {
    const tx = x + (o.tailX ?? 42);
    g.fillStyle = o.fill ?? C.tint; g.strokeStyle = o.stroke ?? C.ink; g.lineWidth = o.lw ?? 3.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(tx - 10, yy + h - 1.5); g.lineTo(tx + 6, yy + h + 15); g.lineTo(tx + 16, yy + h - 1.5); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = o.fill ?? C.tint; g.fillRect(tx - 7, yy + h - 5, 20, 6);
  }
  if (s) text(g, s, x + w / 2, yy + h / 2 + (o.size ?? 26) * .34, { size: o.size ?? 26, w: o.w ?? 500, col: o.col ?? C.ink, align: 'center', track: o.track ?? 0 });
  g.restore();
}

// a tiny phone-in-hand: draw a small tilted phone near (x,y)
export function miniPhone(g, x, y, { w = 46, h = 78, rot = -.18, fill = C.paper, stroke = C.ink, lw = 3.2, a = 1 } = {}) {
  phone(g, x - w / 2, y - h / 2, w, h, { fill, stroke, lw, a, rot, r: w * .26 });
  g.save(); g.globalAlpha *= clamp(a); g.translate(x, y); g.rotate(rot); g.fillStyle = stroke; g.beginPath(); g.arc(0, h * .36, 2.4, 0, Math.PI * 2); g.fill(); g.restore();
}

// dashed curve with a travelling pulse; pts are [x,y] of a quadratic (A,Q,E)
export function dashCurve(g, A, Q, E, { col = C.tint, lw = 4, dash = [4, 14], draw = 1, a = 1 } = {}) {
  if (draw <= 0 || a <= 0) return;
  const pts = quadPts(A, Q, E, 24); const n = Math.max(1, Math.round(pts.length * clamp(draw))) - 1;
  g.save(); g.globalAlpha *= clamp(a); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.setLineDash(dash);
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= Math.min(n, pts.length - 1); i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); g.restore();
}
export function quadAt(A, Q, E, u) { const s = 1 - u; return [s * s * A[0] + 2 * s * u * Q[0] + u * u * E[0], s * s * A[1] + 2 * s * u * Q[1] + u * u * E[1]]; }

// uppercase, letterspaced heading
export function caps(g, s, x, y, o = {}) { text(g, s, x, y, { size: o.size ?? 22, w: 600, col: o.col ?? C.mute, track: o.track ?? 2.6, align: o.align ?? 'left', a: o.a ?? 1 }); }

// rubber stamp: rounded outline + caps label, pops in with overshoot at t0, centred at (cx,cy)
export function stampBox(g, label, cx, cy, T, t0, o = {}) {
  if (T <= t0) return;
  const size = o.size ?? 36, w = o.w ?? 600, track = o.track ?? 2, padX = o.padX ?? 26;
  const tw = measure(g, label, size, w, track), wd = o.wd ?? tw + padX * 2, h = o.h ?? Math.round(size * 1.7 + 12);
  const sc = (.62 + .38 * popS(T - t0, 19, .52)) * (o.scale ?? 1), a = eo(seg(T, t0, t0 + .16)) * (o.a ?? 1);
  if (a <= 0) return;
  g.save(); g.globalAlpha *= clamp(a); g.translate(cx, cy); g.rotate(o.rot ?? -.085); g.scale(sc, sc);
  if (o.fill) { g.fillStyle = o.fill; g.beginPath(); g.roundRect(-wd / 2, -h / 2, wd, h, o.r ?? 14); g.fill(); }
  g.strokeStyle = o.col ?? C.accent; g.lineWidth = o.lw ?? 5; g.lineJoin = 'round';
  g.beginPath(); g.roundRect(-wd / 2, -h / 2, wd, h, o.r ?? 14); g.stroke();
  text(g, label, 0, size * .35, { size, w, col: o.col ?? C.accent, align: 'center', track });
  g.restore();
}

// piecewise-linear keyframes: pts = [[t,v],...]
export function key(t, pts) {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) { const [t0, v0] = pts[i - 1], [t1, v1] = pts[i]; return lerp(v0, v1, seg(t, t0, t1)); }
  }
  return pts[pts.length - 1][1];
}
