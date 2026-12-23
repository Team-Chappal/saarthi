// SAARTHI — scenes 1–7 (evening, problem, turn, loop, order, quote, invoice)
// Every shot is composed on the 1920×1080 paper stage; captions are drawn by main.js.
import {
  C, clamp, lerp, seg, ss, eo, eio, bell, popS, mix, text, measure, rrect, line, dot, checkMark,
  pose, rest, idle, addIdle, blendMany, joints, drawPerson, drawGroup, groundLine, linePulse,
  quadPts, arrowHead
} from './engine.js';
import {
  tag, rbox, pill, pillW, ent, clock, phone, pulseDot, beatDots, arrowH, checkBadge, bubble,
  miniPhone, dashCurve, quadAt, caps, stampBox, key
} from './ui.js';

const GY = 892;
const GROUND = { col: C.ink, lw: 5 };

function solo(g, e, p, o = {}) {
  const S = e.S, j = joints({ x: e.x, gy: e.gy ?? GY, S }, p);
  drawPerson(g, { role: e.role, col: e.col, fill: e.fill, apron: e.apron, knot: e.knot, lwk: e.lwk, S, x: e.x, gy: e.gy ?? GY }, j, p, o);
  return j;
}
function busyStates(t0, n, period = .72, a0 = 0) {
  const UP_L = { la: -2.25, lb: .32, ra: .74, rb: -.25, lean: -.07, head: -.06 },
    UP_R = { la: -.74, lb: -.25, ra: 2.25, rb: -.32, lean: .07, head: .06 };
  const out = [];
  for (let i = 0; i < n; i++) out.push({ t0: t0 + i * period, t1: t0 + i * period + .32, pose: pose(((i + a0) % 2) ? UP_R : UP_L) });
  return out;
}

