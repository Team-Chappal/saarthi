// SAARTHI — scenes 8–17 (tools, approve, brief, India base, UPI, message cost, market, pilot, impact, close)
import {
  C, clamp, lerp, seg, ss, eo, eio, bell, popS, mix, text, measure, rrect, line, dot, checkMark,
  pose, rest, idle, addIdle, blendMany, joints, drawPerson, drawGroup, groundLine, linePulse, arrowHead
} from './engine.js';
import {
  tag, rbox, pill, ent, clock, phone, pulseDot, arrowH, checkBadge, bubble, miniPhone, caps, stampBox, key
} from './ui.js';

const GY = 892;
const GROUND = { col: C.ink, lw: 5 };

function solo(g, e, p, o = {}) {
  const S = e.S, j = joints({ x: e.x, gy: e.gy ?? GY, S }, p);
  drawPerson(g, { role: e.role, col: e.col, fill: e.fill, apron: e.apron, knot: e.knot, lwk: e.lwk, S, x: e.x, gy: e.gy ?? GY }, j, p, o);
  return j;
}

export function scenesB(env) {
  const out = [];
  const SC = env.scenes, L = env.L;

  // ================================================================
  // 08 · TOOLS — 11 live India MCP tools + deterministic tax guardrail
  // ================================================================
  {
    const id = 'tools', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const mods = [
      'Validate GSTIN', 'Validate HSN', 'Calculate GST', 'Build UPI link',
      'Match UPI payment', 'Assess COD risk', 'Next COD action', 'Evaluate approval',
      'Build owner brief', 'Parse order message', 'Build GST invoice',
    ];
    const mT = mods.map((_, i) => .55 + i * .26);
    ev(.1, 'whoosh', { d: .4 }); ev(.35, 'pop'); ev(.6, 'pop');
    mT.forEach((t, i) => ev(t, 'tick', { pan: -.4 + .8 * (i % 3) / 2 }));
    ev(3.45, 'page'); ev(3.75, 'tick'); ev(6.0, 'stamp'); ev(6.05, 'swell', { d: .25 });

    const modAt = i => { const col = Math.floor(i / 4), row = i % 4; return { x: 640 + col * 410, y: 150 + row * 90, w: 380, h: 76 }; };

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .6)), GROUND);
        tag(g, '08 · THE INDIA LAYER · LIVE TOOLS', t, .1);
        // left: big 11
        const e1 = ent(t, .38, .5, 24);
        text(g, '11', 120, 344 + e1.dy, { size: 232, w: 600, track: -4, a: e1.a });
        const ud = eio(seg(t, .55, .95));
        if (ud > 0) line(g, 128, 374, lerp(128, 352, ud), 374, C.accent, 8);
        const e2 = ent(t, .62, .45, 16);
        text(g, 'live India', 128, 440 + e2.dy, { size: 44, w: 600, a: e2.a });
        text(g, 'MCP tools', 128, 492 + e2.dy, { size: 44, w: 600, a: e2.a });
        text(g, 'doing the real work', 130, 542 + e2.dy, { size: 27, w: 500, col: C.mute, a: e2.a });
        // SAARTHI
        const sc = popS(t - .1, 17, .45);
        if (sc > .01) solo(g, { role: 'saarthi', x: 252, S: 240 * sc }, addIdle(pose({ head: -.03 }), 8, t, .9));

        // modules
        mods.forEach((s, i) => {
          const m = modAt(i), e = ent(t, mT[i], .4, 18); if (e.a <= 0) return;
          g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          rbox(g, m.x, m.y, m.w, m.h, { r: 16, lw: 3, fill: C.paper, stroke: C.ink });
          text(g, String(i + 1).padStart(2, '0'), m.x + 18, m.y + 45, { size: 19, w: 600, col: C.mute, track: 1.5 });
          const pp = seg(t, mT[i], mT[i] + .5);
          dot(g, m.x + 60, m.y + 38, 6 + 2.5 * Math.sin(Math.PI * pp), C.accent);
          if (pp < 1) { g.save(); g.globalAlpha = (1 - pp) * .55; g.strokeStyle = C.accent; g.lineWidth = 3; g.beginPath(); g.arc(m.x + 60, m.y + 38, 10 + 34 * eo(pp), 0, Math.PI * 2); g.stroke(); g.restore(); }
          text(g, s, m.x + 82, m.y + 47, { size: 26, w: 500 });
          g.restore();
        });

        // guardrail banner
        const be = ent(t, 3.45, .45, 22);
        if (be.a > 0) {
          g.save(); g.globalAlpha = be.a; g.translate(0, be.dy);
          rbox(g, 640, 552, 1200, 208, { r: 26, lw: 5, fill: C.paper, stroke: C.accent });
          caps(g, 'GUARDRAIL', 680, 600, { size: 22, col: C.accent, track: 3 });
          text(g, 'Deterministic code handles tax & validation.', 680, 646, { size: 32, w: 500 });
          text(g, 'deterministic India library', 1806, 700, { size: 23, w: 500, col: C.mute, align: 'right' });
          text(g, 'per-business isolation · self-hosted', 1806, 732, { size: 23, w: 500, col: C.mute, align: 'right' });
          stampBox(g, 'NO INVENTED TAX NUMBERS', 1000, 706, t, 6.0, { size: 33, wd: 560, h: 62, rot: -.022 });
          g.restore();
        }
      }
    });
  }

  // ================================================================
  // 09 · APPROVE — owner gate + audit log
  // ================================================================
  {
    const id = 'approve', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    ev(.1, 'whoosh', { d: .4 }); ev(.5, 'pop'); ev(1.3, 'pop'); ev(2.02, 'pop'); ev(2.72, 'tick'); ev(2.75, 'pulse', { d: .6 });
    ev(3.95, 'swipe'); ev(4.05, 'stamp'); ev(4.2, 'page'); [4.3, 4.65, 5.0, 5.35].forEach(t => ev(t, 'tick'));

    const tickets = [
      { main: 'Discount · 15% off', sub: 'exceeds the 10% limit', t: .5 },
      { main: 'Refund request', sub: 'customer wants the money back', t: 1.3 },
      { main: 'Unmatched payment', sub: 'UPI credit without an order', t: 2.02 },
    ];
    const audit = ['Discount 15% requested', 'Routed to owner', 'Approved by owner', 'Timestamped · logged'];
    const TX = 850, TW = 540;

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .55)), GROUND);
        tag(g, '09 · APPROVE · HUMAN IN THE LOOP', t, .1);
        caps(g, 'DISCOUNTS OVER 10% · REFUNDS · UNMATCHED UPI  →  OWNER', 112, 130, { size: 20, track: 2.2, a: eo(seg(t, .35, .75)) });

        // SAARTHI + Ramesh
        const scS = popS(t - .08, 17, .45);
        if (scS > .01) solo(g, { role: 'saarthi', x: 160, S: 220 * scS }, addIdle(pose({ head: -.02 }), 8, t, .9));
        const rp = blendMany(rest(), [
          { t0: 2.65, t1: 3.05, pose: pose({ ra: 2.38, rb: .25, la: -.6, lb: .2, lean: .05, head: .02 }) },
          { t0: 3.9, t1: 4.08, pose: pose({ ra: .82, rb: -.42, la: -.5, lb: .25, lean: .14, head: .09 }) },
          { t0: 5.05, t1: 5.5, pose: pose({ ra: .72, rb: -.32, la: -.56, lb: .24, lean: .04, head: .02 }) },
        ], t); addIdle(rp, 2, t, .75);
        const scR = popS(t - .1, 17, .45);
        if (scR > .01) solo(g, { role: 'ramesh', x: 506, S: 410 * scR }, rp);

        // pulse along the ground from the tickets to Ramesh
        linePulse(g, 900, 620, GY, t, 2.72, 3.35, { lw: 9, tail: .45 });

        // tickets
        tickets.forEach((tk, i) => {
          const e = ent(t, tk.t, .4, 20); if (e.a <= 0) return;
          const y = 214 + i * 104;
          g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          rbox(g, TX, y, TW, 92, { r: 20, lw: 3.5, fill: C.paper, stroke: C.ink });
          dot(g, TX + 28, y + 46, 7, C.accent);
          text(g, tk.main, TX + 50, y + 42, { size: 32, w: 500 });
          text(g, tk.sub, TX + 50, y + 72, { size: 23, w: 500, col: C.mute });
          g.restore();
        });
        // APPROVED stamp on the discount request
        stampBox(g, 'APPROVED', 1286, 256, t, 4.05, { size: 29, wd: 206, h: 54, rot: -.055, lw: 5 });

        // audit log
        const ce = ent(t, 4.2, .45, 22);
        if (ce.a > 0) {
          g.save(); g.globalAlpha = ce.a; g.translate(0, ce.dy);
          rbox(g, 1474, 214, 372, 446, { r: 24, lw: 3.5, fill: C.paper, stroke: C.ink });
          caps(g, 'AUDIT LOG', 1506, 268, { size: 22, col: C.accent, track: 3 });
          line(g, 1506, 286, 1814, 286, C.tint, 3);
          audit.forEach((s, i) => {
            const e = ent(t, 4.3 + i * .34, .35, 8); if (e.a <= 0) return;
            const y = 340 + i * 62;
            dot(g, 1518, y - 9, 6, C.accent);
            text(g, s, 1540, y, { size: 25, w: 500, a: e.a });
            if (i < 3) line(g, 1506, y + 22, 1814, y + 22, C.tint, 2, 1);
          });
          const fe = ent(t, 5.5, .4, 8);
          text(g, 'every decision · full trail', 1660, 622 + fe.dy, { size: 22, w: 500, col: C.mute, align: 'center', a: fe.a });
          g.restore();
        }
      }
    });
  }

  // ================================================================
  // 10 · BRIEF — one WhatsApp owner brief at 8 PM
  // ================================================================
  {
    const id = 'brief', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const rows = [
      ['Orders', 'new orders captured today', 1.45],
      ['Cash collected', 'UPI + COD, reconciled', 2.15],
      ['Pending', 'orders awaiting dispatch', 2.82],
      ['RTO risk', 'COD orders flagged before shipping', 3.5],
      ['Approvals', 'waiting for your decision', 4.18],
      ['Unanswered', 'questions the agent could not close', 4.85],
    ];
    ev(.1, 'whoosh', { d: .4 }); ev(.2, 'pop'); ev(.42, 'pop');
    rows.forEach(r => ev(r[2], 'tick', { pan: .2 })); ev(5.1, 'pulse', { d: .8 }); ev(6.15, 'pulse', { d: .75 });

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .55)), GROUND);
        tag(g, '10 · AUDIT · THE 8 PM OWNER BRIEF', t, .1);
        // 8:00 clock
        const ce = ent(t, .3, .45, 18);
        if (ce.a > 0) {
          g.save(); g.globalAlpha = ce.a; g.translate(0, ce.dy);
          clock(g, 250, 286, 88, 8, 0, { lw: 6 });
          text(g, '8:00 PM', 250, 444, { size: 42, w: 600, align: 'center' });
          caps(g, 'EVERY EVENING', 250, 482, { size: 19, align: 'center', track: 2.6 });
          g.restore();
        }
        // Ramesh reading the brief
        const rp = blendMany(rest(), [
          { t0: .8, t1: 1.2, pose: pose({ ra: 2.3, rb: -1.7, la: -.56, lb: .24, head: .1 }) },
          { t0: 6.2, t1: 6.6, pose: pose({ ra: 1.4, rb: -1.75, la: -.56, lb: .24, head: .04 }) },
        ], t); addIdle(rp, 2, t, .8);
        const scR = popS(t - .1, 17, .45);
        if (scR > .01) {
          const jR = solo(g, { role: 'ramesh', x: 486, S: 370 * scR }, rp);
          if (t < 6.2) miniPhone(g, jR.aR[1][0] + 6, jR.aR[1][1] - 8, { w: 40, h: 68, rot: -.1 });
        }
        // SAARTHI sends the pulse
        const scS = popS(t - .08, 17, .45);
        if (scS > .01) solo(g, { role: 'saarthi', x: 1684, S: 270 * scS }, addIdle(pose({ head: -.02 }), 8, t, .9));
        linePulse(g, 1630, 590, GY, t, 5.1, 5.92, { lw: 9, tail: .42 });
        linePulse(g, 1630, 590, GY, t, 6.15, 6.92, { lw: 9, tail: .42 });

        // brief card
        const pe = ent(t, .22, .45, 24);
        if (pe.a > 0) {
          g.save(); g.globalAlpha = pe.a; g.translate(0, pe.dy);
          rbox(g, 760, 118, 800, 726, { r: 32, lw: 4, fill: C.paper, stroke: C.ink });
          dot(g, 802, 172, 8, C.accent);
          text(g, 'WhatsApp · 8:00 PM', 824, 181, { size: 25, w: 600, col: C.mute });
          text(g, 'Owner brief', 800, 242, { size: 46, w: 600 });
          line(g, 800, 268, 1520, 268, C.tint, 3);
          rows.forEach((r, i) => {
            const e = ent(t, r[2], .4, 0); if (e.a <= 0) return;
            const y = 344 + i * 82;
            g.save(); g.globalAlpha = e.a; g.translate(-22 * (1 - e.u), 0);
            dot(g, 812, y - 10, 7, C.accent);
            text(g, r[0], 842, y, { size: 32, w: 600 });
            text(g, r[1], 842, y + 29, { size: 22, w: 500, col: C.mute });
            if (i < rows.length - 1) line(g, 800, y + 46, 1520, y + 46, C.tint, 2, 1);
            g.restore();
          });
          g.restore();
        }
      }
    });
  }

  // ================================================================
  // 11 · INDIA BASE — 10.4 crore MSMEs · 500M+ WhatsApp · 1.71 crore GST
  // ================================================================
  {
    const id = 'india_base', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const cols = [
      { x: 120, num: '10.4 crore', label: 'MSME registrations', src: 'Udyam + UAP, Dec 2026', t: 2.2, tc: 2.5 },
      { x: 700, num: '500M+', label: 'WhatsApp users in India', src: 'Meta / Kantar, 2025', t: 4.4, tc: 4.7 },
      { x: 1280, num: '1.71 crore', label: 'active GST registrations', src: 'GSTN, Nov 2026', t: 6.9, tc: 7.2 },
    ];
    ev(.1, 'whoosh', { d: .45 }); ev(.32, 'pop');
    cols.forEach((c, k) => { ev(c.t, 'pop', { pan: (k - 1) * .4 }); ev(c.t + .2, 'tick', { pan: (k - 1) * .4 }); ev(c.tc, 'pop', { pan: (k - 1) * .4 }); ev(c.tc + .3, 'tick', { pan: (k - 1) * .4 }); });
    ev(9.6, 'page');

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .55)), { col: C.tint, lw: 4 });
        tag(g, '11 · INDIA LAYER · SMALL BUSINESS', t, .1);
        const eh = ent(t, .3, .5, 20);
        text(g, 'India runs on small business.', 120, 190 + eh.dy, { size: 62, w: 600, track: -.4, a: eh.a });

        cols.forEach((c, k) => {
          const { x } = c;
          // rule
          const rd = eio(seg(t, c.t - .15, c.t + .35));
          if (rd > 0) {
            line(g, x, 264, lerp(x, x + 520, rd), 264, C.tint, 4);
            if (t > c.t) line(g, x, 264, lerp(x, x + 96, eo(seg(t, c.t, c.t + .4))), 264, C.accent, 6);
          }
          const e = ent(t, c.t, .5, 24);
          if (e.a > 0) {
            g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
            text(g, c.num, x - 4, 402, { size: 96, w: 600, track: -1.5 });
            text(g, c.label, x, 460, { size: 32, w: 600 });
            text(g, c.src, x, 502, { size: 24, w: 500, col: C.mute });
            g.restore();
          }
          // crowd of little figures on a short ground line
          const gl = eio(seg(t, c.t - .1, c.t + .5));
          if (gl > 0) line(g, x + 6, 822, lerp(x + 6, x + 514, gl), 822, C.ink, 4);
          for (let i = 0; i < 7; i++) {
            const ap = c.tc + i * .055;
            const sc = popS(t - ap, 16, .45); if (sc <= .01) continue;
            const hero = i === 3;
            const p = idle(i * 1.7 + k * 3, t, .8);
            solo(g, { x: x + 44 + i * 72, gy: 822, S: 118 * sc, lwk: .72, col: hero ? C.accent : C.ink, fill: hero ? C.accent : C.paper }, p);
          }
        });
        const ef = ent(t, 9.55, .45, 10);
        text(g, 'Sources: Udyam + UAP (Dec 2026) · Meta / Kantar 2025 · GSTN (Nov 2026)', 960, 866 + ef.dy, { size: 22, w: 500, col: C.mute, align: 'center', a: ef.a });
      }
    });
  }

  // ================================================================
  // 12 · INDIA UPI — 24.7 billion payments, Nov 2026
  // ================================================================
  {
    const id = 'india_upi', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const xs = [1080, 1250, 1420, 1590, 1760], ap = [.45, .62, .79, .96, 1.13], cls = [1.2, 1.34, 1.48, 1.62];
    ev(.1, 'whoosh', { d: .4 }); ev(.38, 'pop'); ev(.95, 'tick');
    ap.forEach((t, i) => ev(t, 'pop', { pan: -.4 + i * .2 }));
    cls.forEach((t, i) => ev(t, 'clasp', { pan: -.4 + i * .2 }));
    ev(1.95, 'pulse', { d: 1.1 }); [2.35, 2.47, 2.59, 2.71].forEach((t, i) => ev(t, 'coin', { pan: -.3 + i * .2 })); ev(3.2, 'pulse', { d: 1.0 });

    const P = xs.map((x, i) => ({ x, gy: 850, S: 260, appear: ap[i], pose: t => idle(i + 2, t, .8) }));
    const Ls = cls.map((c, i) => ({ a: i, b: i + 1, c, sag: .075 }));
    Ls.forEach((L, i) => { L.over = [ { t0: 1.95 + i * .15, t1: 2.45 + i * .15 }, { t0: 3.2 + i * .14, t1: 3.7 + i * .14, pulse: true, win: .42, w: 2.8 } ]; });
    const coins = [1165, 1335, 1505, 1675];

    out.push({
      id, dur, draw(g, t) {
        line(g, 1040, 850, 1812, 850, C.ink, 5, eio(seg(t, .2, .8)));
        line(g, 120, GY, 1800, GY, C.tint, 4, .5);
        tag(g, '12 · INDIA LAYER · DIGITAL RAILS', t, .1);
        const e1 = ent(t, .36, .5, 24);
        text(g, '24.7 billion', 118, 392 + e1.dy, { size: 148, w: 600, track: -2, a: e1.a });
        const e2 = ent(t, .6, .45, 16);
        text(g, 'UPI payments in November 2026', 124, 466 + e2.dy, { size: 38, w: 500, a: e2.a });
        const e3 = ent(t, 2.0, .45, 12);
        text(g, '≈ 15.5 billion person-to-merchant', 124, 520 + e3.dy, { size: 31, w: 500, col: C.mute, a: e3.a });
        caps(g, 'NPCI · NOV 2026', 124, 572 + e3.dy, { size: 20, track: 2.4, a: e3.a });

        drawGroup(g, P, Ls, t);
        // little ₹ coins popping above the joined hands
        coins.forEach((cx, i) => {
          const tau = t - (2.35 + i * .12); if (tau <= 0) return;
          const sc = .5 + .5 * popS(tau, 18, .5), a = eo(seg(tau, 0, .16)); if (a <= 0) return;
          g.save(); g.globalAlpha = a; g.translate(cx, 640 + 4 * Math.sin(t * 2 + i)); g.scale(sc, sc);
          g.beginPath(); g.arc(0, 0, 22, 0, Math.PI * 2); g.fillStyle = C.accent; g.fill();
          text(g, '₹', 0, 10, { size: 28, w: 600, col: C.paper, align: 'center' });
          g.restore();
        });
      }
    });
  }

  // ================================================================
  // 13 · INDIA MSG — utility ₹0.115 vs marketing ₹0.8631
  // ================================================================
  {
    const id = 'india_msg', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    ev(.1, 'whoosh', { d: .4 }); ev(.4, 'pop'); ev(.6, 'tick'); ev(1.5, 'pop'); ev(2.2, 'tick'); ev(3.2, 'pop'); ev(3.4, 'tick'); ev(4.1, 'pop'); ev(5.0, 'tick'); ev(5.15, 'pop'); ev(5.5, 'tick');

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .55)), { col: C.tint, lw: 4 });
        tag(g, '13 · INDIA LAYER · MESSAGE ECONOMICS', t, .1);
        // left: utility
        { const e = ent(t, .4, .45, 24); if (e.a > 0) {
          g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          rbox(g, 120, 150, 810, 540, { r: 32, lw: 4, fill: C.paper, stroke: C.ink });
          caps(g, 'UTILITY', 164, 214, { size: 27, track: 3.2 });
          text(g, 'order updates · service messages', 164, 254, { size: 25, w: 500, col: C.mute });
          rbox(g, 160, 300, 500, 94, { r: 24, fill: C.tint, stroke: null });
          text(g, 'Your order is on the way', 410, 358, { size: 31, w: 500, align: 'center' });
          rbox(g, 164, 630, 700, 22, { r: 11, fill: C.panel, stroke: null });
          const p = eio(seg(t, 1.85, 2.4));
          const eP = ent(t, 1.5, .4, 16);
          if (p > 0) rbox(g, 164, 630, Math.max(22, 700 * (0.115 / 0.8631) * p), 22, { r: 11, fill: C.ink, stroke: null });
          text(g, '₹0.115', 160, 552 + eP.dy, { size: 132, w: 600, track: -1.5, a: eP.a });
          text(g, 'per message', 164, 602, { size: 28, w: 500, col: C.mute, a: eP.a });
          g.restore(); } }
        // right: marketing
        { const e = ent(t, 3.2, .45, 24); if (e.a > 0) {
          g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          rbox(g, 990, 150, 810, 540, { r: 32, lw: 4, fill: C.paper, stroke: C.ink });
          caps(g, 'MARKETING', 1034, 214, { size: 27, track: 3.2 });
          text(g, 'promotions · offers', 1034, 254, { size: 25, w: 500, col: C.mute });
          rbox(g, 1030, 300, 560, 94, { r: 24, fill: C.tint, stroke: null });
          text(g, 'Flat 20% off today!', 1310, 358, { size: 31, w: 500, align: 'center' });
          rbox(g, 1034, 630, 700, 22, { r: 11, fill: C.panel, stroke: null });
          const p = eio(seg(t, 4.45, 5.05));
          const eP = ent(t, 4.1, .4, 16);
          if (p > 0) rbox(g, 1034, 630, Math.max(22, 700 * p), 22, { r: 11, fill: C.accent, stroke: null });
          text(g, '₹0.8631', 1030, 552 + eP.dy, { size: 132, w: 600, track: -1.5, a: eP.a });
          text(g, 'per message', 1034, 602, { size: 28, w: 500, col: C.mute, a: eP.a });
          g.restore(); } }
        // bottom strip
        const e = ent(t, 5.15, .45, 16);
        text(g, 'Utility messages cost 7.5× less than marketing', 960, 786 + e.dy, { size: 39, w: 600, align: 'center', a: e.a });
        const e2 = ent(t, 5.45, .4, 10);
        text(g, '₹0.8631 ÷ ₹0.115 ≈ 7.5', 960, 834 + e2.dy, { size: 25, w: 500, col: C.mute, align: 'center', a: e2.a });
      }
    });
  }

  // ================================================================
  // 14 · MARKET — 1% × 1.71 crore × ₹999 ≈ ₹205 crore ARR
  // ================================================================
  {
    const id = 'market', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    ev(.1, 'whoosh', { d: .4 }); ev(.5, 'pop'); ev(.9, 'tick'); ev(2.1, 'pop'); ev(2.6, 'pop'); ev(4.3, 'pop'); ev(4.7, 'pop'); ev(4.95, 'coin'); ev(5.15, 'pop'); ev(5.66, 'tick'); ev(5.6, 'pop'); ev(5.85, 'pop'); ev(6.35, 'clasp'); ev(6.6, 'pulse', { d: .8 }); ev(7.65, 'pulse', { d: .7 });

    const P = [
      { role: 'ramesh', x: 1450, gy: GY, S: 380, appear: 5.6, pose: t => idle(2, t, .8) },
      { role: 'saarthi', x: 1690, gy: GY, S: 360, appear: 5.85, pose: t => { const p = blendMany(rest(), [
          { t0: 5.85, t1: 6.15, pose: pose({ la: -2.2, lb: -.35, ra: 2.2, rb: .35, head: -.03 }) },
          { t0: 6.45, t1: 6.85, pose: rest() },
        ], t); addIdle(p, 8, t, .9); return p; } },
    ];
    const Ls = [ { a: 0, b: 1, c: 6.35, sag: .08, over: [ { t0: 6.6, t1: 7.25 }, { t0: 7.65, t1: 8.2, pulse: true, win: .4, w: 2.6 } ] } ];

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .6)), GROUND);
        tag(g, '14 · MARKET MATH · THE PRIZE', t, .1);
        // equation
        const eA = ent(t, .5, .5, 22);
        text(g, '1%', 120, 332 + eA.dy, { size: 156, w: 600, track: -2, a: eA.a });
        const ud = eio(seg(t, .95, 1.35)); if (ud > 0) line(g, 124, 360, lerp(124, 300, ud), 360, C.accent, 8);
        const eAs = ent(t, .78, .45, 12);
        text(g, 'of 1.71 crore GST-registered businesses', 124, 404 + eAs.dy, { size: 25, w: 500, col: C.mute, a: eAs.a });
        const eX = ent(t, 2.1, .4, 14);
        text(g, '×', 636, 322 + eX.dy, { size: 104, w: 500, col: C.mute, align: 'center', a: eX.a });
        const eB = ent(t, 2.6, .5, 22);
        text(g, '₹999', 720, 332 + eB.dy, { size: 156, w: 600, track: -2, a: eB.a });
        text(g, '/ month', 726, 404 + eB.dy, { size: 31, w: 500, col: C.mute, a: eB.a });
        const eQ = ent(t, 4.3, .4, 14);
        text(g, '≈', 1178, 322 + eQ.dy, { size: 104, w: 500, col: C.mute, align: 'center', a: eQ.a });
        const eC = ent(t, 4.7, .5, 24);
        text(g, '₹205 crore', 1266, 326 + eC.dy, { size: 102, w: 600, col: C.accent, track: -1.5, a: eC.a });
        const eCs = ent(t, 4.95, .45, 12);
        text(g, 'ARR · annual recurring revenue', 1270, 394 + eCs.dy, { size: 25, w: 500, col: C.mute, a: eCs.a });
        line(g, 120, 492, lerp(120, 1800, eio(seg(t, .2, .9))), 492, C.tint, 4);

        // 1-in-100 dot grid
        const gx = 140, gy0 = 566, pitch = 26;
        for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
          const ap = 5.15 + (r + c) * .014, a = eo(seg(t, ap, ap + .25)); if (a <= 0) continue;
          const hero = r === 0 && c === 0;
          g.save(); g.globalAlpha = a * (hero ? 1 : .9);
          g.beginPath(); g.arc(gx + c * pitch, gy0 + r * pitch, hero ? 9.5 : 6.2, 0, Math.PI * 2);
          g.fillStyle = hero ? C.accent : C.tint; g.fill();
          if (hero) { g.strokeStyle = C.accent; g.lineWidth = 3; g.globalAlpha = a * .5; g.beginPath(); g.arc(gx, gy0, 18 + 5 * Math.sin(t * 4), 0, Math.PI * 2); g.stroke(); }
          g.restore();
        }
        const eL1 = ent(t, 5.3, .45, 14);
        text(g, '1 in 100', 420, 656 + eL1.dy, { size: 54, w: 600, a: eL1.a });
        const eL2 = ent(t, 5.6, .45, 10);
        text(g, 'one in every hundred GST-registered businesses', 422, 702 + eL2.dy, { size: 26, w: 500, col: C.mute, a: eL2.a });
        const eN = ent(t, 5.9, .45, 8);
        text(g, 'Illustrative market math · ₹999 / month per business', 140, 848 + eN.dy, { size: 22, w: 500, col: C.mute, a: eN.a });

        drawGroup(g, P, Ls, t);
      }
    });
  }

  // ================================================================
  // 15 · PILOT — Godavari Masale & Pickles, Pune (illustrative)
  // ================================================================
  {
    const id = 'pilot', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    ev(.1, 'whoosh', { d: .4 }); ev(.3, 'pop'); ev(.4, 'pop'); ev(.5, 'pop');
    const tiles = [
      { num: '450', label: 'orders / month', p: 1, t: 3.2 },
      { num: '90%', label: 'via WhatsApp', p: .9, t: 4.75 },
      { num: '70%', label: 'cash on delivery', p: .7, t: 5.85 },
    ];
    tiles.forEach((s, i) => { ev(s.t, 'pop', { pan: .2 + i * .15 }); ev(s.t + .5, 'tick', { pan: .2 + i * .15 }); });
    ev(6.8, 'pulse', { d: 1.0 });

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .6)), GROUND);
        tag(g, '15 · ILLUSTRATIVE PILOT · PUNE', t, .1);
        // left: title + Ramesh
        const ec = ent(t, .3, .4, 14);
        pill(g, 'ILLUSTRATIVE PILOT', 120, 158 + ec.dy, { size: 21, w: 600, track: 2.2, padX: 20, h: 46, fill: C.paper, stroke: C.accent, col: C.accent, lw: 3.5, align: 'left', a: ec.a });
        const e1 = ent(t, .42, .45, 18);
        text(g, 'Godavari Masale', 120, 268 + e1.dy, { size: 68, w: 600, track: -.6, a: e1.a });
        text(g, '& Pickles, Pune', 120, 342 + e1.dy, { size: 68, w: 600, track: -.6, a: e1.a });
        const e2 = ent(t, .85, .45, 10);
        text(g, 'Profile — targets, not measured results.', 124, 392 + e2.dy, { size: 25, w: 500, col: C.mute, a: e2.a });
        const scR = popS(t - .4, 17, .45);
        if (scR > .01) solo(g, { role: 'ramesh', x: 330, S: 360 * scR }, addIdle(pose({ head: -.02 }), 2, t, .8));

        // right: three stat tiles
        caps(g, 'AT A GLANCE · MONTHLY', 760, 142, { size: 20, track: 2.4, a: eo(seg(t, .55, .95)) });
        tiles.forEach((s, i) => {
          const x = 760 + i * 360, y = 170, w = 330, h = 320;
          const e = ent(t, s.t, .45, 24); if (e.a <= 0) return;
          g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          rbox(g, x, y, w, h, { r: 26, lw: 3.5, fill: C.paper, stroke: C.ink });
          text(g, s.num, x + 30, y + 152, { size: 104, w: 600, track: -2 });
          text(g, s.label, x + 32, y + 208, { size: 29, w: 500 });
          rbox(g, x + 32, y + 256, 266, 16, { r: 8, fill: C.panel, stroke: null });
          const p = eio(seg(t, s.t + .3, s.t + .95));
          if (p > 0) rbox(g, x + 32, y + 256, Math.max(16, 266 * s.p * p), 16, { r: 8, fill: C.accent, stroke: null });
          g.restore();
        });
        // SAARTHI
        const scS = popS(t - .5, 17, .45);
        if (scS > .01) solo(g, { role: 'saarthi', x: 1700, S: 235 * scS }, addIdle(pose({ head: -.02 }), 8, t, .9));
        linePulse(g, 1650, 760, GY, t, 6.8, 7.8, { lw: 8, tail: .4 });
      }
    });
  }

  // ================================================================
  // 16 · IMPACT — pilot targets, before → after (3×2 tiles)
  // ================================================================
  {
    const id = 'impact', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const tiles = [
      { label: 'REPLIES', before: '2–4 hours', after: 'under 30 s · 24×7', t: .6 },
      { label: 'ORDERS CAPTURED', before: 'lost while waiting', after: '+15–20%', t: 2.95 },
      { label: 'OWNER ADMIN', before: '5 hrs / day', after: '~45 min / day', t: 5.0 },
      { label: 'UPI MATCHING', before: 'manual reconciliation', after: '~90% auto-matched', t: 6.9 },
      { label: 'GST INVOICES', before: 'manual in Excel', after: '100% auto-invoiced', t: 8.6 },
      { label: 'COD RETURNS', before: '37.5% RTO', after: 'target < 15%', t: 10.45 },
    ];
    tiles.forEach((s, i) => { ev(s.t, 'pop', { pan: (i % 3 - 1) * .3 }); ev(s.t + .45, 'tick', { pan: (i % 3 - 1) * .3 }); });
    ev(13.2, 'pulse', { d: 1.2 }); ev(14.6, 'page');

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .55)), { col: C.tint, lw: 4 });
        tag(g, '16 · PILOT TARGETS · BEFORE / AFTER', t, .1);
        tiles.forEach((s, i) => {
          const x = 110 + (i % 3) * 570, y = 150 + Math.floor(i / 3) * 340, w = 560, h = 300;
          const e = ent(t, s.t, .45, 24); if (e.a <= 0) return;
          g.save(); g.globalAlpha = e.a; g.translate(0, e.dy);
          rbox(g, x, y, w, h, { r: 26, lw: 3.5, fill: C.paper, stroke: C.ink });
          caps(g, s.label, x + 32, y + 52, { size: 23, track: 2.4 });
          text(g, s.before, x + 32, y + 124, { size: 39, w: 500, col: C.mute });
          // strike-through the old number
          const bw = measure(g, s.before, 39, 500), sd = eio(seg(t, s.t + .35, s.t + .7));
          const dv = eio(seg(t, s.t + .1, s.t + .6));
          if (dv > 0) line(g, x + 32, y + 162, lerp(x + 32, x + w - 32, dv), y + 162, C.tint, 2.5);
          if (sd > 0) line(g, x + 28, y + 110, lerp(x + 28, x + 38 + bw, sd), y + 110, C.mute, 3.5);
          const ae = ent(t, s.t + .12, .45, 14);
          text(g, s.after, x + 32, y + 244 + ae.dy, { size: 54, w: 600, col: C.accent, track: -.5, a: ae.a });
          g.restore();
        });
        // closing accent sweep + honesty line
        linePulse(g, 110, 1810, 816, t, 13.2, 14.5, { lw: 7, tail: .3 });
        const e = ent(t, 14.6, .45, 10);
        text(g, 'Illustrative pilot targets for Godavari Masale & Pickles · not measured results', 960, 860 + e.dy, { size: 25, w: 500, col: C.mute, align: 'center', a: e.a });
      }
    });
  }

  // ================================================================
  // 17 · CLOSE — everyone joined, then the end card
  // ================================================================
  {
    const id = 'close', dur = SC[id].t1 - SC[id].t0;
    const ev = (t, type, x) => env.ev(id, t, type, x);
    const xs = [260, 540, 820, 1100, 1380, 1660], Ss = [410, 410, 430, 420, 410, 410], aps = [.2, .35, .08, .5, .62, .74];
    const cls = [1.15, 1.45, 1.75, 2.05, 2.35];
    aps.forEach((t, i) => ev(t, 'pop', { pan: -.5 + i * .2 }));
    cls.forEach((t, i) => ev(t, 'clasp', { pan: -.5 + i * .2 }));
    [2.7, 4.7, 6.6, 8.6, 10.6, 12.0].forEach(t => ev(t, 'pulse', { d: 1.05, pan: 0 }));
    [[5.5, 0], [6.12, 1], [6.72, 2]].forEach(([t, i]) => { ev(t, 'pop', { pan: .1 }); ev(t + .28, 'tick', { pan: .1 }); });
    ev(8.1, 'chime'); ev(8.45, 'pop'); ev(8.8, 'tick');

    const P = xs.map((x, i) => {
      if (i === 2) return { role: 'ramesh', x, gy: GY, S: Ss[i], appear: aps[i], pose: t => { const p = idle(4, t, .75); p.head -= .02; return p; } };
      if (i === 3) return { role: 'saarthi', x, gy: GY, S: Ss[i], appear: aps[i], popW: 16, popZ: .48, pose: t => {
        const p = blendMany(rest(), [ { t0: 5.4, t1: 5.7, pose: pose({ head: -.03 }) } ], t); addIdle(p, 8, t, .85); return p; } };
      return { x, gy: GY, S: Ss[i], appear: aps[i], pose: t => idle(i * 1.3 + 1, t, .8) };
    });
    const Ls = cls.map((c, i) => ({ a: i, b: i + 1, c, sag: .075 }));
    Ls.forEach((L, i) => {
      L.over = [
        { t0: 2.7 + i * .2, t1: 3.35 + i * .2 },
        { t0: 4.7 + i * .16, t1: 5.15 + i * .16, pulse: true, win: .36, w: 2.8 },
        { t0: 6.6 + i * .18, t1: 7.05 + i * .18, pulse: true, win: .36, w: 2.8 },
        { t0: 8.6 + i * .2, t1: 9.05 + i * .2, pulse: true, win: .36, w: 2.8 },
        { t0: 10.6 + i * .2, t1: 11.05 + i * .2, pulse: true, win: .36, w: 2.8 },
        { t0: 12.0 + i * .16, t1: 12.4 + i * .16, pulse: true, win: .36, w: 2.8 },
      ];
    });
    const words = [['PAID', 5.5], ['BILLED', 6.12], ['DELIVERED', 6.72]];

    out.push({
      id, dur, draw(g, t) {
        groundLine(g, 120, 1800, GY, eio(seg(t, .04, .9)), GROUND);
        tag(g, '17 · EVERY INDIAN SMB', t, .1, { a: 1 - seg(t, 8.0, 8.4) });
        drawGroup(g, P, Ls, t);

        // PAID · BILLED · DELIVERED chips
        { const size = 30, w = 600, track = 2.0, padL = 68, padR = 28, gap = 24;
          const ws = words.map(x => padL + measure(g, x[0], size, w, track) + padR);
          const total = ws.reduce((a, b) => a + b, 0) + gap * 2;
          let cx = (1920 - total) / 2;
          words.forEach((wd, i) => {
            const a = eo(seg(t, wd[1], wd[1] + .3)) * (1 - seg(t, 8.15, 8.5));
            if (a > 0) {
              const dy = 14 * (1 - eo(seg(t, wd[1], wd[1] + .42)));
              g.save(); g.globalAlpha = a; g.translate(0, dy);
              rbox(g, cx, 148, ws[i], 66, { r: 33, lw: 3.5, fill: C.paper, stroke: C.ink });
              checkBadge(g, cx + 36, 181, 16, clamp(seg(t, wd[1] + .08, wd[1] + .42)), { lw: 3.5 });
              text(g, wd[0], cx + padL - 2, 192, { size, w, track });
              g.restore();
            }
            cx += ws[i] + gap;
          });
        }

        // end card
        const e1 = ent(t, 8.1, .55, 28);
        if (e1.a > 0) {
          const tw = measure(g, 'SAARTHI', 150, 600, 5), x0 = 960 - tw / 2;
          text(g, 'SAARTHI', x0, 236 + e1.dy, { size: 150, w: 600, track: 5, a: e1.a });
          pulseDot(g, x0 + tw + 38, 204 + e1.dy, 15, t, { a: e1.a });
        }
        const e2 = ent(t, 8.45, .45, 16);
        text(g, 'WhatsApp Order-to-Cash AI Agent', 960, 306 + e2.dy, { size: 42, w: 500, align: 'center', a: e2.a });
        const e3 = ent(t, 8.8, .45, 12);
        text(g, 'Team SAARTHI · UNTHOUGHT 2026 · Track 01 — Agentic AI for Business', 960, 364 + e3.dy, { size: 28, w: 500, col: C.mute, align: 'center', a: e3.a });
      }
    });
  }

  return out;
}
