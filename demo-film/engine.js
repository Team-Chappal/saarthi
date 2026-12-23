// SAARTHI — character rig and drawing primitives, adapted from the Lemo-Opuscar
// Stick-figure Explainer style (even-hose skeleton, joined-hands links, pulse runs,
// warm paper). Story, scenes and every shot are original to this film.

export const W = 1920, H = 1080;
export const C = {
  paper: '#F3EFE6', ink: '#1C1A16', mute: '#8B8377', tint: '#DDD5C7',
  accent: '#E2673B', panel: '#ECE6DA', panel2: '#E4DDD0',
};
export const LW = 8, GUIDE = 3;
export const FONT = "'Jost', 'Segoe UI', 'Noto Sans', sans-serif";

// ---------------- math ----------------
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const eo = x => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
export const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const bell = (t, a, b) => { const u = seg(t, a, b); return Math.sin(Math.PI * u) ** 2; };
export function popS(tau, w = 17, z = .45) {
  if (tau <= 0) return 0;
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * tau) * (Math.cos(wd * tau) + z * w / wd * Math.sin(wd * tau));
}
export function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function hex(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
export function mix(a, b, t) { const A = hex(a), B = hex(b); t = clamp(t); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',') + ')'; }

// ---------------- paper ----------------
let paperC = null;
export function paper(g) {
  if (!paperC) {
    paperC = document.createElement('canvas'); paperC.width = W; paperC.height = H;
    const x = paperC.getContext('2d'); x.fillStyle = C.paper; x.fillRect(0, 0, W, H);
    const id = x.getImageData(0, 0, W, H), d = id.data, r = mulberry(11);
    for (let i = 0; i < d.length; i += 4) { const n = (r() + r() - 1) * 2.8; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    x.putImageData(id, 0, 0);
  }
  g.drawImage(paperC, 0, 0);
}

// ---------------- text + TEXTS capture ----------------
let TXT = null;
export function setTXT(v) { TXT = v; }
export function text(g, s, x, y, { size = 28, w = 500, col = C.ink, align = 'left', track = 0, a = 1, pass = false } = {}) {
  if (a <= 0 || !s) return 0;
  g.save(); g.globalAlpha = clamp(a); g.font = `${w} ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic';
  g.letterSpacing = track + 'px'; g.fillText(s, x, y);
  const m = g.measureText(s);
  if (TXT) {
    const x0 = align === 'left' ? x : align === 'right' ? x - m.width : x - m.width / 2;
    const tr = g.getTransform();
    const pts = [[x0, y - size * .82], [x0 + m.width, y + size * .24]];
    const X0 = tr.a * pts[0][0] + tr.c * pts[0][1] + tr.e, Y0 = tr.b * pts[0][0] + tr.d * pts[0][1] + tr.f;
    const X1 = tr.a * pts[1][0] + tr.c * pts[1][1] + tr.e, Y1 = tr.b * pts[1][0] + tr.d * pts[1][1] + tr.f;
    TXT.push({ id: s, text: s, x0: Math.min(X0, X1), y0: Math.min(Y0, Y1), x1: Math.max(X0, X1), y1: Math.max(Y0, Y1), pass });
  }
  g.restore();
  return m.width;
}
export function measure(g, s, size, w = 500, track = 0) {
  g.save(); g.font = `${w} ${size}px ${FONT}`; g.letterSpacing = track + 'px'; const mw = g.measureText(s).width; g.restore(); return mw;
}
export function wrap(g, s, size, w, maxW, track = 0) {
  const words = s.split(' '); const lines = []; let cur = '';
  for (const wd of words) {
    const test = cur ? cur + ' ' + wd : wd;
    if (measure(g, test, size, w, track) > maxW && cur) { lines.push(cur); cur = wd; } else cur = test;
  }
  if (cur) lines.push(cur); return lines;
}

// ---------------- skeleton (even-hose) ----------------
export const GEO = { thigh: .215, shin: .215, hipH: .42, spine: .285, sh: .065, upper: .18, fore: .155, headR: .112, stance: .09 };
export const FIG = { w: 8, head: 7.5, k: .8 };
export function rest() { return { hx: 0, hy: 0, lean: 0, bend: 0, head: 0, la: -.56, lb: .24, ra: .56, rb: -.24, lfx: 0, lfy: 0, rfx: 0, rfy: 0, hdx: 0, hdy: 0 }; }
export const KEYS = Object.keys(rest());
export const dirv = a => [Math.sin(a), Math.cos(a)];
export function pose(o = {}) { return { ...rest(), ...o }; }
export function blendPose(a, b, u) { u = clamp(u); const o = {}; for (const k of KEYS) o[k] = lerp(a[k], b[k], u); return o; }
export function blendMany(base, states, T) {
  // states: [{t0,t1,pose}] cross-faded in order
  let cur = { ...base };
  for (const s of states) { const u = ss(seg(T, s.t0, s.t1 ?? s.t0 + .4)); if (u <= 0) continue; cur = blendPose(cur, s.pose, u); }
  return cur;
}
export function idle(seed, t, amp = 1) {
  const p = rest(), ph = seed * 1.93 + .4;
  p.hx += .0045 * amp * Math.sin(t * 1.25 + ph); p.lean += .011 * amp * Math.sin(t * 1.05 + ph * 1.3);
  p.hy += .004 * amp * (.5 + .5 * Math.sin(t * 2.1 + ph)); p.la -= .03 * amp * Math.sin(t * 1.5 + ph); p.ra += .03 * amp * Math.sin(t * 1.5 + ph + .7);
  p.head += .045 * amp * Math.sin(t * .7 + ph * 2.1);
  return p;
}
export function addIdle(p, seed, t, amp = 1) { const q = idle(seed, t, amp); for (const k of KEYS) p[k] += q[k]; return p; }

function ik(H, F, L1, L2, side) {
  let dx = F[0] - H[0], dy = F[1] - H[1], d = Math.hypot(dx, dy); const m = (L1 + L2) * .9995;
  if (d > m) { F = [H[0] + dx / d * m, H[1] + dy / d * m]; dx = F[0] - H[0]; dy = F[1] - H[1]; d = m; }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const px = H[0] + a * dx / d, py = H[1] + a * dy / d; let nx = -dy / d, ny = dx / d;
  if (nx * side < 0) { nx = -nx; ny = -ny; }
  return [[px + nx * h, py + ny * h], F];
}
export function joints(f, p) {
  const S = f.S, bx = f.x, gy = f.gy;
  const Hp = [bx + p.hx * S, gy - (GEO.hipH - p.hy) * S];
  const sd = dirv(Math.PI - p.lean);
  const N = [Hp[0] + sd[0] * GEO.spine * S, Hp[1] + sd[1] * GEO.spine * S];
  const mid = [(Hp[0] + N[0]) / 2, (Hp[1] + N[1]) / 2], perp = [-sd[1], sd[0]];
  const Cc = [mid[0] + perp[0] * p.bend * S, mid[1] + perp[1] * p.bend * S];
  const u = 1 - GEO.sh / GEO.spine;
  const Sh = [(1 - u) * (1 - u) * Hp[0] + 2 * (1 - u) * u * Cc[0] + u * u * N[0], (1 - u) * (1 - u) * Hp[1] + 2 * (1 - u) * u * Cc[1] + u * u * N[1]];
  const lag = clamp(p.hdx / GEO.headR * .9, -.35, .35);
  const hd = dirv(Math.PI - (p.lean + p.head + lag)), hr = GEO.headR * S;
  const Hd = [N[0] + hd[0] * hr, N[1] + hd[1] * hr];
  const arm = (a, b) => { const e = dirv(a), E = [Sh[0] + e[0] * GEO.upper * S, Sh[1] + e[1] * GEO.upper * S]; const w = dirv(a + b); return [E, [E[0] + w[0] * GEO.fore * S, E[1] + w[1] * GEO.fore * S]]; };
  const st = GEO.stance;
  const footL = [bx + (-st + p.lfx) * S, gy - p.lfy * S], footR = [bx + (st + p.rfx) * S, gy - p.rfy * S];
  return {
    Hp, N, Cc, Sh, Hd, hd, hr, S, aL: arm(p.la, p.lb), aR: arm(p.ra, p.rb),
    lL: ik(Hp, footL, GEO.thigh * S, GEO.shin * S, -1), lR: ik(Hp, footR, GEO.thigh * S, GEO.shin * S, 1),
  };
}
export function ctrl(A, B, E, k) { const m = [(A[0] + E[0]) / 2, (A[1] + E[1]) / 2]; return [B[0] + (B[0] - m[0]) * k, B[1] + (B[1] - m[1]) * k]; }
const qpt = (A, Q, E, t) => { const s = 1 - t; return [s * s * A[0] + 2 * s * t * Q[0] + t * t * E[0], s * s * A[1] + 2 * s * t * Q[1] + t * t * E[1]]; };
export function quadPts(A, Q, E, n = 16) { const o = []; for (let i = 0; i <= n; i++) o.push(qpt(A, Q, E, i / n)); return o; }
export function polyLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
export function strokePoly(g, P, upto, col, lw, cap = 'round') {
  g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = cap; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(P[0][0], P[0][1]); let L = 0; const lim = Math.max(0, upto);
  for (let i = 1; i < P.length; i++) {
    const s = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (L + s >= lim) { const u = s > 0 ? (lim - L) / s : 0; g.lineTo(lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)); break; }
    g.lineTo(P[i][0], P[i][1]); L += s;
  }
  g.stroke(); g.restore();
}
// draw only the part of polyline P between arc-length a and b (travelling pulse)
export function strokeWindow(g, P, a, b, col, lw, a01 = 1) {
  const L = polyLen(P); a = Math.max(0, a); b = Math.min(L, b);
  if (b <= a || a01 <= 0) return;
  g.save(); g.globalAlpha = clamp(a01); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); let Ls = 0, started = false;
  for (let i = 1; i < P.length; i++) {
    const p0 = P[i - 1], p1 = P[i], s = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const s0 = Ls, s1 = Ls + s; Ls = s1;
    if (s1 < a || s0 > b) continue;
    const u0 = clamp((a - s0) / (s || 1)), u1 = clamp((b - s0) / (s || 1));
    const A = [lerp(p0[0], p1[0], u0), lerp(p0[1], p1[1], u0)], B = [lerp(p0[0], p1[0], u1), lerp(p0[1], p1[1], u1)];
    if (!started) { g.moveTo(A[0], A[1]); started = true; } else g.lineTo(A[0], A[1]);
    g.lineTo(B[0], B[1]);
  }
  g.stroke(); g.restore();
}

// ---------------- figure drawing ----------------
export function figure(g, f, p, hideL = false, hideR = false) {
  const S = f.S, j = joints(f, p), col = f.col || C.ink, fill = f.fill || C.paper;
  const sc = clamp(Math.sqrt(S / 380), .6, 1.05) * (f.lwk ?? 1);
  const lw = Math.max(3 * (f.lwk ?? 1), FIG.w * sc);
  const lwH = Math.max(3 * (f.lwk ?? 1), FIG.head * sc);
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  // legs + spine
  g.lineWidth = lw; g.beginPath();
  for (const [K, F] of [j.lL, j.lR]) { const Q = ctrl(j.Hp, K, F, FIG.k); g.moveTo(j.Hp[0], j.Hp[1]); g.quadraticCurveTo(Q[0], Q[1], F[0], F[1]); }
  g.moveTo(j.Hp[0], j.Hp[1]); g.quadraticCurveTo(j.Cc[0], j.Cc[1], j.N[0], j.N[1]);
  // arms (only free ones)
  [[j.aL, hideL], [j.aR, hideR]].forEach(([[El, Hn], hide]) => { if (hide) return; const Q = ctrl(j.Sh, El, Hn, FIG.k); g.moveTo(j.Sh[0], j.Sh[1]); g.quadraticCurveTo(Q[0], Q[1], Hn[0], Hn[1]); });
  g.stroke();
  // head
  g.beginPath(); g.arc(j.Hd[0], j.Hd[1], j.hr, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  g.lineWidth = lwH; g.strokeStyle = col; g.beginPath(); g.arc(j.Hd[0], j.Hd[1], j.hr, 0, Math.PI * 2); g.stroke();
  g.restore();
  return j;
}

// Ramesh-ji: apron + orange topknot mark; SAARTHI: solid orange figure; customer/stage: plain ink.
export function drawPerson(g, e, j, p, opts = {}) {
  const hideL = opts.noL ?? false, hideR = opts.noR ?? false;
  const S = j.S, sc = j.sc ?? 1;
  const baseCol = e.col ?? C.ink, baseFill = e.fill ?? C.paper;
  if (e.role === 'ramesh') {
    // pale shop apron behind the body hose
    const sd = dirv(Math.PI - p.lean), perp = [-sd[1], sd[0]];
    const topC = [j.Sh[0] - sd[0] * .035 * S, j.Sh[1] - sd[1] * .035 * S];
    const botC = [j.Hp[0] + sd[0] * .025 * S, j.Hp[1] + sd[1] * .025 * S];
    const wTop = .075 * S, wBot = .105 * S;
    const pt = (c, pp, w, sgn) => [c[0] + pp[0] * w * sgn, c[1] + pp[1] * w * sgn];
    g.save(); g.globalAlpha = clamp(sc * 1.6);
    g.beginPath();
    g.moveTo(...pt(topC, perp, wTop, 1)); g.lineTo(...pt(botC, perp, wBot, 1));
    g.quadraticCurveTo(botC[0], botC[1] + .03 * S, ...pt(botC, perp, wBot, -1));
    g.lineTo(...pt(topC, perp, wTop, -1)); g.closePath();
    g.fillStyle = e.apron || C.panel; g.fill();
    g.strokeStyle = C.ink; g.lineWidth = Math.max(2.5, 3.2 * clamp(sc * 1.4)); g.lineJoin = 'round'; g.stroke();
    g.restore();
  }
  const jj = figure(g, { ...e, S: S, col: baseCol, fill: baseFill }, p, hideL, hideR);
  if (e.role === 'ramesh') {
    // orange topknot: Ramesh-ji's one distinguishing mark
    const r = .036 * S, kc = [jj.Hd[0] + jj.hd[0] * (jj.hr + r * .82), jj.Hd[1] + jj.hd[1] * (jj.hr + r * .82)];
    g.save(); g.globalAlpha = clamp(sc * 1.6); g.fillStyle = e.knot || C.accent;
    g.beginPath(); g.arc(kc[0], kc[1], r, 0, Math.PI * 2); g.fill();
    // tiny band
    g.strokeStyle = C.ink; g.lineWidth = Math.max(2, 2.6 * clamp(sc * 1.3)); g.lineCap = 'round';
    g.beginPath(); const b0 = [jj.Hd[0] + jj.hd[0] * (jj.hr + r * 1.55), jj.Hd[1] + jj.hd[1] * (jj.hr + r * 1.55)];
    const bx = [-jj.hd[1], jj.hd[0]]; g.moveTo(b0[0] - bx[0] * r * .55, b0[1] - bx[1] * r * .55); g.lineTo(b0[0] + bx[0] * r * .55, b0[1] + bx[1] * r * .55); g.stroke();
    g.restore();
  }
  return jj;
}

// ---------------- people state and joined hands ----------------
export function personJ(e, T) {
  const sc = popS(T - (e.appear ?? -99), e.popW ?? 17, e.popZ ?? .45);
  if (sc <= .01) return null;
  const S = e.S * sc;
  const p = e.pose(T);
  const j = joints({ x: e.x, gy: e.gy, S }, p);
  return { ...j, S, sc, p };
}
export function elbowD(Sh, Hn, L1, L2, down) {
  let dx = Hn[0] - Sh[0], dy = Hn[1] - Sh[1], d = Math.hypot(dx, dy) || 1e-6;
  if (d >= L1 + L2) return [Sh[0] + dx * L1 / (L1 + L2), Sh[1] + dy * L1 / (L1 + L2)];
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let nx = -dy / d, ny = dx / d; if (nx * down[0] + ny * down[1] < 0) { nx = -nx; ny = -ny; }
  return [Sh[0] + a * dx / d + nx * h, Sh[1] + a * dy / d + ny * h];
}
const L2D = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// L = {a, b, c: clasp time, rel?: release, sag?(T) (×S, default .17; negative lifted), over:[{t0,t1,rev?}] accent runs}
export function linkGeo(L, T, A, B) {
  const c = L.c;
  let r = seg(T, c - .3, c); r = r < .3 ? -.10 * Math.sin(Math.PI * r / .3) : ss((r - .3) / .7);
  if (L.rel != null) r = Math.min(r, 1 - ss(seg(T, L.rel, L.rel + .32)));
  const joined = T >= c && (L.rel == null || T < L.rel);
  const down = [0, 1], S = (A.S + B.S) / 2;
  const tc = T - c, bounce = tc > 0 && joined ? .045 * Math.exp(-tc * 6) * Math.sin(tc * 21) : 0;
  const mid = [(A.Sh[0] + B.Sh[0]) / 2, (A.Sh[1] + B.Sh[1]) / 2];
  const sag = (typeof L.sag === 'function' ? L.sag(T) : (L.sag ?? .17)) + bounce;
  const Pc = [mid[0], mid[1] + sag * S];
  const hi = L2D(A.aR[1], Pc, r), hj = L2D(B.aL[1], Pc, r);
  const Ei = elbowD(A.Sh, hi, GEO.upper * A.S, GEO.fore * A.S, down), Ej = elbowD(B.Sh, hj, GEO.upper * B.S, GEO.fore * B.S, down);
  let Qi = ctrl(A.Sh, Ei, hi, FIG.k), Qj = ctrl(B.Sh, Ej, hj, FIG.k);
  const jw = joined ? ss(seg(T, c, c + .14)) : 0;
  if (jw > 0) {
    const dx = Qj[0] - Qi[0], dy = Qj[1] - Qi[1], l = Math.hypot(dx, dy) || 1, d = [dx / l, dy / l];
    const li = Math.hypot(Pc[0] - Qi[0], Pc[1] - Qi[1]), lj = Math.hypot(Qj[0] - Pc[0], Qj[1] - Pc[1]);
    Qi = L2D(Qi, [Pc[0] - d[0] * li, Pc[1] - d[1] * li], jw); Qj = L2D(Qj, [Pc[0] + d[0] * lj, Pc[1] + d[1] * lj], jw);
  }
  return { Si: A.Sh, Qi, hi, Pc, Sj: B.Sh, Qj, hj, joined };
}
export const engaged = (L, T) => T >= L.c - .3 && (L.rel == null || T < L.rel + .32);
export function lwOf(e, J) { return Math.max(2.4, FIG.w * (e.lws ?? clamp(Math.sqrt(J.S / 380), .6, 1.05)) * clamp(J.sc * 1.6)); }
export function linkPath(G) { return quadPts(G.Si, G.Qi, G.hi).concat(quadPts(G.hj, G.Qj, G.Sj).slice(1)); }

export function drawGroup(g, P, Ls, T, o = {}) {
  const J = P.map(e => personJ(e, T)), alpha = o.alpha ?? 1;
  if (alpha <= 0) return { J, G: [] };
  g.save(); g.globalAlpha = alpha;
  const G = [];
  for (const L of Ls) {
    const A = J[L.a], B = J[L.b];
    if (!A || !B || !engaged(L, T)) continue;
    const geo = linkGeo(L, T, A, B); G.push([L, geo]);
    if (!geo.joined && T < L.c) {
      // reaching arms: draw partial reach, each arm in owner colour
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = P[L.a].col ?? C.ink; g.lineWidth = lwOf(P[L.a], A);
    g.beginPath(); g.moveTo(geo.Si[0], geo.Si[1]); g.quadraticCurveTo(geo.Qi[0], geo.Qi[1], geo.hi[0], geo.hi[1]); g.stroke();
    g.strokeStyle = P[L.b].col ?? C.ink; g.lineWidth = lwOf(P[L.b], B);
    g.beginPath(); g.moveTo(geo.hj[0], geo.hj[1]); g.quadraticCurveTo(geo.Qj[0], geo.Qj[1], geo.Sj[0], geo.Sj[1]); g.stroke();
  }
  for (const [L, geo] of G) {
    if (!geo.joined || !L.over) continue;
    const pts = linkPath(geo), len = polyLen(pts);
    for (const ov of L.over) {
      const f = seg(T, ov.t0, ov.t1); if (f <= 0) continue;
      const vis = 1 - seg(T, ov.f0 ?? 1e9, ov.f1 ?? 1e9 + 1); if (vis <= 0) continue;
      const ppts = ov.rev ? pts.slice().reverse() : pts;
      const lw = lwOf(P[L.a], J[L.a]) + (ov.w ?? 1.2);
      if (ov.pulse) {
        const head = eio(f) * len, win = ov.win ?? .28 * len;
        strokeWindow(g, ppts, head - win, head, C.accent, lw + 3, vis);
      } else {
        g.save(); g.globalAlpha = vis; strokePoly(g, ppts, f * len, C.accent, lw); g.restore();
      }
    }
  }
  P.forEach((e, i) => {
    const j = J[i]; if (!j) return;
    let noL = false, noR = false;
    for (const L of Ls) { if (!engaged(L, T) || !J[L.a] || !J[L.b]) continue; if (L.a === i) noR = true; if (L.b === i) noL = true; }
    drawPerson(g, e, j, j.p, { noL, noR });
  });
  g.restore();
  return { J, G };
}

// point along a joined link at fraction u, returns [x,y,angle]
export function alongLink(geo, u) {
  const pts = linkPath(geo), len = polyLen(pts); let L = 0, target = u * len;
  for (let i = 1; i < pts.length; i++) {
    const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (L + s >= target) { const k = (target - L) / s; return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k), Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])]; }
    L += s;
  }
  return [pts[pts.length - 1][0], pts[pts.length - 1][1], 0];
}

// system line with optional nodes and a running accent pulse
export function groundLine(g, x0, x1, y, draw = 1, { col = C.tint, lw = LW, dash = null } = {}) {
  if (draw <= 0) return;
  g.save(); g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = lw;
  if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(x0, y); g.lineTo(lerp(x0, x1, eio(draw)), y); g.stroke(); g.restore();
}
export function linePulse(g, xA, xB, y, T, t0, t1, { lw = LW + 2, tail = .35 } = {}) {
  // an accent pulse running along the system line from xA to xB between t0..t1
  const f = seg(T, t0, t1); if (f <= 0) return;
  const x = lerp(xA, xB, eio(f));
  const t = seg(T, t0 + (t1 - t0) * (1 - tail), t1);
  const x0 = lerp(xA, xB, eio(Math.max(0, f - tail * (1 - t) + .0)));
  const a = 1 - seg(T, t1 + .35, t1 + .7); if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.strokeStyle = C.accent; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath(); g.moveTo(Math.min(x, x0), y); g.lineTo(Math.max(x, x0), y); g.stroke();
  g.fillStyle = C.accent; g.beginPath(); g.arc(x, y, lw * 1.15, 0, Math.PI * 2); g.fill(); g.restore();
}

// ---------------- shared prop primitives ----------------
export function rrect(g, x, y, w, h, r, { fill = null, stroke = null, lw = 3, dash = null } = {}) {
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; if (dash) g.setLineDash(dash); g.lineJoin = 'round'; g.stroke(); }
  g.restore();
}
export function line(g, x0, y0, x1, y1, col = C.ink, lw = 3, draw = 1, dash = null) {
  if (draw <= 0) return;
  g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(lerp(x0, x1, draw), lerp(y0, y1, draw)); g.stroke(); g.restore();
}
export function dot(g, x, y, r, fill = C.accent) { g.save(); g.fillStyle = fill; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, Math.PI * 2); g.fill(); g.restore(); }
export function checkMark(g, x, y, s, col = C.accent, lw = 5, draw = 1) {
  if (draw <= 0) return;
  g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  const p1 = [x - s * .45, y + s * .02], p2 = [x - s * .08, y + s * .36], p3 = [x + s * .52, y - s * .38];
  g.beginPath(); g.moveTo(p1[0], p1[1]);
  if (draw < .45) { const u = draw / .45; g.lineTo(lerp(p1[0], p2[0], u), lerp(p1[1], p2[1], u)); }
  else { g.lineTo(p2[0], p2[1]); const u = (draw - .45) / .55; g.lineTo(lerp(p2[0], p3[0], u), lerp(p2[1], p3[1], u)); }
  g.stroke(); g.restore();
}
export function arrowHead(g, x, y, ang, len, col, lw) {
  g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x + Math.cos(ang + 2.55) * len, y + Math.sin(ang + 2.55) * len); g.lineTo(x, y);
  g.lineTo(x + Math.cos(ang - 2.55) * len, y + Math.sin(ang - 2.55) * len); g.stroke(); g.restore();
}
// accent square / pulse orb = the SAARTHI mark
export function accentMark(g, x, y, s, { fill = C.accent, inner = C.paper, t = 0 } = {}) {
  rrect(g, x, y, s, s, s * .24, { fill });
  g.save(); g.strokeStyle = inner; g.lineWidth = s * .09; g.lineCap = 'round';
  g.beginPath(); g.arc(x + s * .5, y + s * .5, s * .22, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(x + s * .5, y + s * .16); g.lineTo(x + s * .5, y + s * .5); g.lineTo(x + s * .7, y + s * .62); g.stroke();
  g.restore();
}
