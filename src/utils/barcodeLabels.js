// Printable barcode label sheet: one label per copy with product
// name, price and a scannable CODE128 barcode (JsBarcode), laid out
// in a grid in a print window. Staff stick the labels on shelf or
// product and scan them at the POS / Scan page, where the code is
// matched exactly against the product's barcode field.

import JsBarcode from "jsbarcode";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// SVG markup for one barcode, or "" when the code cannot be encoded.
export const barcodeSvg = (code) => {
  try {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    JsBarcode(svg, String(code), {
      format: "CODE128",
      width: 1.6,
      height: 44,
      displayValue: true,
      fontSize: 12,
      margin: 4,
    });
    return new XMLSerializer().serializeToString(svg);
  } catch {
    return "";
  }
};

// labels: [{ name, price, barcode, copies }]
export const printBarcodeLabels = (labels, shopName) => {
  const cells = [];
  for (const label of labels) {
    const copies = Math.max(1, Math.min(100, Number(label.copies) || 1));
    const svg = barcodeSvg(label.barcode);
    for (let i = 0; i < copies; i += 1) {
      cells.push(`<div class="label">
        <div class="shop">${escapeHtml(shopName || "StockSculpt")}</div>
        <div class="name">${escapeHtml(label.name)}</div>
        <div class="price">$${(Number(label.price) || 0).toFixed(2)}</div>
        ${svg || `<div class="code">${escapeHtml(label.barcode)}</div>`}
      </div>`);
    }
  }
  const win = window.open("", "_blank");
  if (!win) return false;
  win.document.write(`<!doctype html><html><head><title>Barcode labels</title>
    <style>
      body{font-family:Arial,sans-serif;margin:12mm}
      .sheet{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm}
      .label{border:1px dashed #cbd5e1;border-radius:4mm;padding:4mm 3mm;text-align:center;page-break-inside:avoid}
      .shop{font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:.08em}
      .name{font-size:14px;font-weight:700;margin:2px 0}
      .price{font-size:14px;margin-bottom:2px}
      .label svg{max-width:100%}
      .code{font-family:monospace;font-size:13px}
      @media print{.label{border-color:#e2e8f0}}
    </style></head><body>
    <div class="sheet">${cells.join("")}</div>
    <script>window.onload=()=>window.print()</script>
    </body></html>`);
  win.document.close();
  return true;
};
