/**
 * SAARTHI — Hinglish / voice language pack (India layer).
 *
 * Lightweight, deterministic language detection, reply templates and an order
 * intent parser for typical WhatsApp messages. Voice notes are supported via an
 * injectable transcriber so any speech-to-text provider can be plugged in.
 */

import { branding } from "../branding";

export type IndiaLanguage = "hi" | "hi-Latn" | "en";

export type LanguageDetection = {
  language: IndiaLanguage;
  confidence: number;
  signals: string[];
};

const HINGLISH_MARKERS = new Set([
  "hai", "hain", "kya", "kyu", "kyon", "kaise", "kitna", "kitne", "kitni", "chahiye", "chaiye",
  "bhej", "bhejo", "bhejdo", "bhejna", "karo", "kar", "kardo", "dedo", "de", "do", "dena",
  "paisa", "paise", "rupay", "rupees", "bill", "bhao", "daam", "rate", "sasta", "mehnga",
  "aaj", "kal", "abhi", "jaldi", "ghar", "address", "pata", "pin", "pincode", "cod", "online",
  "order", "kitchen", "masala", "pickle", "namak", "tel", "atta", "chawal", "doodh", "sabji",
  "sabzi", "mangwana", "mangao", "lena", "dena", "haan", "ha", "ji", "nahi", "nhi", "mat",
  "karna", "karna", "wala", "wali", "wale", "ka", "ki", "ke", "ko", "se", "mein", "me", "tak",
  "bhai", "didi", "sir", "madam", "sahab", "ji", "thoda", "jyada", "zyada", "kam", "accha",
  "theek", "thik", "chalo", "hello", "namaste", "shukriya", "dhanyavad",
]);

const DEVANAGARI = /[\u0900-\u097F]/;

export function detectLanguage(text: string): LanguageDetection {
  const value = String(text ?? "").trim();
  if (!value) return { language: "en", confidence: 0.3, signals: ["empty"] };

  let devanagari = 0;
  let latin = 0;
  for (const char of value) {
    if (DEVANAGARI.test(char)) devanagari += 1;
    else if (/[A-Za-z]/.test(char)) latin += 1;
  }
  const letters = devanagari + latin;
  if (letters > 0 && devanagari / letters >= 0.25) {
    return { language: "hi", confidence: Math.min(0.99, 0.6 + devanagari / letters / 2), signals: ["devanagari"] };
  }

  const words = value.toLowerCase().split(/[^a-z]+/g).filter(Boolean);
  const hits = words.filter((word) => HINGLISH_MARKERS.has(word));
  const ratio = words.length ? hits.length / words.length : 0;
  if (hits.length >= 1 && (ratio >= 0.12 || hits.length >= 2)) {
    return {
      language: "hi-Latn",
      confidence: Math.min(0.98, 0.55 + ratio / 2 + Math.min(hits.length, 4) * 0.04),
      signals: hits.slice(0, 5),
    };
  }
  return { language: "en", confidence: 0.8, signals: [] };
}

export type IndiaMessageKey =
  | "order_quote"
  | "payment_request"
  | "payment_received"
  | "gst_invoice"
  | "cod_confirm"
  | "cod_confirmed"
  | "owner_approval"
  | "reorder_nudge"
  | "owner_brief";

