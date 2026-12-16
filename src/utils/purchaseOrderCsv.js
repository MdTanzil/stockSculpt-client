import exportCsv from "@/utils/exportCsv";

// Columns for the purchase orders export, in order. Like the orders
// export, dates are ISO (YYYY-MM-DD, sorts in a spreadsheet) and the
// total is a plain number a spreadsheet can sum.
export const PURCHASE_ORDER_CSV_HEADERS = [
  "PO",
  "Date",
  "Supplier",
  "Items",
  "Total Cost ($)",
  "Status",
  "Received Date",
  "Notes",
];

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

// The same short PO number the table and the PO PDF show.
const shortPoNumber = (id) =>
  id ? `#${String(id).slice(-6).toUpperCase()}` : "";

// Local calendar date as YYYY-MM-DD (matches the date the table shows).
const isoDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;
};

// "Cotton T-Shirt x10 @ $12.00; Wireless Earbuds x5 @ $30.00" — the
// same item detail the table lists, semicolon-separated so the cell
// stays readable (the CSV writer quotes it when a name has a comma).
const itemsText = (order) =>
  (order.items || [])
    .map((item) => {
      const name = item.product?.name || "Unknown";
      const quantity = Number(item.quantity);
      const unitCost = (Number(item.unitCost) || 0).toFixed(2);
      return `${name} x${Number.isFinite(quantity) ? quantity : 1} @ $${unitCost}`;
    })
    .join("; ");

// One CSV row for a purchase order, in PURCHASE_ORDER_CSV_HEADERS order.
export const purchaseOrderCsvRow = (order = {}) => [
  shortPoNumber(order._id),
  isoDate(order.createdAt),
  order.supplier?.name || "Unknown Supplier",
  itemsText(order),
  (Number(order.totalCost) || 0).toFixed(2),
  capitalize(order.status || "draft"),
  isoDate(order.receivedDate),
  order.notes || "",
];

// Download the given purchase orders (the ones currently shown after
// search/status filters) as purchase-orders.csv.
export const downloadPurchaseOrdersCsv = (orders) => {
  exportCsv(
    "purchase-orders.csv",
    PURCHASE_ORDER_CSV_HEADERS,
    (orders || []).map(purchaseOrderCsvRow)
  );
};
