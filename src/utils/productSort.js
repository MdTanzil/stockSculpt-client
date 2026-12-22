import { effectivePrice } from "./productPrice";
import { daysUntilExpiry } from "./expiry";

// Column sorting for the products table. Price sorts by the price a
// customer actually pays (the discount price when one is set), so a
// discounted product sits where its shown price says it should.
// Clicking a column cycles ascending -> descending -> back to the
// default order; clicking a different column starts at ascending.

export const SORT_KEYS = ["name", "price", "stock", "expiry"];

const comparators = {
  name: (a, b) =>
    String(a?.name || "").localeCompare(String(b?.name || ""), undefined, {
      sensitivity: "base",
    }),
  price: (a, b) => effectivePrice(a) - effectivePrice(b),
  stock: (a, b) => (Number(a?.stock) || 0) - (Number(b?.stock) || 0),
  // Nearest batch expiry first (already-expired before expiring
  // soon); products with no dated batch sort last ascending.
  expiry: (a, b) =>
    (daysUntilExpiry(a) ?? Infinity) - (daysUntilExpiry(b) ?? Infinity),
};

export const sortProducts = (products, key, direction) => {
  const list = [...(products || [])];
  if (!SORT_KEYS.includes(key)) return list;
  const compare = comparators[key];
  const sign = direction === "desc" ? -1 : 1;
  // Array.prototype.sort is stable, so equal values keep their
  // previous order in both directions.
  return list.sort((a, b) => sign * compare(a, b));
};

// current: { key, direction } — key null means default order.
export const nextSort = (current, key) => {
  if (!current || current.key !== key) return { key, direction: "asc" };
  if (current.direction === "asc") return { key, direction: "desc" };
  return { key: null, direction: "asc" };
};
