import exportCsv from "@/utils/exportCsv";

// Columns for the suppliers export, in order — the same fields the
// suppliers table shows.
export const SUPPLIER_CSV_HEADERS = [
  "Name",
  "Contact Person",
  "Email",
  "Phone",
  "Address",
];

// One CSV row for a supplier, in SUPPLIER_CSV_HEADERS order.
export const supplierCsvRow = (supplier = {}) => [
  supplier.name || "",
  supplier.contactPerson || "",
  supplier.email || "",
  supplier.phone || "",
  supplier.address || "",
];

// Download the given suppliers (the ones currently shown after
// search) as suppliers.csv.
export const downloadSuppliersCsv = (suppliers) => {
  exportCsv(
    "suppliers.csv",
    SUPPLIER_CSV_HEADERS,
    (suppliers || []).map(supplierCsvRow)
  );
};