export function scenesA(env) {
  const out = [];
  const SC = env.scenes, L = env.L;

  // ================================================================
  // 01 · EVENING — Godavari Masale & Pickles, 7:10 PM
  // ================================================================
  {
    const id = 'evening', dur = SC[id].t1 - SC[id].t0;
    const l2 = L[id]['02_hook_2'];
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const bub = [
      { x: 640, y: 280, w: 214, h: 58, s: '2 kg masala?', t: 2.0 },
      { x: 872, y: 240, w: 214, h: 58, s: 'Rate today?', t: 2.6 },
      { x: 688, y: 368, w: 224, h: 58, s: 'COD available?', t: 3.2 },
      { x: 900, y: 344, w: 236, h: 58, s: 'Kothrud delivery?', t: 3.8 },
      { x: 650, y: 462, w: 200, h: 58, s: 'GST bill?', t: 4.4 },
      { x: 880, y: 452, w: 212, h: 58, s: 'Mango pickle?', t: 5.0 },
      { x: 700, y: 556, w: 200, h: 58, s: 'Stock hai?', t: 5.6 },
      { x: 920, y: 520, w: 224, h: 58, s: 'When dispatch?', t: 6.2 },
    ];
    ev(.14, 'whoosh', { d: .5 }); ev(.38, 'pop'); ev(.62, 'pop');
    [1.05, 1.3, 1.55, 1.8].forEach(t => ev(t, 'tick'));
    bub.forEach(b => ev(b.t, 'tick', { pan: (b.x - 760) / 1100 }));
    ev(l2.t0 + .05, 'tick', { pan: .4 }); ev(9.35, 'tick', { pan: .4 }); ev(10.25, 'tick', { pan: .5 });
    ev(10.3, 'whoosh', { d: .7, pan: .4 }); ev(10.35, 'page', { pan: .4 });

    const rPose = t => {
      const st = busyStates(1.55, 9, .72);
      st.push({ t0: 8.55, t1: 8.95, pose: pose({ la: -1.5, lb: .2, ra: 1.55, rb: -.2 }) });
      st.push({ t0: 10.15, t1: 10.5, pose: pose({ la: -1.7, lb: .3, ra: 2.15, rb: -.3, lean: .06, head: .08 }) });
      st.push({ t0: 11.62, t1: 11.98, pose: pose({ la: -.7, lb: .1, ra: 1.0, rb: -.35, lean: .08, head: .16, hdx: .02 }) });
      const p = blendMany(rest(), st, t); addIdle(p, 2.1, t, .75); return p;
    };
    const holdPhone = (seed, tilt) => t => addIdle(pose({ ra: 1.4, rb: -1.75, head: tilt }), seed, t, .8);
    const slipPose = t => {
      const w = ss(seg(t, 10.3, 10.75));
      const p = idle(6, t, .75);
      p.ra = 1.4 + p.ra * .12; p.rb = -1.75 + p.rb * .12; p.la = -.7 + p.la * .15;
      p.lfy = Math.max(0, Math.sin(t * 9.5)) * .045 * w; p.rfy = Math.max(0, Math.sin(t * 9.5 + Math.PI)) * .045 * w;
      p.lean += .075 * w; p.head += .05 * w; return p;
    };
    const base = [
      { role: 'ramesh', x: 390, gy: GY, S: 430, appear: .55, pose: rPose },
      { x: 1150, gy: GY, S: 290, appear: 1.05, pose: holdPhone(3, .04) },
      { x: 1330, gy: GY, S: 290, appear: 1.3, pose: holdPhone(4, -.03) },
      { x: 1500, gy: GY, S: 290, appear: 1.55, pose: holdPhone(5, .05) },
    ];
    const Ls = [];

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .8)), GROUND);
        tag(g, '01 · TUESDAY EVENING · PUNE', t, .12);

        // shop sign
        { const e = ent(t, .35, .5, 20); if (e.a > 0) { g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          rbox(g, 140, 118, 566, 104, { r: 22, lw: 4, fill: C.paper, stroke: C.ink });
          dot(g, 180, 170, 11, C.accent);
          text(g, 'Godavari Masale & Pickles', 208, 182, { size: 35, w: 600, track: -.2 });
          g.restore(); } }
        // 7:10 clock
        { const e = ent(t, .56, .45, 16); if (e.a > 0) { g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          clock(g, 1736, 168, 46, 7, 10, { lw: 4.5 });
          text(g, '7:10 PM', 1736, 252, { size: 31, w: 600, align: 'center' });
          caps(g, 'TUESDAY', 1736, 282, { size: 19, align: 'center', track: 3 });
          g.restore(); } }

        // slipping customer: walks off when the others are not looking
        const k = ss(seg(t, 10.3, 11.2));
        const slip = { x: 1690 + 340 * eio(seg(t, 10.3, 12.25)), gy: GY, S: 290, appear: 1.8, pose: slipPose,
          col: mix(C.ink, C.mute, k), fill: mix(C.paper, C.tint, k) };
        const P = [...base, slip];
        const { J } = drawGroup(g, P, Ls, t);
        // phones in hands
        if (J[0]) miniPhone(g, J[0].aR[1][0] + 8, J[0].aR[1][1] - 6, { w: 40, h: 68, rot: -.1 });
        [1, 2, 3, 4].forEach(i => { if (J[i]) miniPhone(g, J[i].aR[1][0] + 6, J[i].aR[1][1] - 8, { w: 36, h: 62, rot: -.14 }); });

        // chat bubbles pouring in
        bub.forEach((b, i) => bubble(g, b.x, b.y + 3 * Math.sin(t * 1.4 + i * 1.3), b.w, b.h, b.s, t, b.t, { size: 24, fill: C.tint, stroke: C.ink, lw: 3, r: 20, tailX: 34 }));

        // the waiting customer's bubble, clock, and the slip
        if (t >= l2.t0 + .03 && t < 10.25) {
          bubble(g, 1524, 400 + 3 * Math.sin(t * 1.5), 286, 68, '2 kg kanda-lasun?', t, l2.t0 + .03, { size: 27, fill: C.tint, stroke: C.ink, lw: 3.5, r: 24, tailX: 200 });
          const ca = eo(seg(t, 9.3, 9.65));
          clock(g, 1700, 344 + 3 * Math.sin(t * 1.5), 27, 7, 10 + Math.floor(t * 5) % 50, { col: C.mute, lw: 4, a: ca });
        }
        if (t >= 10.25) {
          const a = eo(seg(t, 10.25, 10.45)) * (1 - seg(t, 11.35, 11.9));
          const fall = 46 * Math.pow(seg(t, 10.35, 11.9), 2);
          if (a > 0) { g.save(); g.globalAlpha = a; g.translate(0, fall);
            bubble(g, 1524, 400, 286, 68, 'still waiting…', 99, 0, { size: 26, fill: C.paper, stroke: C.mute, col: C.mute, lw: 3.5, r: 24, tail: false });
            g.restore(); }
        }
      }
    });
  }

  // ================================================================
  // 02 · PROBLEM — four beats: reply delay, admin, COD returns, memory
  // ================================================================
  {
    const id = 'problem', dur = SC[id].t1 - SC[id].t0;
    const l3 = L[id]['03_prob_reply'], l4 = L[id]['04_prob_admin'], l5 = L[id]['05_prob_cod'], l6 = L[id]['06_prob_line'];
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const B1 = 4.78, B2 = 11.55, B3 = 17.35;
    const bs = i => [0, B1, B2, B3][i];

    // events
    ev(.08, 'whoosh', { d: .45 }); ev(.5, 'pop'); ev(.85, 'pop'); ev(.95, 'tick'); ev(1.0, 'tick'); ev(3.12, 'pop', { pan: -.4 }); ev(3.3, 'tick', { pan: -.4 });
    ev(B1 + .06, 'whoosh', { d: .4 }); ev(B1 + .12, 'pop'); ev(5.15, 'tick'); ev(7.0, 'pop'); ev(7.72, 'pop'); ev(8.32, 'pop'); ev(9.18, 'pop'); ev(9.86, 'pop');
    ev(B2 + .06, 'whoosh', { d: .4 }); ev(B2 + .1, 'pop'); ev(12.3, 'swell', { d: 1.2 }); ev(13.2, 'tick'); ev(B2 + 2.45, 'pop'); ev(14.55, 'tick'); ev(15.05, 'tick');
    ev(B3 + .06, 'whoosh', { d: .4 }); ev(17.55, 'pop'); ev(18.25, 'pop'); ev(17.85, 'tick'); ev(18.2, 'tick'); ev(18.55, 'tick'); ev(18.85, 'page'); ev(19.15, 'page'); ev(19.45, 'page');

    // beat A
    const drawA = (g, t) => {
      groundLine(g, 120, 1800, GY, eio(seg(t, .04, .6)), GROUND);
      // customer
      const k = ss(seg(t, 3.05, 3.65));
      const pC = addIdle(pose({ ra: 1.4, rb: -1.75, head: .04 + .12 * k, lean: .04 * k }), 3, t, .8);
      const jC = solo(g, { x: 430, S: 330, col: mix(C.ink, C.mute, k), fill: mix(C.paper, C.tint, k) }, pC);
      miniPhone(g, jC.aR[1][0] + 8, jC.aR[1][1] - 8, { w: 40, h: 68, rot: -.14 });
      if (t < 3.05) {
        bubble(g, 262, 368 + 3 * Math.sin(t * 1.5), 312, 76, 'Hello? Any update?', t, .48, { size: 28, fill: C.tint, stroke: C.ink, lw: 3.5, r: 26, tailX: 130 });
      } else {
        bubble(g, 236, 368, 330, 76, 'Bought elsewhere.', t, 3.08, { size: 29, fill: C.paper, stroke: C.mute, col: C.mute, lw: 3.5, r: 26, tailX: 150 });
      }
      // Ramesh, still busy
      const st = busyStates(.9, 6, .62); st.push({ t0: 4.2, t1: 4.6, pose: rest() });
      const pR = blendMany(rest(), st, t); addIdle(pR, 2, t, .75);
      const jR = solo(g, { role: 'ramesh', x: 1510, S: 330 }, pR);
      miniPhone(g, jR.aR[1][0] + 8, jR.aR[1][1] - 6, { w: 40, h: 68, rot: -.1 });
      bubble(g, 1168, 332 + 3 * Math.sin(t * 1.4), 172, 56, 'Order?', t, .72, { size: 24, fill: C.tint, stroke: C.ink, lw: 3, r: 20, tailX: 130 });
      bubble(g, 1312, 420 + 3 * Math.sin(t * 1.4 + 1), 168, 56, 'Quote?', t, 1.05, { size: 24, fill: C.tint, stroke: C.ink, lw: 3, r: 20, tailX: 130 });

      // delay graphic
      const eT = ent(t, .85, .45, 16);
      text(g, 'TYPICAL REPLY TIME', 960, 322 + eT.dy, { size: 24, w: 600, col: C.mute, align: 'center', track: 3, a: eT.a });
      const eN = ent(t, .98, .5, 22);
      text(g, '2–4 hours', 960, 448 + eN.dy, { size: 108, w: 600, col: C.accent, align: 'center', track: -1, a: eN.a });
      // track
      const td = eio(seg(t, 1.2, 1.85)); if (td > 0) {
        line(g, 690, 524, lerp(690, 1230, td), 524, C.tint, 14);
        const tx = 702 + 54 * eio(seg(t, 1.55, 4.6));
        clock(g, tx, 524, 22, 7, 10, { fill: C.accent, col: C.paper, lw: 3.5 });
        text(g, 'sent', 690, 576, { size: 23, w: 500, col: C.mute, align: 'center', a: eo(seg(t, 1.5, 1.8)) });
        text(g, 'reply', 1230, 576, { size: 23, w: 500, col: C.mute, align: 'center', a: eo(seg(t, 1.5, 1.8)) });
      }
    };

    // beat B — admin
    const chips = [
      { s: 'Orders', t: 7.0 }, { s: 'Quotes', t: 7.72 }, { s: 'Payment screenshots', t: 8.32 },
      { s: 'GST bills', t: 9.18 }, { s: 'Courier follow-ups', t: 9.86 },
    ];
    const sheet = (g, x, y, rot, a, t, seed) => {
      if (a <= 0) return;
      g.save(); g.globalAlpha *= a; g.translate(x, y + 9 * Math.sin(t * 1.5 + seed)); g.rotate(rot + .05 * Math.sin(t * 1.2 + seed));
      rrect(g, -38, -48, 76, 96, 10, { fill: C.paper, stroke: C.ink, lw: 3.5 });
      line(g, -20, -24, 20, -24, C.mute, 5); line(g, -20, -6, 14, -6, C.mute, 5); line(g, -20, 12, 20, 12, C.mute, 5); line(g, -20, 30, 6, 30, C.mute, 5);
      g.restore();
    };
    const drawB = (g, t) => {
      groundLine(g, 120, 1800, GY, eio(seg(t, B1 + .02, B1 + .45)), GROUND);
      // Ramesh swamped
      const st = busyStates(B1 + .35, 6, .74); st.push({ t0: 10.6, t1: 11.0, pose: rest() });
      const pR = blendMany(rest(), st, t); addIdle(pR, 2, t, .8);
      const jR = solo(g, { role: 'ramesh', x: 340, S: 380 }, pR);
      miniPhone(g, jR.aR[1][0] + 8, jR.aR[1][1] - 6, { w: 42, h: 72, rot: -.1 });
      sheet(g, 150, 372, -.22, eo(seg(t, 5.15, 5.45)), t, 1); sheet(g, 545, 322, .2, eo(seg(t, 5.4, 5.72)), t, 2);
      // task chips
      chips.forEach((c, i) => {
        const e = ent(t, c.t, .42, 0); if (e.a <= 0) return;
        const x = 640 - 28 * (1 - e.u), y = 248 + i * 84;
        g.save(); g.globalAlpha = e.a; g.translate(x, 0);
        rbox(g, 0, y, 530, 66, { r: 18, lw: 3, fill: C.paper, stroke: C.ink });
        dot(g, 28, y + 33, 7, C.accent);
        text(g, c.s, 52, y + 44, { size: 31, w: 500 });
        g.restore();
      });
      // 24h dial
      const cx = 1455, cy = 445, r = 170;
      const eD = ent(t, 5.08, .45, 18);
      if (eD.a > 0) {
        g.save(); g.globalAlpha = eD.a;
        for (let i = 0; i < 24; i++) {
          const an = i / 24 * Math.PI * 2 - Math.PI / 2, r0 = r + 22, r1 = r + (i % 6 === 0 ? 38 : 30);
          line(g, cx + Math.cos(an) * r0, cy + Math.sin(an) * r0, cx + Math.cos(an) * r1, cy + Math.sin(an) * r1, i % 6 === 0 ? C.mute : C.tint, 4);
        }
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.strokeStyle = C.tint; g.lineWidth = 24; g.stroke();
        const prog = eio(seg(t, 5.25, 7.0));
        if (prog > 0) {
          g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (5 / 24) * prog);
          g.strokeStyle = C.accent; g.lineWidth = 24; g.lineCap = 'round'; g.stroke();
        }
        g.restore();
        const eN = ent(t, 5.35, .4, 12);
        text(g, '5 hrs', cx, cy + 24 + eN.dy, { size: 92, w: 600, align: 'center', a: eN.a });
        text(g, 'every day', cx, cy + 74, { size: 30, w: 500, col: C.mute, align: 'center', a: eN.a });
        caps(g, 'OUT OF A 24-HOUR DAY', cx, cy + r + 88, { size: 21, align: 'center', track: 2.6, a: eN.a });
      }
    };

    // beat C — COD returns
    const drawC = (g, t) => {
      groundLine(g, 120, 1800, GY, eio(seg(t, B2 + .02, B2 + .45)), GROUND);
      const eH = ent(t, B2 + .1, .4, 12);
      caps(g, 'RETURN RATES · INDUSTRY, FY2026', 120, 150 + eH.dy, { size: 22, a: eH.a });
      const x0 = 560, X1 = 1800, scale = 1040 / 37.5;
      // COD row
      const eL1 = ent(t, B2 + .15, .45, 18);
      text(g, 'COD', 120, 352 + eL1.dy, { size: 82, w: 600, a: eL1.a });
      text(g, 'cash on delivery', 124, 396 + eL1.dy, { size: 27, w: 500, col: C.mute, a: eL1.a });
      const eRow1 = ent(t, B2 + .2, .4, 12);
      if (eRow1.a > 0) {
        g.save(); g.globalAlpha = eRow1.a;
        rbox(g, x0, 290, X1 - x0, 94, { r: 22, fill: C.panel, stroke: null });
        const p1 = eio(seg(t, B2 + .78, B2 + 1.98));
        if (p1 > 0) {
          const w1 = Math.max(46, (1040) * p1);
          rbox(g, x0, 290, w1, 94, { r: 22, fill: C.accent, stroke: null });
          text(g, '37.5%', x0 + w1 - 26, 362, { size: 74, w: 600, col: C.paper, align: 'right', a: eo(seg(p1, .62, .95)) });
        }
        g.restore();
      }
      const eS1 = ent(t, B2 + 1.85, .4, 10);
      text(g, 'of COD orders come back', X1, 428 + eS1.dy, { size: 28, w: 500, col: C.mute, align: 'right', a: eS1.a });
      // prepaid row
      const eL2 = ent(t, B2 + 2.45, .45, 18);
      text(g, 'PREPAID', 120, 596 + eL2.dy, { size: 64, w: 600, a: eL2.a });
      text(g, 'paid up front', 124, 640 + eL2.dy, { size: 27, w: 500, col: C.mute, a: eL2.a });
      const eRow2 = ent(t, B2 + 2.5, .4, 12);
      if (eRow2.a > 0) {
        g.save(); g.globalAlpha = eRow2.a;
        rbox(g, x0, 536, X1 - x0, 90, { r: 22, fill: C.panel, stroke: null });
        const p2 = eio(seg(t, B2 + 3.0, B2 + 3.62));
        const w2 = Math.max(40, 5.28 * scale * p2);
        if (p2 > 0) {
          rbox(g, x0, 536, w2, 90, { r: 22, fill: C.ink, stroke: null });
          const eN2 = ent(t, B2 + 3.3, .35, 8);
          text(g, '5.28%', x0 + 5.28 * scale + 26, 606 + eN2.dy, { size: 76, w: 600, col: C.ink, a: eN2.a });
        }
        g.restore();
      }
      const eS2 = ent(t, B2 + 3.55, .4, 10);
      text(g, 'of prepaid orders come back', X1, 668 + eS2.dy, { size: 28, w: 500, col: C.mute, align: 'right', a: eS2.a });
    };

    // beat D — memory & screenshots
    const panel = (g, x, y, w, h, t, t0, fn) => {
      const a = eo(seg(t, t0, t0 + .28)); if (a <= 0) return;
      const dy = 24 * (1 - eo(seg(t, t0, t0 + .45)));
      g.save(); g.globalAlpha *= a; g.translate(0, dy);
      rbox(g, x, y, w, h, { r: 28, lw: 4, fill: C.paper, stroke: C.ink }); fn(); g.restore();
    };
    const shotCard = (g, x, y, w, h, rot, t, t0, seed) => {
      const a = eo(seg(t, t0, t0 + .26)); if (a <= 0) return;
      const dy = 26 * (1 - eo(seg(t, t0, t0 + .45)));
      g.save(); g.globalAlpha *= a; g.translate(x + w / 2, y + h / 2 + dy); g.rotate(rot + .015 * Math.sin(t * 1.7 + seed)); g.translate(-w / 2, -h / 2);
      rbox(g, 0, 0, w, h, { r: 16, lw: 3.5, fill: C.paper, stroke: C.ink });
      rbox(g, 16, 18, w * .52, 34, { r: 12, fill: C.panel2, stroke: null });
      rbox(g, w * .34, 64, w * .54, 40, { r: 12, fill: C.panel2, stroke: null });
      for (let i = 0; i < 4; i++) line(g, 18, 130 + i * 25, 18 + w * (i % 2 ? .56 : .76), 130 + i * 25, C.mute, 6);
      g.restore();
    };
    const drawD = (g, t) => {
      groundLine(g, 120, 1700, GY, eio(seg(t, B3 + .02, B3 + .45)), GROUND);
      // Ramesh: scratches head, then shrugs
      const st = [
        { t0: 17.8, t1: 18.2, pose: pose({ la: -2.5, lb: -1.15, ra: 1.4, rb: -1.75, lean: -.05, head: .1 }) },
        { t0: 20.4, t1: 20.85, pose: pose({ la: -1.05, lb: -.45, ra: 1.7, rb: -.35, lean: 0, head: .04 }) },
      ];
      const pR = blendMany(rest(), st, t); addIdle(pR, 2, t, .75);
      const jR = solo(g, { role: 'ramesh', x: 320, S: 380 }, pR);
      miniPhone(g, jR.aR[1][0] + 8, jR.aR[1][1] - 6, { w: 42, h: 72, rot: -.1 });

      panel(g, 600, 160, 570, 580, t, 17.55, () => {
        caps(g, 'SELLS ON', 640, 212, { size: 22 });
        text(g, 'WhatsApp', 640, 270, { size: 50, w: 600 });
        line(g, 640, 296, 1130, 296, C.tint, 3);
        bubble(g, 636, 328, 420, 68, '2 kg kanda-lasun masala', t, 17.85, { size: 27, fill: C.tint, stroke: C.ink, lw: 3, r: 22, tail: false });
        bubble(g, 716, 420, 398, 68, 'Kothrud, COD', t, 18.2, { size: 27, fill: C.paper, stroke: C.accent, lw: 3.5, r: 22, tail: false });
        bubble(g, 636, 512, 330, 62, 'Bill with GST?', t, 18.55, { size: 26, fill: C.tint, stroke: C.ink, lw: 3, r: 22, tailX: 34 });
        const e = ent(t, 18.75, .4, 8);
        text(g, 'Orders arrive as chats.', 640, 690 + e.dy, { size: 27, w: 500, col: C.mute, a: e.a });
      });

      panel(g, 1210, 160, 610, 580, t, 18.25, () => {
        caps(g, 'RUNS ON', 1250, 212, { size: 22 });
        text(g, 'Memory + screenshots', 1250, 270, { size: 48, w: 600, track: -.3 });
        line(g, 1250, 296, 1780, 296, C.tint, 3);
        shotCard(g, 1262, 336, 200, 250, -.09, t, 18.85, 1);
        shotCard(g, 1492, 326, 200, 250, .07, t, 19.15, 2);
        shotCard(g, 1372, 462, 200, 222, -.03, t, 19.45, 3);
        const e = ent(t, 19.65, .4, 8);
        text(g, 'Nothing adds up.', 1272, 712 + e.dy, { size: 25, w: 500, col: C.mute, a: e.a });
      });
    };

    out.push({
      id, dur, draw(g, t) {
        tag(g, '02 · THE PROBLEM', t, .05);
        const beat = t < B1 ? 0 : t < B2 ? 1 : t < B3 ? 2 : 3;
        beatDots(g, beat, t, bs(beat) + .05);
        if (beat === 0) drawA(g, t);
        else if (beat === 1) drawB(g, t);
        else if (beat === 2) drawC(g, t);
        else drawD(g, t);
      }
    });
  }

  // ================================================================
  // 03 · TURN — the orange pulse arrives and becomes SAARTHI
  // ================================================================
  {
    const id = 'turn', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    ev(.12, 'whoosh', { d: .45 }); ev(.55, 'pop'); ev(1.15, 'pulse', { d: 1.7 }); ev(2.85, 'swell', { d: .2 }); ev(3.02, 'chime'); ev(3.3, 'tick'); ev(4.0, 'clasp'); ev(5.05, 'pop'); ev(5.35, 'pop'); ev(5.65, 'pop'); ev(5.65, 'clasp'); ev(5.95, 'clasp'); ev(6.25, 'clasp'); ev(6.3, 'pulse', { d: 1.3 }); ev(7.5, 'pulse', { d: 1.0 });

    const P = [
      { role: 'ramesh', x: 400, gy: GY, S: 430, appear: .1, pose: t => {
        const p = blendMany(rest(), [
          { t0: .8, t1: 1.2, pose: pose({ la: -2.5, lb: -1.15, ra: 1.4, rb: -1.75, lean: -.05, head: .1 }) },
          { t0: 3.0, t1: 3.4, pose: pose({ la: -.56, lb: .24, ra: .56, rb: -.24, lean: 0, head: -.02, hdx: .03 }) },
          { t0: 3.8, t1: 4.2, pose: pose({ la: -.3, lb: .2, ra: .3, rb: -.2, head: -.06 }) },
        ], t); addIdle(p, 1, t, .85); return p; } },
      { role: 'saarthi', x: 680, gy: GY, S: 420, appear: 3.02, popW: 15, popZ: .5, pose: t => {
        const p = blendMany(rest(), [
          { t0: 3.02, t1: 3.3, pose: pose({ la: -2.2, lb: -.35, ra: 2.2, rb: .35, head: -.03 }) },
          { t0: 3.75, t1: 4.15, pose: rest() },
        ], t); addIdle(p, 2, t, .9); return p; } },
      ...[ [960, 5.05, 3], [1240, 5.35, 4], [1520, 5.65, 5] ].map(([x, ap, sd]) => ({ x, gy: GY, S: 420, appear: ap, pose: t => idle(sd, t, .85) })),
    ];
    const Ls = [ { a: 0, b: 1, c: 4.0, sag: .07 }, { a: 1, b: 2, c: 5.65, sag: .07 }, { a: 2, b: 3, c: 5.95, sag: .07 }, { a: 3, b: 4, c: 6.25, sag: .07 } ];
    Ls.forEach((L, i) => {
      L.over = [
        { t0: 6.3 + i * .22, t1: 6.9 + i * .22, pulse: true, win: .34, w: 2.6 },
        { t0: 7.55 + i * .16, t1: 8.0 + i * .16, pulse: true, win: .34, w: 2.6 },
      ];
    });

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .8)), GROUND);
        tag(g, '03 · THE TURN', t, .12);
        // lonely question bubble over Ramesh
        if (t > .5 && t < 3.4) {
          const a = eo(seg(t, .55, .85)) * (1 - seg(t, 2.95, 3.4));
          if (a > 0) {
            g.save(); g.globalAlpha = a;
            rbox(g, 322, 316 + 6 * Math.sin(t * 1.6), 102, 102, { r: 51, lw: 3.5, fill: C.paper, stroke: C.ink });
            text(g, '?', 373, 394 + 6 * Math.sin(t * 1.6), { size: 66, w: 600, col: C.accent, align: 'center' });
            g.restore();
          }
        }
        // travelling orange pulse before it becomes SAARTHI
        if (t > .35 && t < 3.02) {
          const x = lerp(1700, 680, eio(seg(t, 1.15, 2.85)));
          const y = lerp(GY, GY - .817 * 420, eio(seg(t, 2.85, 3.02)));
          const ta = eo(seg(t, 1.15, 1.4)) * (1 - seg(t, 2.95, 3.3));
          if (ta > 0) { g.save(); g.globalAlpha = ta; line(g, Math.min(x, 1700), GY, Math.max(x, 680), GY, C.accent, 7); g.restore(); }
          pulseDot(g, x, y, 13 + 3 * Math.sin(t * 7), t);
        }
        drawGroup(g, P, Ls, t);
        // title block
        const e1 = ent(t, 3.02, .5, 26);
        if (e1.a > 0) {
          const tw = measure(g, 'SAARTHI', 168, 600, 4), x0 = 960 - tw / 2;
          text(g, 'SAARTHI', x0, 238 + e1.dy, { size: 168, w: 600, track: 4, a: e1.a });
          pulseDot(g, x0 + tw + 40, 206 + e1.dy, 16, t, { a: e1.a });
        }
        const e2 = ent(t, 3.32, .45, 16);
        text(g, 'A WhatsApp-native sales & order-to-cash agent for Indian SMBs', 960, 312 + e2.dy, { size: 38, w: 500, col: C.mute, align: 'center', a: e2.a });
      }
    });
  }

  // ================================================================
  // 04 · LOOP — Understand · Decide · Act · Approve · Audit
  // ================================================================
  {
    const id = 'loop', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const pops = [.42, 1.15, 1.85, 2.42, 3.1];
    const names = ['UNDERSTAND', 'DECIDE', 'ACT', 'APPROVE', 'AUDIT'];
    const cls = [1.95, 2.55, 3.2, 3.95];
    pops.forEach((t, i) => { ev(t, 'pop', { pan: (i - 2) * .3 }); ev(t + .04, 'tick', { pan: (i - 2) * .3 }); });
    cls.forEach((t, i) => ev(t, 'clasp', { pan: (i - 1.5) * .3 }));
    ev(4.15, 'pop'); ev(4.85, 'tick'); ev(4.45, 'pulse', { d: 1.5 }); ev(4.9, 'page'); ev(5.05, 'pop'); ev(5.8, 'pop'); ev(6.35, 'pop'); ev(6.55, 'pulse', { d: 1.25 });

    const xs = [400, 680, 960, 1240, 1520];
    const P = xs.map((x, i) => i === 3
      ? { role: 'ramesh', x, gy: GY, S: 440, appear: pops[i], pose: t => { const p = idle(4, t, .75); p.head -= .03; return p; } }
      : { x, gy: GY, S: 440, appear: pops[i], pose: t => idle(i + 1, t, .8) });
    const Ls = [ { a: 0, b: 1, c: cls[0], sag: .09 }, { a: 1, b: 2, c: cls[1], sag: .09 }, { a: 2, b: 3, c: cls[2], sag: .09 }, { a: 3, b: 4, c: cls[3], sag: .09 } ];
    Ls.forEach((L, i) => {
      L.over = [
        { t0: 4.45 + i * .25, t1: 5.15 + i * .25 },
        { t0: 6.55 + i * .2, t1: 7.1 + i * .2, pulse: true, win: .34, w: 2.6 },
      ];
    });
    const chips = ['AN AGENT THAT ACTS', 'WITH CHECKS', 'HUMAN IN THE LOOP'], chipT = [5.05, 5.8, 6.35];

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .62)), GROUND);
        tag(g, '04 · THE AGENT LOOP', t, .1);
        drawGroup(g, P, Ls, t);
        // labels
        xs.forEach((x, i) => {
          const a = eo(seg(t, pops[i] + .04, pops[i] + .36)); if (a <= 0) return;
          const dy = 16 * (1 - eo(seg(t, pops[i] + .04, pops[i] + .46)));
          caps(g, '0' + (i + 1), x, 356 + dy, { size: 21, align: 'center', track: 2.5, a });
          text(g, names[i], x, 398 + dy, { size: 33, w: 600, align: 'center', track: 1.2, a });
          if (i === 3) pill(g, 'OWNER', x, 432 + dy, { size: 19, w: 600, track: 1.6, padX: 15, h: 32, fill: C.accent, col: C.paper, align: 'center', a });
        });
        // "not a chatbot wrapper" struck out
        if (t > 4.1 && t < 5.5) {
          const e = ent(t, 4.15, .36, 14);
          const a = e.a * (1 - seg(t, 5.08, 5.42));
          if (a > 0) {
            g.save(); g.globalAlpha = a; g.translate(0, e.dy);
            rbox(g, 790, 150, 340, 72, { r: 36, lw: 3.5, fill: C.tint, stroke: C.ink });
            text(g, 'chatbot wrapper', 960, 197, { size: 33, w: 500, col: C.mute, align: 'center' });
            const sd = eio(seg(t, 4.82, 5.02));
            if (sd > 0) line(g, 812, 186, lerp(812, 1108, sd), 186, C.ink, 4.5);
            g.restore();
          }
        }
        // three payoff chips
        const size = 26, w = 600, track = 1.5, gap = 22, padL = 48, padR = 24;
        const ws = chips.map(s => padL + measure(g, s, size, w, track) + padR);
        const total = ws.reduce((a, b) => a + b, 0) + gap * (chips.length - 1);
        let cx = (1920 - total) / 2;
        chips.forEach((s, i) => {
          const e = ent(t, chipT[i], .42, 16);
          if (e.a > 0) {
            g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
            rbox(g, cx, 154, ws[i], 64, { r: 32, lw: 3.5, fill: C.paper, stroke: C.ink });
            dot(g, cx + 27, 186, 7, C.accent);
            text(g, s, cx + padL - 2, 196, { size, w, track });
            g.restore();
          }
          cx += ws[i] + gap;
        });
      }
    });
  }

  // ================================================================
  // 05 · ORDER — Hinglish voice note becomes a structured order
  // ================================================================
  {
    const id = 'order', dur = SC[id].t1 - SC[id].t0;
    const l = L[id]['10_voice'];
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const rows = [
      { chip: '2 kg', label: 'Kanda-lasun masala', t: 2.35 },
      { chip: '1', label: 'Mango pickle', t: 4.35 },
      { chip: 'PIN', label: 'Kothrud, Pune', t: 5.4 },
      { chip: 'PAY', label: 'Cash on delivery (COD)', t: 6.1 },
    ];
    ev(.1, 'whoosh', { d: .4 }); ev(.26, 'pop'); ev(.42, 'pop'); ev(.5, 'pop'); ev(.76, 'tick'); ev(.7, 'pulse', { d: 1.1 });
    rows.forEach(r => ev(r.t, 'pop', { pan: .3 })); ev(6.3, 'pulse', { d: 1.0 });
    ev(l.t0 + .5, 'tick'); ev(l.t0 + 1.3, 'tick');

    const pCust = t => addIdle(pose({ ra: 2.3, rb: -1.7, head: .05 }), 7, t, .8);
    const pSaar = t => { const p = blendMany(rest(), [
      { t0: .85, t1: 1.15, pose: pose({ ra: 2.3, rb: .25, la: -.56, lb: .24, head: -.04 }) },
      { t0: 1.9, t1: 2.3, pose: rest() },
      { t0: 6.9, t1: 7.3, pose: pose({ la: -1.9, lb: -.2, ra: 1.9, rb: .2 }) },
    ], t); addIdle(p, 8, t, .9); return p; };

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1950, GY, eio(seg(t, .04, .55)), GROUND);
        tag(g, '05 · UNDERSTAND · VOICE NOTE', t, .1);
        // customer
        const jC = solo(g, { x: 250, S: 340, appear: .08, pose: pCust }, t);
        if (jC) miniPhone(g, jC.aR[1][0] + 6, jC.aR[1][1] - 10, { w: 40, h: 68, rot: -.12 });
        // voice message above the customer
        { const e = ent(t, .42, .4, 14); if (e.a > 0) {
          g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          rbox(g, 88, 350, 320, 88, { r: 30, lw: 3.5, fill: C.tint, stroke: C.ink });
          g.fillStyle = C.tint; g.strokeStyle = C.ink; g.lineWidth = 3.5; g.beginPath(); g.moveTo(128, 436); g.lineTo(140, 452); g.lineTo(156, 436); g.closePath(); g.fill(); g.stroke(); g.fillRect(130, 432, 28, 6);
          g.beginPath(); g.arc(142, 394, 19, 0, Math.PI * 2); g.strokeStyle = C.accent; g.lineWidth = 4; g.stroke();
          g.fillStyle = C.accent; g.beginPath(); g.moveTo(136, 383); g.lineTo(136, 405); g.lineTo(154, 394); g.closePath(); g.fill();
          for (let i = 0; i < 10; i++) { const h = 8 + 26 * Math.abs(Math.sin(i * .95 + .4)) * (.55 + .45 * Math.sin(t * 4.5 + i * .5)); line(g, 180 + i * 21, 394 - h / 2, 180 + i * 21, 394 + h / 2, C.ink, 4.5); }
          g.restore(); } }
        { const e = ent(t, .82, .4, 10); pill(g, 'HINGLISH VOICE NOTE', 96, 478 + e.dy, { size: 20, w: 600, track: 1.6, padX: 16, h: 42, fill: C.paper, stroke: C.ink, lw: 3, a: e.a }); }

        // phone with the voice note being parsed
        const pe = ent(t, .25, .45, 24);
        if (pe.a > 0) {
          g.save(); g.globalAlpha = pe.a; g.translate(0, pe.dy);
          phone(g, 520, 108, 490, 720, { lw: 5, r: 46 });
          text(g, 'Customer', 564, 190, { size: 27, w: 600 });
          text(g, 'voice note', 966, 190, { size: 23, w: 500, col: C.mute, align: 'right' });
          line(g, 560, 212, 972, 212, C.tint, 3);
          rbox(g, 556, 232, 396, 94, { r: 24, fill: C.tint, stroke: null });
          g.beginPath(); g.arc(606, 279, 21, 0, Math.PI * 2); g.strokeStyle = C.accent; g.lineWidth = 4; g.stroke();
          g.fillStyle = C.accent; g.beginPath(); g.moveTo(599, 268); g.lineTo(599, 290); g.lineTo(618, 279); g.closePath(); g.fill();
          for (let i = 0; i < 18; i++) { const h = 8 + 26 * Math.abs(Math.sin(i * .9 + t * 4.2)) * (.55 + .45 * Math.sin(t * 2.1 + i * .4)); line(g, 646 + i * 16, 279 - h / 2, 646 + i * 16, 279 + h / 2, C.ink, 4.5); }
          caps(g, 'PARSING HINGLISH', 560, 392, { size: 20, col: C.accent, track: 2.4, a: eo(seg(t, .62, .95)) });
          // equaliser bars flattening into an order as it is understood
          const morph = ss(seg(t, 2.2, 4.4));
          for (let i = 0; i < 26; i++) {
            const vib = 10 + 92 * Math.abs(Math.sin(i * .62 + t * 3.4)) * (.5 + .5 * Math.abs(Math.sin(t * 1.3 + i * .2)));
            const h = lerp(vib, 9, morph);
            line(g, 562 + i * 16, 560 - h / 2, 562 + i * 16, 560 + h / 2, C.accent, 5, 1);
          }
          caps(g, 'VOICE', 560, 676, { size: 19, track: 2.4 });
          caps(g, 'STRUCTURED ORDER', 968, 676, { size: 19, track: 2.2, align: 'right', a: .35 + .65 * morph });
          rbox(g, 556, 760, 418, 48, { r: 24, fill: C.panel, stroke: null });
          text(g, 'Type a message', 580, 792, { size: 22, w: 500, col: C.mute });
          g.restore();
        }

        // arrow phone -> order card
        arrowH(g, 1018, 1072, 178, { col: C.accent, lw: 4, draw: eo(seg(t, .78, 1.1)), head: 11 });

        // order card
        const ce = ent(t, .4, .45, 24);
        if (ce.a > 0) {
          g.save(); g.globalAlpha = ce.a; g.translate(0, ce.dy);
          rbox(g, 1080, 124, 760, 512, { r: 30, lw: 4, fill: C.paper, stroke: C.ink });
          caps(g, 'NEW ORDER · FROM VOICE NOTE', 1120, 180, { size: 21 });
          line(g, 1120, 200, 1800, 200, C.tint, 3);
          rows.forEach((r, i) => {
            const e = ent(t, r.t, .4, 0); if (e.a <= 0) return;
            const cy = 258 + i * 94;
            g.save(); g.globalAlpha = e.a; g.translate(-28 * (1 - e.u), 0);
            pill(g, r.chip, 1120, cy, { size: 24, w: 600, wd: 106, h: 46, fill: C.paper, stroke: C.accent, col: C.accent, lw: 3, align: 'left' });
            text(g, r.label, 1250, cy + 12, { size: 34, w: 500 });
            g.restore();
          });
          g.restore();
        }
        // SAARTHI
        const pS = pSaar(t);
        const sc = popS(t - .5, 17, .45);
        if (sc > .01) {
          const jS = solo(g, { role: 'saarthi', x: 1712, S: 235 * sc }, pS);
        }
      }
    });
  }

  // ================================================================
  // 06 · QUOTE — checks catalog, stock, pincode; ₹1,152.50; UPI link
  // ================================================================
  {
    const id = 'quote', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const checks = [{ s: 'Catalog', t: .7 }, { s: 'Stock', t: 1.22 }, { s: 'Pincode', t: 1.74 }];
    checks.forEach(c => { ev(c.t, 'pop'); ev(c.t + .28, 'tick'); });
    ev(.1, 'tick'); ev(2.45, 'page'); ev(3.1, 'tick'); ev(3.45, 'pop'); ev(4.0, 'swipe'); ev(6.1, 'pop'); ev(6.42, 'pulse', { d: .7 }); ev(6.55, 'coin'); ev(6.95, 'tick');

    const pSaar = t => { const p = blendMany(rest(), [
      { t0: .6, t1: .95, pose: pose({ ra: 1.65, rb: -.4, la: -.56, lb: .24, head: -.03 }) },
      { t0: 2.4, t1: 2.8, pose: rest() },
      { t0: 7.3, t1: 7.65, pose: pose({ ra: 2.3, rb: .25 }) },
    ], t); addIdle(p, 8, t, .9); return p; };
    const pCust = t => addIdle(pose({ ra: 1.4, rb: -1.75, head: -.03 }), 9, t, .8);
    const A = [1325, 636], Q = [1445, 606], E = [1540, 528];

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .55)), GROUND);
        tag(g, '06 · DECIDE · QUOTE & UPI LINK', t, .1);
        // SAARTHI + checks
        const sc = popS(t - .08, 17, .45);
        if (sc > .01) solo(g, { role: 'saarthi', x: 232, S: 300 * sc }, pSaar(t));
        checks.forEach((c, i) => {
          const e = ent(t, c.t, .4, 16); if (e.a <= 0) return;
          const x = 424, y = 250 + i * 90;
          g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          rbox(g, x, y, 300, 70, { r: 18, lw: 3, fill: C.paper, stroke: C.ink });
          dot(g, x + 28, y + 35, 7, C.accent);
          text(g, c.s, x + 52, y + 46, { size: 32, w: 500 });
          checkBadge(g, x + 258, y + 35, 19, clamp(seg(t, c.t + .26, c.t + .6)));
          g.restore();
        });
        caps(g, 'CHECKS BEFORE QUOTING', 426, 214, { size: 20, track: 2.4, a: eo(seg(t, .5, .85)) });

        // customer
        const jC = solo(g, { x: 1690, S: 310, appear: .1, pose: pCust }, t);
        if (jC) miniPhone(g, jC.aR[1][0] + 6, jC.aR[1][1] - 8, { w: 38, h: 64, rot: -.12 });

        // quote card
        const ce = ent(t, 2.45, .45, 26);
        if (ce.a > 0) {
          g.save(); g.globalAlpha = ce.a; g.translate(0, ce.dy);
          rbox(g, 830, 118, 570, 588, { r: 30, lw: 4, fill: C.paper, stroke: C.ink });
          caps(g, 'QUOTE · GODAVARI MASALE & PICKLES', 870, 174, { size: 19, track: 2.0 });
          line(g, 870, 194, 1360, 194, C.tint, 3);
          dot(g, 854, 242, 6, C.accent); text(g, '2 kg kanda-lasun masala', 872, 252, { size: 32, w: 500 });
          dot(g, 854, 294, 6, C.accent); text(g, '1 mango pickle', 872, 304, { size: 32, w: 500 });
          line(g, 870, 332, 1360, 332, C.tint, 3, 1, [4, 10]);
          const e1 = ent(t, 3.05, .4, 10);
          text(g, 'Includes GST + shipping', 1115, 378 + e1.dy, { size: 27, w: 500, col: C.mute, align: 'center', a: e1.a });
          caps(g, 'TOTAL PAYABLE', 1115, 424, { size: 20, align: 'center', track: 2.6, a: e1.a });
          const e2 = ent(t, 3.42, .45, 20);
          text(g, '₹1,152.50', 1115, 530 + e2.dy, { size: 98, w: 600, align: 'center', track: -.5, a: e2.a });
          const ud = eio(seg(t, 4.0, 4.45));
          if (ud > 0) { line(g, 868, 560, lerp(868, 1362, ud), 560, C.accent, 7); }
          // UPI pill
          const ue = ent(t, 6.1, .4, 16);
          if (ue.a > 0) {
            const sc2 = .86 + .14 * popS(t - 6.1, 18, .5);
            g.save(); g.globalAlpha = ue.a; g.translate(1115, 634 + ue.dy); g.scale(sc2, sc2);
            rbox(g, -215, -38, 430, 76, { r: 38, fill: C.accent, stroke: null });
            text(g, 'UPI LINK · ₹1,152.50', 0, 12, { size: 34, w: 600, col: C.paper, align: 'center' });
            g.restore();
          }
          text(g, 'sent on WhatsApp', 1115, 692, { size: 21, w: 500, col: C.mute, align: 'center', a: eo(seg(t, 6.45, 6.8)) });
          g.restore();
        }
        // pulse from UPI pill to the customer's phone
        if (t > 6.3) {
          const da = eo(seg(t, 6.3, 6.55));
          dashCurve(g, A, Q, E, { col: C.mute, lw: 4, dash: [3, 13], a: da * .9 });
          const u = eio(seg(t, 6.42, 7.12));
          if (u > 0 && u < 1) { const p = quadAt(A, Q, E, u); pulseDot(g, p[0], p[1], 12, t); }
          const pe = ent(t, 6.55, .4, 18);
          if (pe.a > 0) {
            g.save(); g.globalAlpha = pe.a; g.translate(0, pe.dy);
            phone(g, 1528, 420, 116, 196, { lw: 4, rot: .06, r: 24 });
            g.save(); g.translate(1586, 424); g.rotate(.06);
            dot(g, 0, 78, 27, C.accent);
            text(g, '₹', 0, 89, { size: 32, w: 600, col: C.paper, align: 'center' });
            text(g, 'UPI', 0, 142, { size: 27, w: 600, align: 'center', track: 1.5 });
            line(g, -34, 160, 34, 160, C.tint, 6); line(g, -34, 174, 14, 174, C.tint, 6);
            g.restore(); g.restore();
          }
        }
      }
    });
  }

  // ================================================================
  // 07 · INVOICE — paid, GST invoice, picklist + tracking, COD confirm
  // ================================================================
  {
    const id = 'invoice', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const xs = [380, 744, 1108, 1472], w = 336, y = 160, h = 560;
    const pops = [0.5, 2.4, 4.5, 6.05], ticks = [1.55, 3.6, 5.45, 7.1];
    pops.forEach((t, i) => ev(t, 'pop', { pan: (i - 1.5) * .25 }));
    ticks.forEach((t, i) => ev(t, 'tick', { pan: (i - 1.5) * .25 }));
    ev(.12, 'tick'); ev(.5, 'pulse', { d: 6.2 }); ev(1.25, 'stamp');

    const cardBody = (g, i, x, t) => {
      const y0 = y + 0;
      caps(g, ['01 · PAYMENT', '02 · GST INVOICE', '03 · DISPATCH', '04 · COD CONFIRM'][i], x + 28, y0 + 56, { size: 21, track: 2.0 });
      line(g, x + 28, y0 + 80, x + w - 28, y0 + 80, C.tint, 3);
      if (i === 0) {
        phone(g, x + 92, y0 + 102, 152, 220, { lw: 4, r: 22 });
        caps(g, 'UPI', x + 168, y0 + 152, { size: 21, align: 'center', track: 2.4 });
        text(g, '₹1,152.50', x + 168, y0 + 222, { size: 31, w: 600, align: 'center' });
        checkBadge(g, x + 168, y0 + 270, 17, clamp(seg(t, 1.0, 1.32)));
        text(g, 'Payment received', x + 168, y0 + 362, { size: 29, w: 500, align: 'center' });
        text(g, 'reconciled to order', x + 168, y0 + 396, { size: 23, w: 500, col: C.mute, align: 'center' });
        stampBox(g, 'PAID', x + 168, y0 + 456, t, 1.25, { size: 38, wd: 204, h: 66, scale: .95 });
      } else if (i === 1) {
        rbox(g, x + 98, y0 + 102, 140, 188, { r: 12, lw: 4, fill: C.paper, stroke: C.ink });
        text(g, 'GST', x + 168, y0 + 172, { size: 38, w: 600, col: C.accent, align: 'center', track: 1.5 });
        line(g, x + 120, y0 + 206, x + 216, y0 + 206, C.ink, 5); line(g, x + 120, y0 + 228, x + 196, y0 + 228, C.mute, 5); line(g, x + 120, y0 + 250, x + 206, y0 + 250, C.mute, 5); line(g, x + 120, y0 + 272, x + 174, y0 + 272, C.mute, 5);
        text(g, 'SRT/26-27/0012', x + 168, y0 + 344, { size: 29, w: 600, align: 'center' });
        caps(g, 'INVOICE NO.', x + 168, y0 + 374, { size: 18, align: 'center', track: 2.4 });
        text(g, 'Sent on WhatsApp', x + 168, y0 + 436, { size: 28, w: 500, align: 'center' });
        text(g, 'auto-generated', x + 168, y0 + 468, { size: 22, w: 500, col: C.mute, align: 'center' });
      } else if (i === 2) {
        checkBadge(g, x + 50, y0 + 152, 14, clamp(seg(t, 4.95, 5.25)), { lw: 3.5 });
        text(g, 'Kanda-lasun masala', x + 78, y0 + 162, { size: 26, w: 500 });
        text(g, '2 kg', x + 78, y0 + 192, { size: 22, w: 500, col: C.mute });
        checkBadge(g, x + 50, y0 + 238, 14, clamp(seg(t, 5.1, 5.4)), { lw: 3.5 });
        text(g, 'Mango pickle', x + 78, y0 + 248, { size: 26, w: 500 });
        text(g, '1', x + 78, y0 + 278, { size: 22, w: 500, col: C.mute });
        line(g, x + 28, y0 + 306, x + w - 28, y0 + 306, C.tint, 3, 1, [4, 10]);
        const pe = ent(t, 5.05, .35, 12);
        pill(g, 'Tracking sent', x + 168, y0 + 352 + pe.dy, { size: 27, w: 600, wd: 252, h: 56, fill: C.tint, stroke: null, align: 'center', a: pe.a });
        text(g, 'before dispatch', x + 168, y0 + 404, { size: 23, w: 500, col: C.mute, align: 'center', a: pe.a });
      } else {
        clock(g, x + 168, y0 + 190, 64, 12, 0, { lw: 5 });
        text(g, '24 h before dispatch', x + 168, y0 + 306, { size: 26, w: 500, align: 'center' });
        text(g, 'COD confirmed', x + 168, y0 + 362, { size: 31, w: 600, align: 'center' });
        text(g, 'confirmation to customer', x + 168, y0 + 396, { size: 21, w: 500, col: C.mute, align: 'center' });
      }
    };
    const trailKeys = [[.45, 250], [.85, 548], [2.35, 548], [2.75, 912], [4.45, 912], [4.85, 1276], [6.0, 1276], [6.4, 1640], [7.15, 1810]];
    const stations = [548, 912, 1276, 1640];

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .5)), GROUND);
        tag(g, '07 · ACT · PAYMENT TO DISPATCH', t, .1);
        const sc = popS(t - .06, 17, .45);
        if (sc > .01) solo(g, { role: 'saarthi', x: 200, S: 235 * sc }, addIdle(pose({ head: -.02 }), 8, t, .9));
        // progress line under the cards
        line(g, 250, 772, lerp(250, 1812, eio(seg(t, .12, .7))), 772, C.tint, 6);
        const tx = key(t, trailKeys);
        if (tx > 252) line(g, 250, 772, tx, 772, C.accent, 7);
        stations.forEach(sx => {
          g.beginPath(); g.arc(sx, 772, 12, 0, Math.PI * 2);
          const on = tx >= sx - 2;
          g.fillStyle = on ? C.accent : C.paper; g.fill(); g.strokeStyle = on ? C.accent : C.mute; g.lineWidth = 4; g.stroke();
        });
        xs.forEach((x, i) => {
          const e = ent(t, pops[i], .45, 26);
          if (e.a > 0) {
            g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
            rbox(g, x, y, w, h, { r: 28, lw: 3.5, fill: C.paper, stroke: C.ink });
            cardBody(g, i, x, t);
            g.restore();
          }
          checkBadge(g, x + w - 46, y + h - 44, 22, clamp(seg(t, ticks[i], ticks[i] + .34)));
        });
      }
    });
  }

  return out;
}
