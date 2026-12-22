// Expiry-date rules for perishable products. Expiry lives on stock
// batches, not on the product: the same product arrives in different
// cartons with different expiry dates, so a product carries an
// optional `batches` array of { quantity, expiryDate, receivedAt }
// (see utils/batches.js on the server). Batch tracking is optional —
// a product with no batches never shows an expiry badge, is not
// matched by the expiry filter, and is not counted on the dashboard.
//
// A product's expiry status comes from its NEAREST batch expiry
// (earliest dated batch still holding stock): that is also its worst
// status, so "expired" / "expiring soon" can never hide behind a
// later batch. Status: "expired" once that date has passed,
// "expiring-soon" from today up to EXPIRY_SOON_DAYS days ahead, "ok"
// beyond that.

export const EXPIRY_SOON_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

// The calendar day of a stored expiry date as "YYYY-MM-DD", or null
// when there is none. The server stores UTC noon, so the ISO date
// part is exactly the day the user picked, in every timezone.
export const expiryDateOnly = (value) => {
  if (!value) return null;
  const text =
    value instanceof Date ? value.toISOString() : String(value);
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(text);
  if (!match) return null;
  const [year, month, day] = match[1].split("-").map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return match[1];
};

// Whole days from today (local calendar day) until a "YYYY-MM-DD"
// day: negative when already past, 0 when it is today.
const daysUntil = (dateOnly, now) => {
  const [year, month, day] = dateOnly.split("-").map(Number);
  const targetUtc = Date.UTC(year, month - 1, day);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetUtc - todayUtc) / DAY_MS);
};

// Batches still holding stock, earliest expiry first (undated last).
export const activeBatches = (product) =>
  (product?.batches || [])
    .filter((batch) => Number(batch.quantity) > 0)
    .sort((a, b) => {
      const aDay = expiryDateOnly(a.expiryDate) || "9999-12-31";
      const bDay = expiryDateOnly(b.expiryDate) || "9999-12-31";
      return aDay < bDay ? -1 : aDay > bDay ? 1 : 0;
    });

// The nearest dated batch still holding stock:
// { batch, dateOnly, days } or null when no batch has an expiry date.
export const nearestExpiry = (product, now = new Date()) => {
  for (const batch of activeBatches(product)) {
    const dateOnly = expiryDateOnly(batch.expiryDate);
    if (dateOnly) return { batch, dateOnly, days: daysUntil(dateOnly, now) };
  }
  return null;
};

// Whole days until the nearest batch expiry: negative when already
// expired, 0 when it expires today, null with no dated batch.
export const daysUntilExpiry = (product, now = new Date()) =>
  nearestExpiry(product, now)?.days ?? null;

export const expiryStatus = (product, now = new Date()) => {
  const days = daysUntilExpiry(product, now);
  if (days === null) return null;
  if (days < 0) return "expired";
  if (days <= EXPIRY_SOON_DAYS) return "expiring-soon";
  return "ok";
};

// Short human label for the badge: "Expired 3 days ago",
// "Expires today", "Expires in 5 days". Null with no dated batch.
export const expiryLabel = (product, now = new Date()) => {
  const days = daysUntilExpiry(product, now);
  if (days === null) return null;
  if (days < 0) {
    const ago = -days;
    return `Expired ${ago} day${ago === 1 ? "" : "s"} ago`;
  }
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  return `Expires in ${days} days`;
};

// Dashboard counts. Counts are of BATCHES (each carton is its own
// expiry risk), with the affected products listed for the banner:
// { expiredBatches, expiringSoonBatches, expired, expiringSoon }
// where the lists hold { product, dateOnly, days } by nearest expiry.
export const expirySummary = (products, now = new Date()) => {
  let expiredBatches = 0;
  let expiringSoonBatches = 0;
  const expired = [];
  const expiringSoon = [];
  for (const product of products || []) {
    for (const batch of activeBatches(product)) {
      const dateOnly = expiryDateOnly(batch.expiryDate);
      if (!dateOnly) continue;
      const days = daysUntil(dateOnly, now);
      if (days < 0) expiredBatches += 1;
      else if (days <= EXPIRY_SOON_DAYS) expiringSoonBatches += 1;
    }
    const nearest = nearestExpiry(product, now);
    if (!nearest) continue;
    if (nearest.days < 0) expired.push({ product, ...nearest });
    else if (nearest.days <= EXPIRY_SOON_DAYS)
      expiringSoon.push({ product, ...nearest });
  }
  const byDays = (a, b) => a.days - b.days;
  return {
    expiredBatches,
    expiringSoonBatches,
    expired: expired.sort(byDays),
    expiringSoon: expiringSoon.sort(byDays),
  };
};

// Batch rows for the product form: one { quantity, expiryDate } row
// per batch still holding stock, expiry as "YYYY-MM-DD" or "".
export const formBatches = (product) =>
  activeBatches(product).map((batch) => ({
    quantity: batch.quantity,
    expiryDate: expiryDateOnly(batch.expiryDate) || "",
  }));
