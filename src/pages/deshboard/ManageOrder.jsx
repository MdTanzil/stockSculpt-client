import Autocomplete from "@mui/material/Autocomplete";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import FormHelperText from "@mui/material/FormHelperText";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Pagination from "@mui/material/Pagination";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useAxiosSecure from "@/hooks/useAxiosSecure";
import useShop from "@/hooks/useShop";
import { downloadOrdersCsv } from "@/utils/orderCsv";
import { filterOrdersByDateRange } from "@/utils/orderDateRange";
import { effectivePrice, hasDiscount } from "@/utils/productPrice";
import { Download, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import OrderTable from "./OrderTable";

const ManageOrder = () => {
  const {
    products,
    refetch,
    orderRefetch,
    orders,
    orderLoading,
    canEdit,
    canDelete,
  } = useShop();
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  // Filters for the orders table — separate from the dialog's product
  // search above, which reuses the name `searchTerm`. The Customers
  // page links here with ?customer=<name or phone>, which prefills
  // the search so that customer's orders show straight away.
  const [searchParams] = useSearchParams();
  const [orderSearchTerm, setOrderSearchTerm] = useState(
    () => searchParams.get("customer") || ""
  );
  const [statusFilter, setStatusFilter] = useState("all");
  // Date-range filter (YYYY-MM-DD from the date inputs; "" = no limit).
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedProducts, setSelectedProducts] = useState([]);
  // Order waiting on delete confirmation (a MUI dialog, not
  // window.confirm — the confirm dialog must be clickable everywhere).
  const [deleteTarget, setDeleteTarget] = useState(null);
  const axiosSecure = useAxiosSecure();
  const [selectedOrder, setSelectedOrder] = useState(null);
  const {
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm();

  // Add selected product to the form
  const handleSelectProduct = (product) => {
    if (!selectedProducts.find((p) => p._id === product._id)) {
      setSelectedProducts([...selectedProducts, { ...product, quantity: 1 }]);
    }
    setSearchTerm(""); // Clear search after selecting
  };

  // Handle quantity change
  const handleQuantityChange = (productId, quantity) => {
    setSelectedProducts(
      selectedProducts.map((p) =>
        p._id === productId ? { ...p, quantity: Number(quantity) } : p
      )
    );
  };

  // Calculate total price (discounted products sell at the discount price)
  const totalPrice = selectedProducts.reduce(
    (sum, product) => sum + effectivePrice(product) * product.quantity,
    0
  );

  // Get the selected value
  const selectedStatus = watch("orderStatus");
  // Customer details — optional, recorded on the order.
  const customerName = watch("customerName");
  const customerPhone = watch("customerPhone");

  const handleCloseDialog = () => {
    setOpen(false);
    reset(); // Reset the form fields
    setSelectedProducts([]);
    setSelectedOrder(null);
    setSearchTerm("");
  };

  // Filter the orders table by search text (order number, product
  // name, customer name or customer phone), by status and by date
  // range — same pattern as the product filters. The CSV export uses
  // this same list, so it respects every filter including the dates.
  const filteredOrders = useMemo(() => {
    const query = orderSearchTerm.trim().toLowerCase().replace(/^#/, "");
    const searched = (orders || []).filter((order) => {
      if (statusFilter !== "all" && order.orderStatus !== statusFilter)
        return false;
      if (!query) return true;
      // The displayed order number (#XXXXXX) is the last 6 chars of the
      // Mongo _id, so matching the full _id covers both forms.
      if (String(order._id || "").toLowerCase().includes(query)) return true;
      if ((order.customerName || "").toLowerCase().includes(query))
        return true;
      if ((order.customerPhone || "").toLowerCase().includes(query))
        return true;
      return (order.products || []).some((item) =>
        (item.product?.name || "").toLowerCase().includes(query)
      );
    });
    return filterOrdersByDateRange(searched, fromDate, toDate);
  }, [orders, orderSearchTerm, statusFilter, fromDate, toDate]);

  const hasActiveFilters =
    orderSearchTerm.trim() !== "" ||
    statusFilter !== "all" ||
    fromDate !== "" ||
    toDate !== "";

  const clearFilters = () => {
    setOrderSearchTerm("");
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
  };

  // Change an order's status inline from the orders table. Cancelling
  // restores the stock and un-cancelling takes it again, so the stock
  // list is refetched too — and a failed change (e.g. not enough stock
  // left to un-cancel) shows the server's reason, not a generic error.
  const handleStatusChange = async (orderId, orderStatus) => {
    try {
      await axiosSecure.put(`/order/${orderId}`, { orderStatus });
      toast.success("Order status updated.");
      orderRefetch();
      refetch();
    } catch (error) {
      toast.error(
        error.response?.data?.error || "Failed to update order status."
      );
    }
  };

  const onSubmit = async () => {
    if (selectedProducts.length === 0) {
      toast.error("Please select at least one product for the order.");
      return;
    }
    setIsLoading(true);
    try {
      const payload = {
        products: selectedProducts.map((p) => ({
          product: p._id,
          quantity: p.quantity,
        })),
        orderStatus: selectedStatus || "pending",
        totalPrice,
        customerName: (customerName || "").trim(),
        customerPhone: (customerPhone || "").trim(),
      };

      if (selectedOrder) {
        // If editing, update order
        await axiosSecure.put(`/order/${selectedOrder._id}`, payload);
        toast.success("Order updated successfully!");
      } else {
        // If new order, create
        await axiosSecure.post(`/order`, payload);
        toast.success("Order added successfully!");
      }

      reset();
      setSelectedProducts([]);
      setSelectedOrder(null);
      setOpen(false);
      orderRefetch();
      // Saving an order moves stock — refresh the product list so the
      // picker shows the new quantities.
      refetch();
    } catch (error) {
      console.error(error);
      // The server explains stock failures ("Not enough stock for X
      // (only N left)") — show that instead of a generic message.
      toast.error(error.response?.data?.error || "Failed to save order.");
    } finally {
      setIsLoading(false);
    }
  };

  // Delete an order
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await axiosSecure.delete(`/order/${deleteTarget._id}`);
      orderRefetch();
      // Deleting an order gives its stock back — refresh the list.
      refetch();
      toast.success("Order deleted successfully.");
    } catch (error) {
      toast.error("Failed to delete order.");
    } finally {
      setDeleteTarget(null);
    }
  };

  // The order number shown in the table: the last 6 characters of the
  // id, uppercase, with a # in front.
  const orderNumber = (order) =>
    order ? `#${String(order._id).slice(-6).toUpperCase()}` : "—";

  // Edit an order — populate the form directly instead of relying on
  // an effect: the old effect only re-ran when selectedOrder changed
  // identity, so editing the same order twice did nothing, and a
  // cancelled edit left stale state behind.
  const handleEdit = (order) => {
    setSelectedOrder(order);
    setSelectedProducts(
      (order.products || [])
        .filter((p) => p.product)
        .map((p) => ({
          _id: p.product._id,
          name: p.product.name,
          price: p.product.price,
          discountPrice: p.product.discountPrice,
          stock: p.product.stock,
          quantity: p.quantity,
        }))
    );
    setValue("orderStatus", order.orderStatus);
    setValue("customerName", order.customerName || "");
    setValue("customerPhone", order.customerPhone || "");
    setSearchTerm("");
    setOpen(true);
  };
  return (
    <div>
      <Typography variant="h4" align="center" fontWeight={700} color="primary.main">
        Manage Your Orders
      </Typography>

      {canEdit ? (
        <Button
          variant="contained"
          onClick={() => {
            setSelectedOrder(null);
            setSearchTerm("");
            setOpen(true);
          }}
          endIcon={<Plus className="h-4 w-4" />}
        >
          Add Order
        </Button>
      ) : null}
      <Dialog open={open} onClose={handleCloseDialog} fullWidth maxWidth="sm">
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>
            {selectedOrder ? "Edit Order" : "Create a New Order"}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {/* Search Product — Autocomplete renders its dropdown in a
                  portal, so the dialog never resizes or jumps while
                  typing (the old in-flow results list did). */}
              <Autocomplete
                options={products}
                getOptionLabel={(product) => {
                  const price = hasDiscount(product)
                    ? `$${effectivePrice(product)} (was $${product.price})`
                    : `$${product.price}`;
                  // Show what is on hand — the server refuses an order
                  // for more than the stock, so the picker should not
                  // invite one.
                  return `${product.name} - ${price} (${product.stock} in stock)`;
                }}
                isOptionEqualToValue={(option, value) =>
                  option._id === value._id
                }
                value={null}
                inputValue={searchTerm}
                onInputChange={(event, value) => setSearchTerm(value)}
                onChange={(event, value) => {
                  if (value) handleSelectProduct(value);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search Product"
                    placeholder="Search for a product..."
                    fullWidth
                  />
                )}
              />

              {/* Selected Products List */}
              {selectedProducts.length > 0 && (
                <div className="grid gap-2">
                  <Typography variant="body2" fontWeight={500}>
                    Selected Products
                  </Typography>
                  {selectedProducts.map((product) => (
                    <Paper
                      key={product._id}
                      variant="outlined"
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 1,
                        p: 1,
                      }}
                    >
                      <Typography variant="body2">
                        {product.name} - ${effectivePrice(product)}
                        <Typography
                          component="span"
                          variant="body2"
                          color="text.secondary"
                        >
                          {" "}
                          ({product.stock ?? 0} in stock)
                        </Typography>
                      </Typography>
                      <TextField
                        type="number"
                        size="small"
                        inputProps={{ min: 1 }}
                        value={product.quantity}
                        onChange={(e) =>
                          handleQuantityChange(product._id, e.target.value)
                        }
                        sx={{ width: 80 }}
                      />
                      <Typography variant="body2" sx={{ ml: 1 }}>
                        ${effectivePrice(product) * product.quantity}
                      </Typography>
                      <Button
                        type="button"
                        variant="contained"
                        color="error"
                        size="small"
                        onClick={() =>
                          setSelectedProducts(
                            selectedProducts.filter(
                              (p) => p._id !== product._id
                            )
                          )
                        }
                      >
                        Remove
                      </Button>
                    </Paper>
                  ))}
                </div>
              )}

              {/* Total Price */}
              <TextField
                label="Total Price"
                fullWidth
                InputProps={{ readOnly: true }}
                value={`$${totalPrice}`}
              />

              {/* Customer — optional, recorded on the order and shown
                  on the table, the invoice and the receipt. */}
              <TextField
                label="Customer name (optional)"
                fullWidth
                value={customerName || ""}
                onChange={(e) => setValue("customerName", e.target.value)}
              />
              <TextField
                label="Customer phone (optional)"
                fullWidth
                value={customerPhone || ""}
                onChange={(e) => setValue("customerPhone", e.target.value)}
              />

              <FormControl fullWidth error={!!errors.orderStatus}>
                <InputLabel id="order-status-label">Order Status</InputLabel>
                <Select
                  labelId="order-status-label"
                  id="orderStatus"
                  label="Order Status"
                  value={selectedStatus || ""}
                  onChange={(e) => setValue("orderStatus", e.target.value)}
                >
                  <MenuItem value="pending">pending</MenuItem>
                  <MenuItem value="completed">completed</MenuItem>
                  <MenuItem value="canceled">canceled</MenuItem>
                </Select>
                {errors.orderStatus && (
                  <FormHelperText>{errors.orderStatus.message}</FormHelperText>
                )}
              </FormControl>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button type="button" variant="outlined" onClick={handleCloseDialog}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={isLoading}>
              {isLoading ? "Saving..." : "Save Order"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
      {orderLoading ? (
        <Typography variant="body1">Loading orders...</Typography>
      ) : (
        <>
          <Paper
            variant="outlined"
            sx={{
              mt: 2,
              mb: 2,
              p: 1.5,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 1.5,
            }}
          >
            <TextField
              placeholder="Search orders by number, product or customer..."
              size="small"
              value={orderSearchTerm}
              onChange={(e) => setOrderSearchTerm(e.target.value)}
              aria-label="Search orders by number, product or customer"
              sx={{ minWidth: 220, flex: 1 }}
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
              <InputLabel id="status-filter-label">Status</InputLabel>
              <Select
                labelId="status-filter-label"
                label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
              >
                <MenuItem value="all">All statuses</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
                <MenuItem value="canceled">Canceled</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="From"
              type="date"
              size="small"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="Orders from date"
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { max: toDate || undefined },
              }}
            />
            <TextField
              label="To"
              type="date"
              size="small"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="Orders to date"
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { min: fromDate || undefined },
              }}
            />
            {hasActiveFilters && (
              <Button variant="text" size="small" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
            {canEdit && (
              <Button
                variant="outlined"
                size="small"
                onClick={() => downloadOrdersCsv(filteredOrders)}
                disabled={filteredOrders.length === 0}
                startIcon={<Download className="h-4 w-4" />}
                sx={{ ml: "auto" }}
              >
                Export CSV
              </Button>
            )}
          </Paper>
          <OrderTable
            orders={filteredOrders.slice((page - 1) * 25, page * 25)}
            totalCount={orders?.length ?? 0}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearFilters}
            onEdit={handleEdit}
            onDelete={(orderId) =>
              setDeleteTarget(
                orders.find((order) => order._id === orderId) || null
              )
            }
            onStatusChange={handleStatusChange}
            canEdit={canEdit}
            canDelete={canDelete}
          />
          {filteredOrders.length > 25 && (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
              <Pagination
                count={Math.ceil(filteredOrders.length / 25)}
                page={Math.min(page, Math.ceil(filteredOrders.length / 25))}
                onChange={(_, value) => setPage(value)}
              />
            </Box>
          )}
          <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
            <DialogTitle>Delete order?</DialogTitle>
            <DialogContent>
              <DialogContentText>
                Order {orderNumber(deleteTarget)} will be permanently
                deleted.
                {deleteTarget?.orderStatus !== "canceled" &&
                  " Its items will be returned to stock."}
              </DialogContentText>
            </DialogContent>
            <DialogActions>
              <Button
                variant="outlined"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </Button>
              <Button variant="contained" color="error" onClick={handleDelete}>
                Delete
              </Button>
            </DialogActions>
          </Dialog>
        </>
      )}
    </div>
  );
};

export default ManageOrder;
