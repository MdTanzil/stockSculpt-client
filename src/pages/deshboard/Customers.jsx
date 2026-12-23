import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "@/hooks/useAxiosSecure";
import useShop from "@/hooks/useShop";
import formatDate from "@/utils/formatDate";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const headerCellSx = {
  textTransform: "uppercase",
  fontSize: "0.75rem",
  fontWeight: 600,
  letterSpacing: "0.05em",
};

const zebraRowSx = {
  "&:nth-of-type(odd)": { backgroundColor: "action.hover" },
};

const formatPrice = (value) => `$${(Number(value) || 0).toFixed(2)}`;

// The shop's customers, grouped by the server from the name and phone
// recorded on orders. Open to every shop (free included) and every
// team member — like the Activity page, it is a read-only view of the
// shop's own orders, and the server enforces viewer+ access per shop.
const Customers = () => {
  const axiosSecure = useAxiosSecure();
  const { shop, shopLoading } = useShop();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data = { customers: [], anonymous: { orderCount: 0, totalSpent: 0 } },
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["customers", shop?._id],
    queryFn: async () =>
      (await axiosSecure.get(`/shop/${shop._id}/customers`)).data,
    enabled: Boolean(shop?._id),
  });

  const filteredCustomers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return data.customers;
    return data.customers.filter(
      (customer) =>
        (customer.name || "").toLowerCase().includes(query) ||
        (customer.phone || "").toLowerCase().includes(query)
    );
  }, [data.customers, searchTerm]);

  // While the shop is still loading, show placeholders — not the
  // "no shop yet" message (that flashed wrongly on first load).
  if (shopLoading) {
    return (
      <Box sx={{ mt: 2, display: "grid", gap: 1 }}>
        <Skeleton variant="rounded" height={64} />
        <Skeleton variant="rounded" height={64} />
        <Skeleton variant="rounded" height={64} />
      </Box>
    );
  }

  if (!shop?._id) {
    return (
      <Typography variant="h6" align="center" color="text.secondary">
        You do not have a shop yet. Create one to see its customers.
      </Typography>
    );
  }

  const { anonymous } = data;

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        Customers
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Grouped from the name and phone recorded on orders. Total spent
        counts completed orders.
      </Typography>

      {isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              Retry
            </Button>
          }
          sx={{ mt: 2 }}
        >
          Could not load customers.
        </Alert>
      ) : isLoading ? (
        <Box sx={{ mt: 2, display: "grid", gap: 1 }}>
          <Skeleton variant="rounded" height={48} />
          <Skeleton variant="rounded" height={48} />
          <Skeleton variant="rounded" height={48} />
        </Box>
      ) : data.customers.length === 0 ? (
        <Paper variant="outlined" sx={{ mt: 2, py: 6, textAlign: "center" }}>
          <Typography variant="h6">No customers yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Orders with a customer name or phone recorded will appear here.
            Add one on the order form or at the point of sale.
          </Typography>
        </Paper>
      ) : (
        <>
          <TextField
            placeholder="Search customers by name or phone..."
            size="small"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search customers by name or phone"
            sx={{ mt: 1, minWidth: 260 }}
          />
          <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={headerCellSx}>Customer</TableCell>
                  <TableCell sx={headerCellSx} align="right">
                    Orders
                  </TableCell>
                  <TableCell sx={headerCellSx} align="right">
                    Total spent
                  </TableCell>
                  <TableCell sx={headerCellSx} align="right">
                    Loyalty points
                  </TableCell>
                  <TableCell sx={headerCellSx}>Last order</TableCell>
                  <TableCell sx={headerCellSx} align="right">
                    Action
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredCustomers.map((customer, index) => (
                  <TableRow
                    key={`${customer.phone || customer.name}-${index}`}
                    sx={zebraRowSx}
                  >
                    <TableCell sx={{ fontWeight: 500 }}>
                      {customer.name || "—"}
                      {customer.phone ? (
                        <Typography
                          variant="caption"
                          display="block"
                          color="text.secondary"
                        >
                          {customer.phone}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell align="right" className="tabular-nums">
                      {customer.orderCount}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 500 }}
                      className="tabular-nums"
                    >
                      {formatPrice(customer.totalSpent)}
                    </TableCell>
                    <TableCell align="right" className="tabular-nums">
                      {customer.phone ? (
                        <>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "flex-end",
                              gap: 1,
                            }}
                          >
                            <span style={{ fontWeight: 500 }}>
                              {customer.loyaltyPoints ?? 0} pts
                            </span>
                            {(customer.loyaltyPoints ?? 0) >= 100 ? (
                              <Chip
                                label="Redeem ready"
                                size="small"
                                color="success"
                                variant="outlined"
                              />
                            ) : null}
                          </Box>
                          {customer.pointsExpiringSoon > 0 ? (
                            <Typography
                              variant="caption"
                              display="block"
                              color="warning.main"
                            >
                              {customer.pointsExpiringSoon} pts expire by{" "}
                              {formatDate(customer.pointsNextExpiry)}
                            </Typography>
                          ) : null}
                        </>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell sx={{ color: "text.secondary" }}>
                      {formatDate(customer.lastOrderAt)}
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() =>
                          navigate(
                            `/dashboard/orders?customer=${encodeURIComponent(
                              customer.name || customer.phone
                            )}`
                          )
                        }
                      >
                        View orders
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {filteredCustomers.length === 0 ? (
            <Typography
              variant="body2"
              color="text.secondary"
              align="center"
              sx={{ mt: 2 }}
            >
              No customers match your search.
            </Typography>
          ) : null}
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ mt: 1.5, display: "block" }}
          >
            Showing {filteredCustomers.length} of {data.customers.length}{" "}
            customers
            {anonymous.orderCount > 0
              ? ` · ${anonymous.orderCount} order${
                  anonymous.orderCount === 1 ? "" : "s"
                } have no customer recorded`
              : ""}
            .
          </Typography>
        </>
      )}
    </Box>
  );
};

export default Customers;
