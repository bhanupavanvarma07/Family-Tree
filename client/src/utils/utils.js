import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

/**
 * Format genealogical date supporting exact, year-only, and approximate dates
 * @param {Object} dateObj - { year, month, day, isApproximated }
 * @returns {string} - e.g. "10 May 1925", "May 1925", "Circa 1925", "1925", or "Unknown"
 */
export function formatGenDate(dateObj) {
  if (!dateObj || (!dateObj.year && dateObj.year !== 0)) {
    return "Unknown";
  }

  const prefix = dateObj.isApproximated ? "c. " : "";
  const yearStr = `${dateObj.year}`;

  if (dateObj.month && dateObj.day) {
    const monthName = MONTH_NAMES[dateObj.month - 1] || "";
    return `${prefix}${dateObj.day} ${monthName} ${yearStr}`;
  }

  if (dateObj.month) {
    const monthName = MONTH_NAMES[dateObj.month - 1] || "";
    return `${prefix}${monthName} ${yearStr}`;
  }

  return `${prefix}${yearStr}`;
}

/**
 * Format lifespan for card display: e.g. "1925 – 2008" or "b. 1985 (Age 41)"
 */
export function formatLifespan(dob, dod, isAlive) {
  const birthStr = formatGenDate(dob);
  if (!isAlive && dod) {
    const deathStr = formatGenDate(dod);
    return `${birthStr} – ${deathStr}`;
  }
  if (!isAlive && !dod) {
    return `${birthStr} – Deceased`;
  }
  if (isAlive && dob?.year) {
    const currentYear = new Date().getFullYear();
    const age = currentYear - dob.year;
    return `b. ${birthStr} (${age} yrs)`;
  }
  return `b. ${birthStr}`;
}

/**
 * Return ordinal suffix for a number (1st, 2nd, 3rd, 4th, etc.)
 */
export function getOrdinal(n) {
  const num = parseInt(n, 10);
  if (isNaN(num)) return `${n}`;
  const s = ["th", "st", "nd", "rd"];
  const v = num % 100;
  return num + (s[(v - 20) % 10] || s[v] || s[0]);
}

/**
 * Format child order e.g. "1st Son", "2nd Daughter", "3rd Child"
 */
export function formatChildOrder(birthOrder, gender = 'other') {
  if (!birthOrder || isNaN(birthOrder) || birthOrder <= 0) return null;
  const ordinal = getOrdinal(Number(birthOrder));
  if (gender === 'male') return `${ordinal} Son`;
  if (gender === 'female') return `${ordinal} Daughter`;
  return `${ordinal} Child`;
}
