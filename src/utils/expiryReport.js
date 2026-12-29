// Expiry report rows: one row per dated stock batch still holding
// units, soonest expiry first, with the stock value at risk
// (quantity x effective price). Undated batches and products without
// batch tracking never appear — there is no expiry to report.

import { activeBatches, expiryDateOnly, EXPIRY_SOON_DAYS } from "./expiry.js";
import { effectivePrice } from "./productPrice.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const daysUntil = (dateOnly, now) => {
  const [year, month, day] = dateOnly.split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / DAY_MS);
};

export const expiryReportRows = (products = [], now = new Date()) => {
  const rows = [];
  for (const product of products || []) {
    for (const batch of activeBatches(product)) {
      const dateOnly = expiryDateOnly(batch.expiryDate);
      if (!dateOnly) continue;
      const quantity = Number(batch.quantity) || 0;
      const days = daysUntil(dateOnly, now);
      rows.push({
        productId: product._id,
        productName: product.name || "",
        category: product.category || "",
        quantity,
        expiryDate: dateOnly,
        daysLeft: days,
        status:
          days < 0 ? "expired" : days <= EXPIRY_SOON_DAYS ? "expiring-soon" : "ok",
        valueAtRisk:
          Math.round(quantity * effectivePrice(product) * 100) / 100,
      });
    }
  }
  return rows.sort(
    (a, b) =>
      a.daysLeft - b.daysLeft || a.productName.localeCompare(b.productName)
  );
};

export const expiryReportTotals = (rows = []) => ({
  batches: rows.length,
  expiredBatches: rows.filter((row) => row.status === "expired").length,
  expiringSoonBatches: rows.filter((row) => row.status === "expiring-soon")
    .length,
  valueAtRisk:
    Math.round(
      rows
        .filter((row) => row.status !== "ok")
        .reduce((sum, row) => sum + row.valueAtRisk, 0) * 100
    ) / 100,
});
