// Dates are handled as "YYYY-MM-DD" strings in the gym's local time (IST),
// matching Postgres DATE columns, so there are no timezone shifts.

const pad = (n) => String(n).padStart(2, "0");

export const toDateString = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const today = () => toDateString(new Date());

// "2026-12-10" + 30 days -> "2027-01-09"
export const addDays = (dateString, days) => {
  const [y, m, d] = dateString.split("-").map(Number);
  return toDateString(new Date(y, m - 1, d + days));
};

// Whole days from a to b ("2026-12-10" -> "2026-12-17" = 7)
export const daysBetween = (a, b) => {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
};

// Postgres DATE may arrive as a string or Date depending on the driver setting
export const asDateString = (value) => {
  if (!value) return null;
  if (value instanceof Date) return toDateString(value);
  return String(value).slice(0, 10);
};
