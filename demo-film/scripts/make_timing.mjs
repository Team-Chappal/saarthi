// Build timing.json + cues.json from real Kokoro voice durations.
// Run from the film folder: node scripts/make_timing.mjs
import fs from 'node:fs';

const dur = JSON.parse(fs.readFileSync('voices/dur.json', 'utf8'));
const lines = JSON.parse(fs.readFileSync('lines.json', 'utf8'));
const byId = Object.fromEntries(lines.map(l => [l.id, l]));

const captions = {
  '01_hook_1': "7:10 on a Tuesday evening in Pune. At Godavari Masale & Pickles, the WhatsApp orders are pouring in.",
  '02_hook_2': "Every message wants an answer. And one order is about to slip past.",
  '03_prob_reply': "Replies take 2–4 hours. By then, the customer has bought somewhere else.",
  '04_prob_admin': "The owner spends 5 hours a day on orders, quotes, payment screenshots, GST bills and courier follow-ups.",
  '05_prob_cod': "And cash on delivery? 37.5% comes back. Prepaid? Just over 5%.",
  '06_prob_line': "SMBs sell on WhatsApp. But operations run on memory and screenshots.",
  '07_turn_q': "What if the chat could run the business?",
  '08_turn_title': "SAARTHI. A WhatsApp-native sales and order-to-cash agent for Indian SMBs.",
  '09_loop': "Understand. Decide. Act. Approve. Audit. Not a chatbot wrapper: an agent that acts, with checks, and a human in the loop.",
  '10_voice': "A customer sends a voice note in Hinglish: two kilos of kanda-lasun masala, one mango pickle, Kothrud, cash on delivery.",
  '11_quote': "SAARTHI checks catalog, stock and pincode, quotes ₹1,152.50 with GST and shipping, and sends a UPI link.",
  '12_invoice': "Payment reconciles itself. A GST invoice is generated and sent. Picklist, tracking and COD confirmation before dispatch.",
  '13_tools': "11 live India tools do the real work. Deterministic code handles tax and validation, so no invented tax numbers.",
  '14_approve': "Discounts over 10%, refunds, unmatched payments? Those go to the owner, with a full audit log.",
  '15_brief': "At 8 PM, one WhatsApp brief: orders, cash collected, pending, RTO-risk, approvals, unanswered questions.",
  '16_india_base': "India runs on small business: 10.4 crore MSME registrations, 500M+ WhatsApp users, 1.71 crore active GST registrations.",
  '17_india_upi': "UPI moved 24.7 billion payments in November 2026.",
  '18_india_msg': "A WhatsApp utility message costs ₹0.115. Marketing: ₹0.8631.",
  '19_market': "1% of GST-registered businesses × ₹999/month ≈ ₹205 crore ARR.",
  '20_pilot': "An illustrative pilot: Godavari Masale & Pickles, Pune. 450 orders/month, 90% WhatsApp, 70% COD.",
  '21_impact': "With SAARTHI: replies under 30 seconds, 24×7. Up to +15–20% orders captured. Admin down to ~45 min/day. ~90% UPI auto-matched. 100% orders auto-invoiced. COD RTO targeted under 15%.",
  '22_close': "Every Indian SMB deserves a saarthi. Not another chatbot — an agent that gets the order paid, billed and delivered.",
};