const TEMPLATES: Record<IndiaLanguage, Record<IndiaMessageKey, string>> = {
  en: {
    order_quote: "Hi {{name}}, {{items}} — total {{amount}}. {{delivery}} Reply YES to confirm.",
    payment_request: "Please pay {{amount}} using this UPI link: {{upiLink}} (ref {{reference}}).",
    payment_received: "Payment of {{amount}} received. Thank you! Your GST invoice {{invoiceNumber}} is attached.",
    gst_invoice: "GST invoice {{invoiceNumber}} for {{amount}} is ready and attached to your order.",
    cod_confirm: "Hi {{name}}, your COD order {{orderId}} of {{amount}} is ready. Reply YES to confirm delivery or change address.",
    cod_confirmed: "COD order {{orderId}} confirmed. We will dispatch it shortly.",
    owner_approval: "Approval needed: {{action}} of {{amount}} for order {{orderId}}. Reply APPROVE or REJECT.",
    reorder_nudge: "Hi {{name}}, your last order {{lastOrder}} was delivered. Reply REORDER to get the same items again.",
    owner_brief: "{{brand}} daily brief ({{date}}): {{orders}} orders, {{collected}} collected, {{pending}} pending, {{rtoRisk}} RTO-risk, {{approvals}} approvals pending.",
  },
  "hi-Latn": {
    order_quote: "Namaste {{name}}, {{items}} — total {{amount}}. {{delivery}} Confirm karne ke liye YES likhein.",
    payment_request: "Kripya {{amount}} is UPI link se pay karein: {{upiLink}} (ref {{reference}}).",
    payment_received: "{{amount}} ka payment mil gaya. Dhanyavad! Aapka GST invoice {{invoiceNumber}} attach hai.",
    gst_invoice: "GST invoice {{invoiceNumber}} ({{amount}}) aapke order ke saath attach hai.",
    cod_confirm: "Namaste {{name}}, aapka COD order {{orderId}} ({{amount}}) ready hai. Delivery confirm karne ya address badalne ke liye YES/CHANGE likhein.",
    cod_confirmed: "COD order {{orderId}} confirm ho gaya. Jaldi dispatch karenge.",
    owner_approval: "Approval chahiye: order {{orderId}} ke liye {{action}} {{amount}}. APPROVE ya REJECT likhein.",
    reorder_nudge: "Namaste {{name}}, aapka pichla order {{lastOrder}} deliver ho gaya tha. Wahi items dobara mangwane ke liye REORDER likhein.",
    owner_brief: "{{brand}} daily brief ({{date}}): {{orders}} orders, {{collected}} collected, {{pending}} pending, {{rtoRisk}} RTO-risk, {{approvals}} approvals pending.",
  },
  hi: {
    order_quote: "नमस्ते {{name}}, {{items}} — कुल {{amount}}। {{delivery}} पुष्टि के लिए YES लिखें।",
    payment_request: "कृपया {{amount}} इस UPI लिंक से भुगतान करें: {{upiLink}} (रेफ {{reference}})।",
    payment_received: "{{amount}} का भुगतान प्राप्त हुआ। धन्यवाद! आपका GST इनवॉइस {{invoiceNumber}} संलग्न है।",
    gst_invoice: "GST इनवॉइस {{invoiceNumber}} ({{amount}}) आपके ऑर्डर के साथ संलग्न है।",
    cod_confirm: "नमस्ते {{name}}, आपका COD ऑर्डर {{orderId}} ({{amount}}) तैयार है। डिलीवरी पुष्टि या पता बदलने के लिए YES/CHANGE लिखें।",
    cod_confirmed: "COD ऑर्डर {{orderId}} की पुष्टि हो गई। जल्द डिस्पैच करेंगे।",
    owner_approval: "अनुमोदन चाहिए: ऑर्डर {{orderId}} के लिए {{action}} {{amount}}। APPROVE या REJECT लिखें।",
    reorder_nudge: "नमस्ते {{name}}, आपका पिछला ऑर्डर {{lastOrder}} डिलीवर हुआ था। वही सामान दोबारा मंगाने के लिए REORDER लिखें।",
    owner_brief: "{{brand}} दैनिक ब्रीफ ({{date}}): {{orders}} ऑर्डर, {{collected}} प्राप्त, {{pending}} बकाया, {{rtoRisk}} RTO-जोखिम, {{approvals}} अनुमोदन बाकी।",
  },
};

export function renderMessage(language: IndiaLanguage, key: IndiaMessageKey, vars: Record<string, string> = {}): string {
  const template = TEMPLATES[language]?.[key] ?? TEMPLATES.en[key];
  const allVars = { brand: branding().name, ...vars };
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => allVars[name] ?? `{{${name}}}`);
}

export type CatalogItemForIntent = {
  id: string;
  name: string;
  aliases?: readonly string[];
  priceMinor?: number;
};

export type ParsedOrderItem = {
  itemId: string;
  name: string;
  quantity: number;
  unit: string | null;
};

export type ParsedOrderIntent = {
  language: IndiaLanguage;
  items: ParsedOrderItem[];
  pincode: string | null;
  paymentPreference: "cod" | "prepaid" | "unspecified";
  confidence: number;
};

