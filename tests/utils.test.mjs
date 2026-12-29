import test from "node:test";
import assert from "node:assert";
import { summarizeDay } from "../src/utils/daySummary.js";
import { expiryReportRows, expiryReportTotals } from "../src/utils/expiryReport.js";

test("day summary counts only today's completed sales", () => {
  const now = new Date(2026, 11, 29, 15);
  const d = summarizeDay([
    { orderStatus: "completed", createdAt: new Date(2026, 11, 29, 10), totalPrice: 100, paymentMethod: "cash", products: [{ product: { name: "A" }, quantity: 2 }] },
    { orderStatus: "pending", createdAt: new Date(2026, 11, 29, 11), totalPrice: 50, paymentMethod: "cash", products: [] },
  ], now);
  assert.equal(d.salesCount, 1);
  assert.equal(d.cash, 100);
  assert.equal(d.unitsSold, 2);
});

test("expiry report flags expired and soon batches", () => {
  const now = new Date(2026, 11, 29, 15);
  const rows = expiryReportRows([
    { name: "Milk", price: 10, batches: [{ quantity: 5, expiryDate: "2026-12-20T12:00:00Z" }, { quantity: 3, expiryDate: "2027-01-10T12:00:00Z" }] },
  ], now);
  assert.equal(rows[0].status, "expired");
  assert.equal(rows[1].status, "expiring-soon");
  assert.equal(expiryReportTotals(rows).valueAtRisk, 80);
});
