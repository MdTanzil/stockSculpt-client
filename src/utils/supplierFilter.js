// Supplier list search: a supplier matches when the query appears in
// its name, contact person, email or phone (case-insensitive). An
// empty query matches everything.

export const filterSuppliers = (suppliers, query) => {
  const text = (query || "").trim().toLowerCase();
  if (!text) return suppliers || [];
  return (suppliers || []).filter((supplier) =>
    [supplier.name, supplier.contactPerson, supplier.email, supplier.phone]
      .some((field) => (field || "").toLowerCase().includes(text))
  );
};