function tokenizeName(value: string): string[] {
  return value.toLowerCase().split(/[^a-z0-9]+/g).filter((word) => word.length >= 3);
}

function toNumber(word: string): number | null {
  const cleaned = word.replace(/,/g, ".");
  const value = Number(cleaned);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function parseOrderIntent(text: string, catalog: readonly CatalogItemForIntent[]): ParsedOrderIntent {
  const raw = String(text ?? "");
  const lower = raw.toLowerCase();
  const language = detectLanguage(raw).language;

  const pincodeMatch = raw.match(/\b([1-9][0-9]{5})\b/);
  const pincode = pincodeMatch ? pincodeMatch[1]! : null;

  let paymentPreference: ParsedOrderIntent["paymentPreference"] = "unspecified";
  if (/\bcod\b|cash\s*on\s*delivery|pay\s*on\s*delivery/i.test(raw)) paymentPreference = "cod";
  else if (/\bprepaid\b|\bupi\b|pay\s*now|online\s*pay/i.test(raw)) paymentPreference = "prepaid";

  const items: ParsedOrderItem[] = [];
  const usedPositions = new Set<number>();

  for (const item of catalog) {
    const candidates = [item.name, ...(item.aliases ?? [])].map((name) => name.toLowerCase().trim()).filter(Boolean);
    let matchedName: string | null = null;
    for (const candidate of candidates) {
      if (lower.includes(candidate)) {
        matchedName = candidate;
        break;
      }
    }
    if (!matchedName) {
      const tokens = tokenizeName(item.name);
      if (tokens.length >= 2 && tokens.every((token) => lower.includes(token))) matchedName = item.name.toLowerCase();
    }
    if (!matchedName) continue;

    const position = lower.indexOf(matchedName);
    if (usedPositions.has(position)) continue;
    usedPositions.add(position);

    const windowStart = Math.max(0, position - 24);
    const before = lower.slice(windowStart, position);
    const qtyMatch = before.match(/(\d+(?:[.,]\d+)?)\s*(kg|kgs|g|gm|grams?|l|ltr|litre|litres?|ml|pcs?|pc|pack|packs|box|dozen)?\s*$/i);
    let quantity = 1;
    let unit: string | null = null;
    if (qtyMatch) {
      const parsed = toNumber(qtyMatch[1]!);
      if (parsed !== null) {
        quantity = parsed;
        unit = qtyMatch[2] ? qtyMatch[2].toLowerCase() : null;
      }
    } else {
      const after = lower.slice(position + matchedName.length, position + matchedName.length + 20);
      const afterMatch = after.match(/^\s*(?:x|×)\s*(\d+(?:[.,]\d+)?)/i);
      if (afterMatch) {
        const parsed = toNumber(afterMatch[1]!);
        if (parsed !== null) quantity = parsed;
      }
    }

    items.push({ itemId: item.id, name: item.name, quantity, unit });
  }

  const confidence = Math.min(0.98, (items.length ? 0.5 : 0.1) + (pincode ? 0.15 : 0) + (paymentPreference !== "unspecified" ? 0.1 : 0) + Math.min(items.length, 3) * 0.08);
  return { language, items, pincode, paymentPreference, confidence };
}

export type VoiceTranscriber = (input: { audioUrl?: string; audioBase64?: string; mimeType?: string; languageHint?: string }) => Promise<string>;

/**
 * Transcribes a WhatsApp voice note through an injected provider, then parses
 * the transcript into a SAARTHI order intent. Provider-agnostic by design.
 */
export async function handleVoiceNote(input: {
  audioUrl?: string;
  audioBase64?: string;
  mimeType?: string;
  languageHint?: string;
  catalog: readonly CatalogItemForIntent[];
  transcribe: VoiceTranscriber;
}): Promise<{ transcript: string; intent: ParsedOrderIntent }> {
  const transcript = (await input.transcribe({
    audioUrl: input.audioUrl,
    audioBase64: input.audioBase64,
    mimeType: input.mimeType,
    languageHint: input.languageHint,
  }))?.trim();
  if (!transcript) throw new Error("Voice note transcription returned empty text");
  return { transcript, intent: parseOrderIntent(transcript, input.catalog) };
}
