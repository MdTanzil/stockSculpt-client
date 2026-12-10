// Purchase order list search + status filter. The query matches the
// PO number (the short "#XXXXXX" form shown in the table, with or
// without the "#", or any part of the full id), the supplier name, or
// any item's product name — case-insensitive. Status "all" (or empty)
// keeps every status.

const matchesQuery = (order, text) => {
  if (!text) return true;
  const id = String(order._id || "").toLowerCase();
  const shortNumber = id.slice(-6);
  if (id.includes(text) || shortNumber.includes(text.replace(/^#/, ""))) {
    return true;
  }
  if ((order.supplier?.name || "").toLowerCase().includes(text)) {
    return true;
  }
  return (order.items || []).some((item) =>
    (item.product?.name || "").toLowerCase().includes(text)
  );
};

export const filterPurchaseOrders = (orders, query, status) => {
  const text = (query || "").trim().toLowerCase();
  return (orders || []).filter((order) => {
    if (status && status !== "all" && order.status !== status) return false;
    return matchesQuery(order, text);
  });
};
