import { randomInt } from "crypto";

// No look-alike characters (0/O, 1/l/I) so it's easy to read from an email or say aloud
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "@#$%";

const pick = (set) => set[randomInt(set.length)];

/**
 * Temporary password, e.g. "Kp7#mXq4Rt".
 * Always has upper, lower, digit and symbol so it passes the password rules.
 */
export const generateTempPassword = (length = 10) => {
  const all = UPPER + LOWER + DIGITS + SYMBOLS;
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS), pick(SYMBOLS)];
  while (chars.length < length) chars.push(pick(all));

  // Fisher-Yates shuffle so the guaranteed characters aren't always first
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
};
