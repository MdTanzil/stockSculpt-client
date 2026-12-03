import { lowStockThreshold } from "@/utils/lowStock";

// How many to order so stock lands at twice the product's low-stock
// level — enough headroom that it does not warn again straight away.
// A threshold of 0 (warn only when out) targets 5 instead.
export const suggestedRestockQuantity = (product) => {
  const threshold = lowStockThreshold(product);
  const target = threshold > 0 ? threshold * 2 : 5;
  return Math.max(target - (Number(product?.stock) || 0), 1);
};

// The unit cost from the shop's most recent purchase of each product,
// as a Map of productId -> { unitCost, supplierId }. Received orders
// count first (a draft is only a plan); canceled orders never count.
// Used to prefill the restock dialog so prices do not have to be
// typed from memory.
export const lastPurchaseCosts = (purchaseOrders) => {
  const costs = new Map();
  const usable = (purchaseOrders || []).filter(
    (order) => order.status !== "canceled"
  );
  const byRecency = [...usable].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  // Received first, then the rest — each pass newest to oldest, and
  // the first cost seen for a product wins.
  for (const pass of [
    byRecency.filter((order) => order.status === "received"),
    byRecency,
  ]) {
    for (const order of pass) {
      for (const item of order.items || []) {
        const productId = item.product?._id || item.product;
        if (!productId || costs.has(String(productId))) continue;
        const unitCost = Number(item.unitCost);
        if (!Number.isFinite(unitCost)) continue;
        costs.set(String(productId), {
          unitCost,
          supplierId: String(order.supplier?._id || order.supplier || ""),
        });
      }
    }
  }
  return costs;
};
