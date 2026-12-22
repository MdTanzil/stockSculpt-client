import jsPDF from "jspdf";
import "jspdf-autotable";
import formatDate from "./formatDate";

const BRAND = [11, 31, 53]; // #0b1f35 deep navy
const BODY_TEXT = [51, 65, 85];
const MUTED_TEXT = [100, 116, 139];
const LIGHT_ROW = [248, 250, 252];
const LINE = [226, 232, 240];

const formatMoney = (value) => `$${(Number(value) || 0).toFixed(2)}`;

const shortId = (id) => (id ? String(id).slice(-6).toUpperCase() : "—");

const capitalize = (value) => {
  const text = String(value || "draft");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// Builds the purchase order document (shared by the download and
// print flows), in the same style as the invoice PDF. The order must
// carry its populated supplier and item products (the purchase-order
// list endpoint already returns both).
const buildPurchaseOrderDoc = (order, shop) => {
  const pdf = new jsPDF();
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 14;
  const supplier = order.supplier || {};
  const orderDate = order.orderDate || order.createdAt;

  // --- Header band ---
  pdf.setFillColor(...BRAND);
  pdf.rect(0, 0, pageWidth, 34, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(22);
  pdf.text("PURCHASE ORDER", margin, 20);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.text(shop?.name || "StockSculpt", margin, 28);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.text(`PO #${shortId(order._id)}`, pageWidth - margin, 20, {
    align: "right",
  });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(`Date: ${formatDate(orderDate)}`, pageWidth - margin, 28, {
    align: "right",
  });

  // --- Details: buyer (left) / supplier (right) ---
  let leftY = 44;
  pdf.setTextColor(...MUTED_TEXT);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text("BUYER", margin, leftY);
  pdf.setTextColor(...BODY_TEXT);
  pdf.setFontSize(11);
  pdf.text(shop?.name || "StockSculpt", margin, leftY + 7);
  let leftEnd = leftY + 7;
  if (shop?.location) {
    pdf.setTextColor(...MUTED_TEXT);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.text(shop.location, margin, leftY + 13);
    leftEnd = leftY + 13;
  }

  pdf.setTextColor(...MUTED_TEXT);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text("SUPPLIER", pageWidth - margin, leftY, { align: "right" });
  pdf.setTextColor(...BODY_TEXT);
  pdf.setFontSize(11);
  pdf.text(supplier.name || "Unknown supplier", pageWidth - margin, leftY + 7, {
    align: "right",
  });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(...MUTED_TEXT);
  let rightY = leftY + 13;
  const supplierLines = [
    supplier.contactPerson,
    supplier.email,
    supplier.phone,
  ].filter(Boolean);
  for (const line of supplierLines) {
    pdf.text(String(line), pageWidth - margin, rightY, { align: "right" });
    rightY += 6;
  }
  if (supplier.address) {
    const addressLines = pdf.splitTextToSize(String(supplier.address), 85);
    for (const line of addressLines) {
      pdf.text(line, pageWidth - margin, rightY, { align: "right" });
      rightY += 6;
    }
  }
  const rightEnd = rightY - 6;

  // --- Order facts ---
  const metaY = Math.max(leftEnd, rightEnd) + 10;
  const metaParts = [
    `Status: ${capitalize(order.status)}`,
    `Order date: ${formatDate(orderDate)}`,
  ];
  if (order.receivedDate) {
    metaParts.push(`Received: ${formatDate(order.receivedDate)}`);
  }
  pdf.setTextColor(...BODY_TEXT);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(metaParts.join("   ·   "), margin, metaY);

  // --- Items table ---
  const items = order.items || [];
  const body =
    items.length > 0
      ? items.map((item) => [
          item.product?.name || "Deleted product",
          item.quantity,
          formatMoney(item.unitCost),
          formatMoney((Number(item.unitCost) || 0) * (Number(item.quantity) || 0)),
        ])
      : [["No items in this order", "", "", ""]];

  pdf.autoTable({
    startY: metaY + 6,
    head: [["Item", "Qty", "Unit Cost", "Amount"]],
    body,
    theme: "striped",
    headStyles: {
      fillColor: BRAND,
      textColor: 255,
      fontStyle: "bold",
      fontSize: 10,
      cellPadding: 4,
    },
    bodyStyles: {
      fontSize: 10,
      cellPadding: 4,
      textColor: BODY_TEXT,
    },
    alternateRowStyles: { fillColor: LIGHT_ROW },
    columnStyles: {
      0: { halign: "left" },
      1: { halign: "center", cellWidth: 20 },
      2: { halign: "right", cellWidth: 32 },
      3: { halign: "right", cellWidth: 32 },
    },
    margin: { left: margin, right: margin },
    tableLineColor: LINE,
    tableLineWidth: 0.1,
  });

  // --- Total ---
  const finalY = pdf.autoTable.previous.finalY;
  pdf.setDrawColor(...LINE);
  pdf.setLineWidth(0.5);
  pdf.line(pageWidth - margin - 70, finalY + 6, pageWidth - margin, finalY + 6);
  pdf.setTextColor(...BRAND);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);
  pdf.text(
    `Total cost: ${formatMoney(order.totalCost)}`,
    pageWidth - margin,
    finalY + 14,
    { align: "right" }
  );

  // --- Notes ---
  if (order.notes) {
    pdf.setTextColor(...MUTED_TEXT);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text("NOTES", margin, finalY + 24);
    pdf.setTextColor(...BODY_TEXT);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    const noteLines = pdf.splitTextToSize(
      String(order.notes),
      pageWidth - margin * 2
    );
    pdf.text(noteLines, margin, finalY + 30);
  }

  // --- Footer on every page ---
  const pageCount = pdf.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    pdf.setPage(i);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(...MUTED_TEXT);
    pdf.text(
      `Please quote PO #${shortId(order._id)} on your invoice.`,
      pageWidth / 2,
      285,
      { align: "center" }
    );
    pdf.text(
      `Generated with stockSculpt  |  Page ${i} of ${pageCount}`,
      pageWidth / 2,
      290,
      { align: "center" }
    );
  }

  return pdf;
};

// Download the purchase order as a PDF file.
const generatePurchaseOrderPDF = (order, shop) => {
  const pdf = buildPurchaseOrderDoc(order, shop);
  pdf.save(`purchase-order-${shortId(order._id)}.pdf`);
};

// Open the purchase order in a new tab so it can be printed from the
// browser's built-in PDF viewer (jsPDF cannot send a document to the
// printer directly).
export const openPurchaseOrderPDF = (order, shop) => {
  const pdf = buildPurchaseOrderDoc(order, shop);
  window.open(pdf.output("bloburl"), "_blank");
};

export default generatePurchaseOrderPDF;
