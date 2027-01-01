import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useAxiosSecure from "@/hooks/useAxiosSecure";
import useShop from "@/hooks/useShop";
import imageUpload from "@/utility/imageUpload";
import ProductImportDialog from "@/components/ProductImportDialog";
import { isLowStock } from "@/utils/lowStock";
import {
  EXPIRY_SOON_DAYS,
  expiryDateOnly,
  expiryStatus,
  formBatches,
} from "@/utils/expiry";
import { duplicateFormValues } from "@/utils/duplicateProduct";
import { downloadProductsCsv } from "@/utils/productCsv";
import { printBarcodeLabels } from "@/utils/barcodeLabels";
import { effectivePrice } from "@/utils/productPrice";
import Checkbox from "@mui/material/Checkbox";
import Pagination from "@mui/material/Pagination";
import Box from "@mui/material/Box";
import { nextSort, sortProducts } from "@/utils/productSort";
import { Barcode, Download, Plus, Printer, Search, Trash2, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import ProductTable from "./ProductTable";

const ManageProduct = () => {
  const axiosSecure = useAxiosSecure();
  const [imageUrl, setImageUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  // Product waiting on delete confirmation (a MUI dialog, not
  // window.confirm — the confirm dialog must be clickable everywhere).
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [writeOffTarget, setWriteOffTarget] = useState(null);
  const [labelsOpen, setLabelsOpen] = useState(false);
  const [labelSelection, setLabelSelection] = useState({});
  const [labelCopies, setLabelCopies] = useState(1);
  const [page, setPage] = useState(1);
  const [editProduct, setEditProduct] = useState(null);
  // Product being duplicated: the dialog opens in add mode prefilled
  // from it, so saving creates a new product instead of updating.
  const [duplicateOf, setDuplicateOf] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  // Column sorting for the products table; key null = default order.
  const [sort, setSort] = useState({ key: null, direction: "asc" });
  const [lowStockOnly, setLowStockOnly] = useState(false);
  // "all" | "expiring-soon" (within EXPIRY_SOON_DAYS) | "expired".
  const [expiryFilter, setExpiryFilter] = useState("all");
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm();

  // react-hook-form's register ref must target the underlying <input>, so
  // split it off and pass it as inputRef (MUI forwards `ref` to the root).
  const { ref: nameRef, ...nameProps } = register("name", {
    required: "Product name is required",
  });
  // Description is optional — the server schema and CSV import both
  // allow products without one, so the form must not block saving
  // (editing or duplicating) a description-less product.
  const { ref: descriptionRef, ...descriptionProps } = register("description");
  const { ref: priceRef, ...priceProps } = register("price", {
    required: "Price is required",
  });
  // Optional sale price — must be below the regular price when set.
  const { ref: discountPriceRef, ...discountPriceProps } = register(
    "discountPrice",
    {
      validate: (value) => {
        if (value === "" || value == null) return true;
        const d = Number(value);
        const p = Number(watch("price"));
        if (!Number.isFinite(d) || d < 0) {
          return "Discount price must be 0 or more.";
        }
        if (Number.isFinite(p) && d >= p) {
          return "Discount price must be below the regular price.";
        }
        return true;
      },
    }
  );
  const { ref: stockRef, ...stockProps } = register("stock", {
    required: "Stock quantity is required",
  });
  // Optional per-product low-stock threshold — warn when stock falls
  // to this number. Empty means the default (5).
  const { ref: thresholdRef, ...thresholdProps } = register(
    "lowStockThreshold",
    {
      validate: (value) => {
        if (value === "" || value == null) return true;
        const t = Number(value);
        if (!Number.isInteger(t) || t < 0) {
          return "Threshold must be a whole number of 0 or more.";
        }
        return true;
      },
    }
  );
  const { ref: ratingRef, ...ratingProps } = register("rating", {
    required: "Product rating is required",
  });
  // Optional: a barcode lets the Scan page find this product.
  const { ref: barcodeRef, ...barcodeProps } = register("barcode");
  // Stock batches for expiry tracking: one row per carton/lot, each
  // with its own quantity and expiry date. Empty = no batch tracking
  // (the product behaves exactly as before). When rows exist, stock
  // is their total. Kept outside react-hook-form as plain state.
  const [batchRows, setBatchRows] = useState([]);
  const batchTotal = batchRows.reduce(
    (sum, row) => sum + (Number(row.quantity) || 0),
    0
  );
  const hasBatches = batchRows.some((row) => Number(row.quantity) > 0);

  const updateBatchRow = (index, field, value) => {
    const next = batchRows.map((row, i) =>
      i === index ? { ...row, [field]: value } : row
    );
    setBatchRows(next);
    // Keep the stock field showing the batch total while batches
    // drive it, so what the user sees is what will be saved.
    const total = next.reduce(
      (sum, row) => sum + (Number(row.quantity) || 0),
      0
    );
    if (next.some((row) => Number(row.quantity) > 0)) {
      setValue("stock", total);
    }
  };

  const handleCloseDialog = () => {
    setOpen(false);
    setEditProduct(null); // Reset editProduct when dialog is closed
    setDuplicateOf(null);
    setBatchRows([]);
    reset(); // Reset the form fields
    setImageUrl(""); // Clear uploaded image URL
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      const url = await imageUpload(file);
      setImageUrl(url);
    }
  };

  const {
    shop,
    products,
    refetch,
    isLoading: isProductLoading,
    canEdit,
    canDelete,
  } = useShop();

  // The shop's plan limit, from the plans collection (same lookup the
  // server does when it enforces the limit on product creation).
  const { data: plans = [], isLoading: plansLoading } = useQuery({
    queryKey: ["plans"],
    queryFn: async () => {
      const res = await axiosSecure.get("/plans");
      return res.data;
    },
  });
  const planLimit = plansLoading
    ? Infinity
    : plans.find((plan) => plan.name === shop?.planName)?.productLimit ??
      plans.find((plan) => plan.price === 0)?.productLimit ??
      3;
  const productCount = products?.length ?? 0;
  const atLimit = productCount >= planLimit;

  const categories = useMemo(
    () =>
      [...new Set((products || []).map((p) => p.category).filter(Boolean))].sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return (products || []).filter((product) => {
      if (query && !product.name?.toLowerCase().includes(query)) return false;
      if (categoryFilter !== "all" && product.category !== categoryFilter)
        return false;
      if (lowStockOnly && !isLowStock(product)) return false;
      if (
        expiryFilter !== "all" &&
        expiryStatus(product) !== expiryFilter
      )
        return false;
      return true;
    });
  }, [products, searchTerm, categoryFilter, lowStockOnly, expiryFilter]);

  // Sorting applies after filtering, so the table and the CSV export
  // (which downloads this same list) both follow the chosen order.
  const sortedProducts = useMemo(
    () => sortProducts(filteredProducts, sort.key, sort.direction),
    [filteredProducts, sort]
  );

  const handleSort = (key) => setSort((current) => nextSort(current, key));

  const hasActiveFilters =
    searchTerm.trim() !== "" ||
    categoryFilter !== "all" ||
    lowStockOnly ||
    expiryFilter !== "all";

  const clearFilters = () => {
    setSearchTerm("");
    setCategoryFilter("all");
    setLowStockOnly(false);
    setExpiryFilter("all");
  };

  const onSubmit = async (data) => {
    // Validate batch rows before saving: whole quantities, real
    // dates. A past expiry date is allowed — already-expired stock
    // is exactly what the expired badge exists to surface.
    const batches = [];
    for (const row of batchRows) {
      const quantity = Number(row.quantity);
      if (row.quantity === "" || quantity === 0) continue;
      if (!Number.isInteger(quantity) || quantity < 0) {
        toast.error("Each batch quantity must be a whole number.");
        return;
      }
      if (row.expiryDate && !expiryDateOnly(row.expiryDate)) {
        toast.error("Each batch expiry date must be a valid date.");
        return;
      }
      batches.push({
        quantity,
        ...(row.expiryDate ? { expiryDate: row.expiryDate } : {}),
      });
    }
    setIsLoading(true);
    try {
      const payload = {
        ...data,
        price: Number(data.price),
        // An empty discount price clears the discount (the server
        // $unsets it on update and omits it on create).
        discountPrice:
          data.discountPrice === "" || data.discountPrice == null
            ? ""
            : Number(data.discountPrice),
        // With batches, stock is the batch total (the server also
        // enforces this); without, the typed stock figure rules.
        stock: batches.length > 0 ? batchTotal : Number(data.stock),
        batches,
        // An empty threshold goes back to the default (5) — same
        // empty-means-clear rule as the discount price.
        lowStockThreshold:
          data.lowStockThreshold === "" || data.lowStockThreshold == null
            ? ""
            : Number(data.lowStockThreshold),
        image: imageUrl,
        rating: Number(data.rating),
      };

      let response;
      if (editProduct) {
        response = await axiosSecure.put(
          `/products/${editProduct._id}`,
          payload
        );
      } else {
        response = await axiosSecure.post(`/products`, payload);
      }

      if (response.status === 200 || response.status === 201) {
        toast.success(
          `Product ${
            editProduct ? "updated" : duplicateOf ? "duplicated" : "added"
          } successfully!`
        );
        refetch();
        reset();
        setImageUrl("");
        setOpen(false);
        setEditProduct(null);
        setDuplicateOf(null);
        setBatchRows([]);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.error ||
          "Failed to save product. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (product) => {
    setEditProduct(product);
    setDuplicateOf(null);
    setValue("name", product.name);
    setValue("description", product.description);
    setValue("price", product.price);
    setValue("discountPrice", product.discountPrice ?? "");
    setValue("costPrice", product.costPrice ?? "");
    setValue("stock", product.stock);
    setValue("lowStockThreshold", product.lowStockThreshold ?? "");
    setValue("category", product.category);
    setValue("rating", product.rating);
    setValue("barcode", product.barcode || "");
    setBatchRows(formBatches(product));
    setImageUrl(product.image);
    setOpen(true);
  };

  const handleDuplicate = (product) => {
    setEditProduct(null);
    setDuplicateOf(product);
    const values = duplicateFormValues(product);
    Object.entries(values).forEach(([field, value]) =>
      setValue(field, value)
    );
    // Batches carry over like the rest of the stock details (only
    // the barcode stays blank — it is unique per shop).
    setBatchRows(formBatches(product));
    setImageUrl(product.image || "");
    setOpen(true);
  };


  const expiredInfo = (product) => {
    if (!product) return { units: 0, batches: 0, value: 0 };
    const today = new Date();
    const todayOnly = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const expired = (product.batches || []).filter((batch) => {
      const day = expiryDateOnly(batch.expiryDate);
      return day && day < todayOnly && Number(batch.quantity) > 0;
    });
    const units = expired.reduce((sum, b) => sum + (Number(b.quantity) || 0), 0);
    return {
      units,
      batches: expired.length,
      value: Math.round(units * effectivePrice(product) * 100) / 100,
    };
  };

  const handleWriteOff = async () => {
    if (!writeOffTarget) return;
    try {
      const res = await axiosSecure.post(
        `/products/${writeOffTarget._id}/write-off-expired`
      );
      toast.success(res.data.message || "Expired stock written off.");
      setWriteOffTarget(null);
      refetch();
    } catch (error) {
      toast.error(
        error.response?.data?.error || "Could not write off expired stock."
      );
    }
  };

  const barcodeProducts = (products || []).filter((p) => p.barcode);
  const openLabels = () => {
    setLabelSelection(
      Object.fromEntries(barcodeProducts.map((p) => [p._id, true]))
    );
    setLabelCopies(1);
    setLabelsOpen(true);
  };
  const printLabels = () => {
    const chosen = barcodeProducts.filter((p) => labelSelection[p._id]);
    if (chosen.length === 0) {
      toast.error("Select at least one product.");
      return;
    }
    const ok = printBarcodeLabels(
      chosen.map((p) => ({
        name: p.name,
        price: effectivePrice(p),
        barcode: p.barcode,
        copies: labelCopies,
      })),
      shop?.shopName || shop?.name
    );
    if (!ok) toast.error("Allow popups to print labels.");
    else setLabelsOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await axiosSecure.delete(`/products/${deleteTarget._id}`);
      toast.success("Product deleted successfully!");
      refetch();
    } catch (error) {
      toast.error("Failed to delete product.");
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div>
      <Typography variant="h4" align="center" fontWeight={700} color="primary.main">
        Manage Your Product
      </Typography>
      {plans.length > 0 && (
        <Typography variant="body2" align="center" color="text.secondary" sx={{ mt: 0.5 }}>
          {productCount} of {planLimit} products used
          {shop?.planName ? ` — ${shop.planName} plan` : ""}
        </Typography>
      )}
      {atLimit && (
        <Alert
          severity="warning"
          sx={{ mt: 2, mx: "auto", maxWidth: 640 }}
          action={
            <Button component={Link} to="/subscription" color="inherit" size="small">
              View plans
            </Button>
          }
        >
          Your {shop?.planName || "Free"} plan allows up to {planLimit}{" "}
          products. Remove some products or upgrade to add more — your
          existing products stay exactly as they are.
        </Alert>
      )}
      <div>
        {canEdit ? (
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              onClick={() => {
                setBatchRows([]);
                setOpen(true);
              }}
              disabled={atLimit}
              endIcon={<Plus className="h-4 w-4" />}
            >
              {editProduct ? "Edit Product" : "Add Product"}
            </Button>
            <Button
              variant="outlined"
              onClick={() => setImportOpen(true)}
              disabled={atLimit}
              startIcon={<Upload className="h-4 w-4" />}
            >
              Import CSV
            </Button>
            <Button
              variant="outlined"
              onClick={() => downloadProductsCsv(sortedProducts)}
              startIcon={<Download className="h-4 w-4" />}
            >
              Export CSV
            </Button>
            <Button
              variant="outlined"
              onClick={openLabels}
              startIcon={<Barcode className="h-4 w-4" />}
            >
              Print labels
            </Button>
          </Stack>
        ) : null}
        <ProductImportDialog
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onImported={refetch}
          remaining={Math.max(0, planLimit - productCount)}
        />
        <Dialog open={open} onClose={handleCloseDialog} fullWidth maxWidth="sm">
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogTitle>
              {editProduct
                ? "Edit Product"
                : duplicateOf
                  ? "Duplicate Product"
                  : "Add Product"}
            </DialogTitle>
            <DialogContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {editProduct
                  ? "Edit your product details"
                  : duplicateOf
                    ? `Based on "${duplicateOf.name}" — review the details, then save it as a new product. The barcode is left blank because each barcode can be used once per shop.`
                    : "Add your new product to your shop"}
              </Typography>
              <Stack spacing={2} sx={{ pt: 1 }}>
                <TextField
                  id="name"
                  label="Product Name"
                  fullWidth
                  inputRef={nameRef}
                  {...nameProps}
                  error={!!errors.name}
                  helperText={errors.name?.message}
                />
                <div className="grid gap-2">
                  <Typography variant="body2" fontWeight={500}>
                    Upload Image
                  </Typography>
                  <input
                    type="file"
                    id="image"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="border p-2 rounded"
                  />
                  {imageUrl && (
                    <Typography variant="body2" color="success.main">
                      Image uploaded successfully!
                    </Typography>
                  )}
                </div>
                <TextField
                  id="description"
                  label="Description (optional)"
                  fullWidth
                  inputRef={descriptionRef}
                  {...descriptionProps}
                  error={!!errors.description}
                  helperText={errors.description?.message}
                />
                <TextField
                  id="price"
                  label="Price ($)"
                  type="number"
                  fullWidth
                  inputRef={priceRef}
                  {...priceProps}
                  error={!!errors.price}
                  helperText={errors.price?.message}
                />
                <TextField
                  id="discountPrice"
                  label="Discount price ($) (optional)"
                  type="number"
                  fullWidth
                  inputRef={discountPriceRef}
                  {...discountPriceProps}
                  error={!!errors.discountPrice}
                  helperText={
                    errors.discountPrice?.message ||
                    "Lower than the regular price to put this product on sale. Leave empty for no discount."
                  }
                />
                <TextField
                  id="costPrice"
                  label="Cost price (optional)"
                  type="number"
                  fullWidth
                  {...register("costPrice")}
                  helperText="What you pay per unit — used for margin and profit reports."
                  slotProps={{ htmlInput: { min: 0, step: "0.01" } }}
                />
                <TextField
                  id="stock"
                  label="Stock Quantity"
                  type="number"
                  fullWidth
                  inputRef={stockRef}
                  {...stockProps}
                  disabled={hasBatches}
                  error={!!errors.stock}
                  helperText={
                    errors.stock?.message ||
                    (hasBatches
                      ? `Total of the batches below (${batchTotal}). Remove all batches to type stock directly.`
                      : undefined)
                  }
                />
                <TextField
                  id="lowStockThreshold"
                  label="Low stock threshold (optional)"
                  type="number"
                  fullWidth
                  inputRef={thresholdRef}
                  {...thresholdProps}
                  error={!!errors.lowStockThreshold}
                  helperText={
                    errors.lowStockThreshold?.message ||
                    "Warn when stock falls to this number. Leave empty for the default (5)."
                  }
                />
                <FormControl fullWidth>
                  <InputLabel id="category-label">Category</InputLabel>
                  <Select
                    labelId="category-label"
                    id="category"
                    label="Category"
                    value={watch("category") || ""}
                    onChange={(e) => setValue("category", e.target.value)}
                  >
                    <MenuItem value="Electronics">Electronics</MenuItem>
                    <MenuItem value="Clothing">Clothing</MenuItem>
                    <MenuItem value="Accessories">Accessories</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  id="rating"
                  label="Rating"
                  type="number"
                  fullWidth
                  inputRef={ratingRef}
                  {...ratingProps}
                  error={!!errors.rating}
                  helperText={errors.rating?.message}
                />
                <TextField
                  id="barcode"
                  label="Barcode (optional)"
                  fullWidth
                  inputRef={barcodeRef}
                  {...barcodeProps}
                  helperText="Scan this code on the Scan page to find the product. Each barcode can be used once per shop."
                />
                <div>
                  <Typography variant="body2" fontWeight={500}>
                    Stock batches (optional)
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Different cartons can have different expiry dates —
                    add one row per batch. Sales deduct the earliest
                    expiry first. Leave empty if this product does not
                    expire.
                  </Typography>
                  <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                    {batchRows.map((row, index) => (
                      <Stack
                        key={index}
                        direction="row"
                        spacing={1}
                        alignItems="flex-start"
                      >
                        <TextField
                          label="Quantity"
                          type="number"
                          size="small"
                          value={row.quantity}
                          onChange={(e) =>
                            updateBatchRow(index, "quantity", e.target.value)
                          }
                          sx={{ width: 120 }}
                          aria-label={`Batch ${index + 1} quantity`}
                        />
                        <TextField
                          label="Expiry date"
                          type="date"
                          size="small"
                          value={row.expiryDate}
                          onChange={(e) =>
                            updateBatchRow(
                              index,
                              "expiryDate",
                              e.target.value
                            )
                          }
                          slotProps={{ inputLabel: { shrink: true } }}
                          sx={{ flex: 1 }}
                          aria-label={`Batch ${index + 1} expiry date`}
                        />
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() =>
                            setBatchRows(
                              batchRows.filter((_, i) => i !== index)
                            )
                          }
                          aria-label={`Remove batch ${index + 1}`}
                          sx={{ mt: 0.5 }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </IconButton>
                      </Stack>
                    ))}
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<Plus className="h-4 w-4" />}
                      onClick={() =>
                        setBatchRows([
                          ...batchRows,
                          { quantity: "", expiryDate: "" },
                        ])
                      }
                      sx={{ alignSelf: "flex-start" }}
                    >
                      Add batch
                    </Button>
                  </Stack>
                </div>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button type="button" variant="outlined" onClick={handleCloseDialog}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={isLoading}>
                {isLoading
                  ? "Saving..."
                  : duplicateOf
                    ? "Save copy"
                    : "Save Product"}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
        <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Delete product?</DialogTitle>
          <DialogContent>
            <DialogContentText>
              {deleteTarget?.name} will be permanently deleted.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button variant="outlined" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="contained" color="error" onClick={handleDelete}>
              Delete
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog open={!!writeOffTarget} onClose={() => setWriteOffTarget(null)}>
          <DialogTitle>Write off expired stock?</DialogTitle>
          <DialogContent>
            <DialogContentText>
              {writeOffTarget?.name}: {expiredInfo(writeOffTarget).units} expired
              units from {expiredInfo(writeOffTarget).batches} batch
              {expiredInfo(writeOffTarget).batches === 1 ? "" : "es"} (
              ${expiredInfo(writeOffTarget).value.toFixed(2)}) will be removed
              from stock. This cannot be undone, and it is recorded in the
              activity log.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button variant="outlined" onClick={() => setWriteOffTarget(null)}>
              Cancel
            </Button>
            <Button variant="contained" color="error" onClick={handleWriteOff}>
              Write off expired
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog open={labelsOpen} onClose={() => setLabelsOpen(false)} fullWidth maxWidth="sm">
          <DialogTitle>Print barcode labels</DialogTitle>
          <DialogContent>
            {barcodeProducts.length === 0 ? (
              <DialogContentText>
                No products have a barcode yet. Add a barcode to a product
                first, then print its label here.
              </DialogContentText>
            ) : (
              <>
                <DialogContentText sx={{ mb: 1 }}>
                  Choose products and copies per label. Labels print on a
                  sheet with name, price and a scannable barcode.
                </DialogContentText>
                <Stack spacing={0.5} sx={{ maxHeight: 320, overflowY: "auto" }}>
                  {barcodeProducts.map((product) => (
                    <FormControlLabel
                      key={product._id}
                      control={
                        <Checkbox
                          checked={!!labelSelection[product._id]}
                          onChange={(e) =>
                            setLabelSelection((prev) => ({
                              ...prev,
                              [product._id]: e.target.checked,
                            }))
                          }
                        />
                      }
                      label={`${product.name} — ${product.barcode} — $${effectivePrice(product).toFixed(2)}`}
                    />
                  ))}
                </Stack>
                <TextField
                  label="Copies per label"
                  type="number"
                  size="small"
                  value={labelCopies}
                  onChange={(e) =>
                    setLabelCopies(Math.max(1, Math.min(100, Number(e.target.value) || 1)))
                  }
                  sx={{ mt: 2, width: 180 }}
                  slotProps={{ htmlInput: { min: 1, max: 100 } }}
                />
              </>
            )}
          </DialogContent>
          <DialogActions>
            <Button variant="outlined" onClick={() => setLabelsOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="contained"
              startIcon={<Printer className="h-4 w-4" />}
              onClick={printLabels}
              disabled={barcodeProducts.length === 0}
            >
              Print labels
            </Button>
          </DialogActions>
        </Dialog>
      </div>
      <div className="p-2 mt-4">
        {isProductLoading ? (
          <Typography variant="body1" align="center" color="text.secondary">
            Loading products...
          </Typography>
        ) : (
          <>
            <Paper
              variant="outlined"
              sx={{
                mb: 2,
                p: 1.5,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 1.5,
              }}
            >
              <TextField
                placeholder="Search products by name..."
                size="small"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search products by name"
                sx={{ minWidth: 200, flex: 1 }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search className="h-4 w-4" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel id="category-filter-label">Category</InputLabel>
                <Select
                  labelId="category-filter-label"
                  label="Category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                >
                  <MenuItem value="all">All categories</MenuItem>
                  {categories.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControlLabel
                control={
                  <Switch
                    id="low-stock-only"
                    checked={lowStockOnly}
                    onChange={(e) => setLowStockOnly(e.target.checked)}
                  />
                }
                label="Low stock only"
              />
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel id="expiry-filter-label">Expiry</InputLabel>
                <Select
                  labelId="expiry-filter-label"
                  label="Expiry"
                  value={expiryFilter}
                  onChange={(e) => setExpiryFilter(e.target.value)}
                  aria-label="Filter by expiry"
                >
                  <MenuItem value="all">All expiry</MenuItem>
                  <MenuItem value="expiring-soon">
                    Expiring within {EXPIRY_SOON_DAYS} days
                  </MenuItem>
                  <MenuItem value="expired">Expired</MenuItem>
                </Select>
              </FormControl>
              {hasActiveFilters && (
                <Button variant="text" size="small" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </Paper>
            <ProductTable
              products={sortedProducts.slice((page - 1) * 25, page * 25)}
              sortKey={sort.key}
              sortDirection={sort.direction}
              onSort={handleSort}
              totalCount={products?.length ?? 0}
              hasActiveFilters={hasActiveFilters}
              onClearFilters={clearFilters}
              onEdit={handleEdit}
              onDuplicate={handleDuplicate}
              atLimit={atLimit}
              onDelete={(productId) =>
                setDeleteTarget(
                  products.find((product) => product._id === productId) ||
                    null
                )
              }
              canEdit={canEdit}
              canDelete={canDelete}
              onWriteOffExpired={setWriteOffTarget}
            />
            {sortedProducts.length > 25 && (
              <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
                <Pagination
                  count={Math.ceil(sortedProducts.length / 25)}
                  page={Math.min(page, Math.ceil(sortedProducts.length / 25))}
                  onChange={(_, value) => setPage(value)}
                />
              </Box>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ManageProduct;
