// Form values for duplicating a product: everything carries over from
// the original except the barcode, which is unique per shop and must
// stay blank for the copy. The name gets a " (Copy)" suffix so the
// new product is easy to spot in the table before it is renamed.

export const duplicateName = (name = "") => `${name} (Copy)`;

export const duplicateFormValues = (product = {}) => ({
  name: duplicateName(product.name || ""),
  description: product.description || "",
  price: product.price ?? "",
  discountPrice: product.discountPrice ?? "",
  stock: product.stock ?? "",
  lowStockThreshold: product.lowStockThreshold ?? "",
  category: product.category || "",
  rating: product.rating ?? "",
  barcode: "",
});