const scenes = [
  { id: 'evening', lines: ['01_hook_1', '02_hook_2'], lead: 1.3, gap: 0.55, tail: 0.65 },
  { id: 'problem', lines: ['03_prob_reply', '04_prob_admin', '05_prob_cod', '06_prob_line'], lead: 0.45, gap: 0.55, tail: 0.65 },
  { id: 'turn', lines: ['07_turn_q', '08_turn_title'], lead: 0.9, gap: 0.55, tail: 1.3 },
  { id: 'loop', lines: ['09_loop'], lead: 0.65, gap: 0.55, tail: 0.6 },
  { id: 'order', lines: ['10_voice'], lead: 0.35, gap: 0.55, tail: 0.32 },
  { id: 'quote', lines: ['11_quote'], lead: 0.35, gap: 0.55, tail: 0.32 },
  { id: 'invoice', lines: ['12_invoice'], lead: 0.35, gap: 0.55, tail: 0.32 },
  { id: 'tools', lines: ['13_tools'], lead: 0.35, gap: 0.55, tail: 0.32 },
  { id: 'approve', lines: ['14_approve'], lead: 0.35, gap: 0.55, tail: 0.32 },
  { id: 'brief', lines: ['15_brief'], lead: 0.35, gap: 0.55, tail: 0.35 },
  { id: 'india_base', lines: ['16_india_base'], lead: 0.45, gap: 0.55, tail: 0.45 },
  { id: 'india_upi', lines: ['17_india_upi'], lead: 0.35, gap: 0.55, tail: 0.32 },
  { id: 'india_msg', lines: ['18_india_msg'], lead: 0.35, gap: 0.55, tail: 0.4 },
  { id: 'market', lines: ['19_market'], lead: 0.45, gap: 0.55, tail: 0.6 },
  { id: 'pilot', lines: ['20_pilot'], lead: 0.35, gap: 0.55, tail: 0.32 },
  { id: 'impact', lines: ['21_impact'], lead: 0.35, gap: 0.55, tail: 0.55 },
  { id: 'close', lines: ['22_close'], lead: 0.85, gap: 0.55, tail: 5.6 },
];

let cursor = 0;
const outScenes = {}, outLines = [], cues = [];
for (const s of scenes) {
  const t0 = cursor;
  let t = t0 + s.lead;
  const lineIds = [];
  for (const id of s.lines) {
    const d = dur[id];
    if (!Number.isFinite(d)) throw new Error('missing duration for ' + id);
    const text = captions[id] ?? byId[id].text;
    outLines.push({ id, t0: round(t), t1: round(t + d), text, scene: s.id });
    lineIds.push(id);
    t += d + s.gap;
  }
  const lastEnd = t - s.gap;
  const t1 = lastEnd + s.tail;
  outScenes[s.id] = { t0: round(t0), t1: round(t1), lines: lineIds };
  cursor = t1;
}

// Caption windows: start a touch before speech; hold to at least speech + 0.45 s, clamped to scene and next line.
for (let i = 0; i < outLines.length; i++) {
  const l = outLines[i], nxt = outLines[i + 1];
  const sc = outScenes[l.scene];
  let t0 = Math.max(sc.t0 + 0.1, l.t0 - 0.12);
  let t1 = Math.min(sc.t1 - 0.12, l.t1 + 0.5);
  if (nxt) t1 = Math.min(t1, nxt.t0 - 0.25);
  if (l.scene === 'close') t1 = Math.min(t1, l.t1 + 0.55);
  t1 = Math.max(t1, t0 + 1.0);
  cues.push({ id: l.id, scene: l.scene, t0: round(t0), t1: round(t1), text: l.text, speech0: l.t0, speech1: l.t1 });
}

const timing = {
  dur: round(cursor),
  order: scenes.map(s => s.id),
  scenes: outScenes,
  lines: Object.fromEntries(outLines.map(l => [l.id, { t0: l.t0, t1: l.t1, text: l.text, scene: l.scene }])),
  captions: cues,
};

fs.writeFileSync('timing.json', JSON.stringify(timing, null, 2) + '\n');
fs.writeFileSync('cues.json', JSON.stringify(cues.map(c => ({ t0: c.t0, t1: c.t1, text: c.text })), null, 2) + '\n');
console.log(JSON.stringify({ dur: timing.dur, scenes: outScenes }, null, 2));
for (const c of cues) console.log(`${c.id}  ${(c.t1 - c.t0).toFixed(2)}s  ${c.text}`);
function round(v) { return Math.round(v * 1000) / 1000; }
