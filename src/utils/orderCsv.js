import exportCsv from "@/utils/exportCsv";

// Columns for the orders export, in order. The export is meant for
// accounting and backups, so dates are ISO (YYYY-MM-DD, sorts in a
// spreadsheet) and totals are plain numbers a spreadsheet can sum.
export const ORDER_CSV_HEADERS = [
  "Order",
  "Date",
  "Customer",
  "Phone",
  "Items",
  "Total ($)",
  "Status",
  "Payment Method",
  "Source",
  "Prepared By",
];

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

// The same short order number the orders table and invoices show.
const shortOrderNumber = (id) =>
  id ? `#${String(id).slice(-6).toUpperCase()}` : "";

// Local calendar date as YYYY-MM-DD (matches the date the table shows).
const isoDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;
};

// "Cotton T-Shirt x2; Wireless Earbuds x1" — semicolons keep the cell
// readable, and the CSV writer quotes it when a name contains a comma.
const itemsText = (order) =>
  (order.products || [])
    .map((item) => {
      const name = item.product?.name || "Unknown";
      const quantity = Number(item.quantity);
      return `${name} x${Number.isFinite(quantity) ? quantity : 1}`;
    })
    .join("; ");

// One CSV row for an order, in ORDER_CSV_HEADERS order.
export const orderCsvRow = (order = {}) => [
  shortOrderNumber(order._id),
  isoDate(order.createdAt),
  order.customerName || "",
  order.customerPhone || "",
  itemsText(order),
  (Number(order.totalPrice) || 0).toFixed(2),
  capitalize(order.orderStatus || "pending"),
  order.paymentMethod ? capitalize(order.paymentMethod) : "",
  order.source === "pos" ? "POS" : "Manual",
  order.createdBy?.name || order.createdBy?.email || "",
];

// Download the given orders (the ones currently shown after filters)
// as orders.csv.
export const downloadOrdersCsv = (orders) => {
  exportCsv("orders.csv", ORDER_CSV_HEADERS, (orders || []).map(orderCsvRow));
};
