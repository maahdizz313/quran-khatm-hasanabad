import crypto from "node:crypto";

export const DAILY_PLAY_LIMIT_SECONDS = 30 * 60; // 30 minutes per day

export function getTehranDateKey(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function normalizeDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export function normalizeUsername(raw: string): string {
  return normalizeDigits(raw).trim().toLowerCase();
}

export function isValidUsername(username: string): boolean {
  if (username.length < 3 || username.length > 24) return false;
  return /^[a-z0-9_.؀-ۿ]+$/.test(username);
}

export function isValidPersianName(name: string): boolean {
  const cleaned = name.replace(/\s+/g, " ").trim();
  if (cleaned.length < 3 || cleaned.length > 40) return false;
  const hasPersianLetters = /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]{2,}/.test(cleaned);
  const onlyAllowedChars = /^[\u0600-\u06FF\u200C\u200F\s]+$/.test(cleaned);
  return hasPersianLetters && onlyAllowedChars;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}
