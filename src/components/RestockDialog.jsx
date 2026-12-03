/* eslint-disable react/prop-types */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "@/hooks/useAxiosSecure";
import useShop from "@/hooks/useShop";
import { lowStockThreshold } from "@/utils/lowStock";
import {
  lastPurchaseCosts,
  suggestedRestockQuantity,
} from "@/utils/restock";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const formatPrice = (value) => `$${(Number(value) || 0).toFixed(2)}`;

// One-click restock: turns the dashboard's low-stock list into a draft
// purchase order. Quantities are suggested (enough to reach twice
// each product's low-stock level) and unit costs come from the last
// purchase of each product — both stay editable, and the order is
// created as a draft so it can be reviewed before it is sent.
const RestockDialog = ({ open, onClose, lowStockProducts }) => {
  const axiosSecure = useAxiosSecure();
  const { shop } = useShop();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [rows, setRows] = useState([]);
  const [supplierId, setSupplierId] = useState("");
  const [creating, setCreating] = useState(false);

  // Same query keys as the Purchase Orders page, so the data is
  // shared with it instead of fetched twice.
  const { data: suppliers = [], isLoading: suppliersLoading } = useQuery({
    queryKey: ["suppliers", shop?._id],
    queryFn: async () => (await axiosSecure.get("/suppliers")).data,
    enabled: open && Boolean(shop?._id),
  });
  const { data: purchaseOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ["purchaseOrders", shop?._id],
    queryFn: async () => (await axiosSecure.get("/purchase-orders")).data,
    enabled: open && Boolean(shop?._id),
  });

  // Build the editable rows once the history is in: suggested
  // quantities, and unit costs from the last purchase of each product
  // (falling back to the selling price, the same default the purchase
  // order form uses, when a product was never bought before).
  useEffect(() => {
    if (!open || suppliersLoading || ordersLoading) return;
    const costs = lastPurchaseCosts(purchaseOrders);
    setRows(
      (lowStockProducts || []).map((product) => ({
        product,
        include: true,
        quantity: suggestedRestockQuantity(product),
        unitCost: costs.get(String(product._id))?.unitCost ?? product.price,
      }))
    );
    // Preselect the supplier used most recently for these products,
    // else the first supplier — still changeable.
    const recentSupplier = (lowStockProducts || [])
      .map((product) => costs.get(String(product._id))?.supplierId)
      .find(Boolean);
    setSupplierId(recentSupplier || suppliers[0]?._id || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, suppliersLoading, ordersLoading]);

  const included = rows.filter((row) => row.include);
  const total = useMemo(
    () =>
      included.reduce(
        (sum, row) =>
          sum + (Number(row.quantity) || 0) * (Number(row.unitCost) || 0),
        0
      ),
    [included]
  );

  const updateRow = (productId, patch) =>
    setRows((current) =>
      current.map((row) =>
        row.product._id === productId ? { ...row, ...patch } : row
      )
    );

  const createOrder = async () => {
    if (!supplierId) {
      toast.error("Choose a supplier first.");
      return;
    }
    if (included.length === 0) {
      toast.error("Keep at least one product in the order.");
      return;
    }
    for (const row of included) {
      const quantity = Number(row.quantity);
      const unitCost = Number(row.unitCost);
      if (!Number.isInteger(quantity) || quantity < 1) {
        toast.error(
          `Enter a whole-number quantity of at least 1 for ${row.product.name}.`
        );
        return;
      }
      if (!Number.isFinite(unitCost) || unitCost < 0) {
        toast.error(`Enter a unit cost of 0 or more for ${row.product.name}.`);
        return;
      }
    }
    try {
      setCreating(true);
      await axiosSecure.post("/purchase-orders", {
        supplier: supplierId,
        items: included.map((row) => ({
          product: row.product._id,
          quantity: Number(row.quantity),
          unitCost: Number(row.unitCost),
        })),
        status: "draft",
      });
      queryClient.invalidateQueries({
        queryKey: ["purchaseOrders", shop?._id],
      });
      toast.success(
        "Restock order created as a draft — review it in Purchase Orders."
      );
      onClose();
      navigate("/dashboard/purchase-orders");
    } catch (error) {
      toast.error(
        error.response?.data?.error || "Could not create the restock order."
      );
    } finally {
      setCreating(false);
    }
  };

  const loading = suppliersLoading || ordersLoading;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Create restock order</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Suggested quantities bring stock up to twice each product&apos;s
          low-stock level. Unit costs come from your last purchase of each
          product — check them before creating. The order is saved as a
          draft.
        </Typography>

        {loading ? (
          <Box sx={{ display: "grid", gap: 1 }}>
            <Skeleton variant="rounded" height={48} />
            <Skeleton variant="rounded" height={48} />
            <Skeleton variant="rounded" height={48} />
          </Box>
        ) : suppliers.length === 0 ? (
          <Alert
            severity="info"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  onClose();
                  navigate("/dashboard/suppliers");
                }}
              >
                Add a supplier
              </Button>
            }
          >
            You have no suppliers yet — a restock order needs one.
          </Alert>
        ) : (
          <>
            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel id="restock-supplier-label">Supplier</InputLabel>
              <Select
                labelId="restock-supplier-label"
                label="Supplier"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                {suppliers.map((supplier) => (
                  <MenuItem key={supplier._id} value={supplier._id}>
                    {supplier.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox" />
                    <TableCell>Product</TableCell>
                    <TableCell align="right">In stock</TableCell>
                    <TableCell align="right">Quantity</TableCell>
                    <TableCell align="right">Unit cost ($)</TableCell>
                    <TableCell align="right">Line total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.product._id}>
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={row.include}
                          onChange={(e) =>
                            updateRow(row.product._id, {
                              include: e.target.checked,
                            })
                          }
                          inputProps={{
                            "aria-label": `Include ${row.product.name}`,
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 500 }}>
                        {row.product.name}
                        <Typography
                          variant="caption"
                          display="block"
                          color="text.secondary"
                        >
                          Low at {lowStockThreshold(row.product)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" className="tabular-nums">
                        {row.product.stock}
                      </TableCell>
                      <TableCell align="right">
                        <TextField
                          type="number"
                          size="small"
                          value={row.quantity}
                          disabled={!row.include}
                          onChange={(e) =>
                            updateRow(row.product._id, {
                              quantity: e.target.value,
                            })
                          }
                          inputProps={{
                            min: 1,
                            step: 1,
                            "aria-label": `Quantity for ${row.product.name}`,
                          }}
                          sx={{ width: 90 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <TextField
                          type="number"
                          size="small"
                          value={row.unitCost}
                          disabled={!row.include}
                          onChange={(e) =>
                            updateRow(row.product._id, {
                              unitCost: e.target.value,
                            })
                          }
                          inputProps={{
                            min: 0,
                            step: "0.01",
                            "aria-label": `Unit cost for ${row.product.name}`,
                          }}
                          sx={{ width: 110 }}
                        />
                      </TableCell>
                      <TableCell align="right" className="tabular-nums">
                        {row.include
                          ? formatPrice(
                              (Number(row.quantity) || 0) *
                                (Number(row.unitCost) || 0)
                            )
                          : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mt: 2 }}
            >
              <Typography variant="body2" color="text.secondary">
                {included.length} of {rows.length} products included
              </Typography>
              <Typography variant="h6" className="tabular-nums">
                Total: {formatPrice(total)}
              </Typography>
            </Stack>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={createOrder}
          disabled={creating || loading || suppliers.length === 0}
        >
          {creating ? "Creating..." : "Create draft order"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RestockDialog;
