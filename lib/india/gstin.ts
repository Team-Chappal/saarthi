/**
 * SAARTHI — GSTIN validation (India layer).
 *
 * Deterministic, offline validation of a 15-character Indian GSTIN:
 *   - state code (01–38, 97, 99)
 *   - embedded PAN (5 letters + 4 digits + 1 letter)
 *   - entity code (1–9 / A–Z), default 'Z'
 *   - mod-36 checksum
 */

export const GST_STATE_CODES: Readonly<Record<string, string>> = {
  "01": "Jammu & Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "25": "Daman & Diu",
  "26": "Dadra & Nagar Haveli and Daman & Diu",
  "27": "Maharashtra",
  "28": "Andhra Pradesh (old)",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman & Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
  "97": "Other Territory",
  "99": "Centre Jurisdiction",
};

const CHECKSUM_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const GSTIN_FORMAT = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export type GstinValidation = {
  /** True only when format, state code, embedded PAN, entity code and checksum all pass. */
  valid: boolean;
  normalized: string;
  stateCode: string | null;
  stateName: string | null;
  pan: string | null;
  entityCode: string | null;
  checksumOk: boolean;
  errors: string[];
};

export function normalizeGstin(input: string): string {
  return String(input ?? "").trim().toUpperCase();
}

/**
 * GSTIN mod-36 checksum over the first 14 characters.
 * Weights alternate 1, 2 starting at 1. For a weighted value >= 36, add quotient + remainder.
 */
export function computeGstinChecksum(first14: string): string {
  const normalized = normalizeGstin(first14);
  if (normalized.length !== 14) {
    throw new Error("GSTIN checksum requires exactly 14 characters");
  }
  let sum = 0;
  for (let index = 0; index < normalized.length; index += 1) {
    const code = CHECKSUM_ALPHABET.indexOf(normalized[index]!);
    if (code < 0) throw new Error(`Invalid GSTIN character: ${normalized[index]}`);
    const factor = index % 2 === 0 ? 1 : 2;
    const product = code * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }
  const checksum = (36 - (sum % 36)) % 36;
  return CHECKSUM_ALPHABET[checksum]!;
}

export function isValidGstin(input: string): boolean {
  return validateGstin(input).valid;
}

export function validateGstin(input: string): GstinValidation {
  const normalized = normalizeGstin(input);
  const errors: string[] = [];
  const stateCode = normalized.length >= 2 ? normalized.slice(0, 2) : null;
  const stateName = stateCode ? GST_STATE_CODES[stateCode] ?? null : null;
  const pan = normalized.length >= 12 ? normalized.slice(2, 12) : null;
  const entityCode = normalized.length >= 13 ? normalized.slice(12, 13) : null;

  if (normalized.length !== 15) errors.push("GSTIN must be exactly 15 characters");
  if (!GSTIN_FORMAT.test(normalized)) errors.push("GSTIN format is invalid");
  if (stateCode && !GST_STATE_CODES[stateCode]) errors.push(`Unknown GST state code: ${stateCode}`);
  if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) errors.push("Embedded PAN is invalid");
  if (entityCode && !/^[1-9A-Z]$/.test(entityCode)) errors.push("Entity code is invalid");
  if (normalized.length === 15 && normalized[13] !== "Z") errors.push("14th character must be Z");

  let checksumOk = false;
  if (normalized.length === 15 && /^[0-9A-Z]{14}$/.test(normalized.slice(0, 14))) {
    try {
      checksumOk = computeGstinChecksum(normalized.slice(0, 14)) === normalized[14];
    } catch {
      checksumOk = false;
    }
    if (!checksumOk) errors.push("Checksum character does not match");
  }

  return {
    valid: errors.length === 0,
    normalized,
    stateCode,
    stateName,
    pan,
    entityCode,
    checksumOk,
    errors,
  };
}

/** Helper for tests/tools: appends the correct checksum to a 14-char GSTIN prefix. */
export function withGstinChecksum(first14: string): string {
  const normalized = normalizeGstin(first14);
  return `${normalized}${computeGstinChecksum(normalized)}`;
}
