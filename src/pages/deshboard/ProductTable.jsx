/* eslint-disable react/prop-types */
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableFooter from "@mui/material/TableFooter";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
  effectivePrice,
  hasDiscount,
} from "@/utils/productPrice";
import { isLowStock } from "@/utils/lowStock";
import {
  activeBatches,
  expiryLabel,
  expiryStatus,
  nearestExpiry,
} from "@/utils/expiry";
import formatDate from "@/utils/formatDate";
import { Copy, Package, Pencil, SearchX, Star, Trash, Trash2 } from "lucide-react";
import { formatPrice } from "@/utils/currency";

const getInitials = (name = "") =>
  name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase() || "PR";


const headerCellSx = {
  textTransform: "uppercase",
  fontSize: "0.75rem",
  fontWeight: 600,
  letterSpacing: "0.05em",
};

const zebraRowSx = {
  "&:nth-of-type(odd)": { backgroundColor: "action.hover" },
};

const getStockBadge = (product) => {
  const stock = Number(product.stock) || 0;
  if (stock <= 0) return <Chip label="Out of stock" size="small" color="error" />;
  if (isLowStock(product)) {
    // Theme-aware warning chip (adapts to dark mode) instead of the
    // previous hardcoded light-amber colors.
    return (
      <Chip label={`Low: ${stock}`} size="small" color="warning" />
    );
  }
  return <span className="tabular-nums">{stock}</span>;
};

// Stock level bar: stock relative to 100, capped at 100. Red at the
// product's own low-stock threshold or fewer, amber at 20 or fewer.
const getStockBarColor = (product) => {
  const stock = Number(product.stock) || 0;
  if (isLowStock(product)) return "error";
  if (stock <= 20) return "warning";
  return "success";
};

// Expiry cell: the nearest batch expiry drives the badge (expired =
// red, within 30 days = amber, later = plain date). Products with
// several batches say so, since each carton has its own date.
// Products without dated batches show a dash.
const getExpiryCell = (product) => {
  const nearest = nearestExpiry(product);
  if (!nearest) {
    return (
      <Typography variant="body2" color="text.secondary" component="span">
        —
      </Typography>
    );
  }
  const status = expiryStatus(product);
  const batchCount = activeBatches(product).length;
  return (
    <Box>
      {status === "expired" || status === "expiring-soon" ? (
        <Chip
          label={expiryLabel(product)}
          size="small"
          color={status === "expired" ? "error" : "warning"}
        />
      ) : (
        <span className="tabular-nums">{formatDate(nearest.dateOnly)}</span>
      )}
      <Typography variant="caption" display="block" color="text.secondary">
        {status === "ok"
          ? expiryLabel(product)
          : formatDate(nearest.dateOnly)}
        {batchCount > 1 ? ` · ${batchCount} batches` : ""}
      </Typography>
    </Box>
  );
};

const ProductTable = ({
  products,
  sortKey,
  sortDirection,
  onSort,
  onEdit,
  onDelete,
  onDuplicate,
  onWriteOffExpired,
  atLimit,
  canEdit,
  canDelete,
  totalCount,
  hasActiveFilters,
  onClearFilters,
}) => {
  if (!products?.length) {
    if (hasActiveFilters) {
      return (
        <Paper variant="outlined" sx={{ py: 6, textAlign: "center" }}>
          <Box sx={{ color: "text.secondary", display: "flex", justifyContent: "center" }}>
            <SearchX className="h-10 w-10" />
          </Box>
          <Typography variant="h6" sx={{ mt: 2 }}>
            No products match your filters
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Try adjusting your search or filters.
          </Typography>
          <Button variant="outlined" sx={{ mt: 2 }} onClick={onClearFilters}>
            Clear filters
          </Button>
        </Paper>
      );
    }
    return (
      <Paper variant="outlined" sx={{ py: 6, textAlign: "center" }}>
        <Box sx={{ color: "text.secondary", display: "flex", justifyContent: "center" }}>
          <Package className="h-10 w-10" />
        </Box>
        <Typography variant="h6" sx={{ mt: 2 }}>
          No products yet
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Add your first product to start managing your inventory.
        </Typography>
      </Paper>
    );
  }

  const stockValue = products.reduce(
    (sum, product) =>
      sum + effectivePrice(product) * (Number(product.stock) || 0),
    0
  );

  // Sortable column header: click cycles ascending -> descending ->
  // default order (handled by the parent's onSort).
  const sortableHeader = (key, label, align) => (
    <TableCell
      sx={headerCellSx}
      align={align}
      sortDirection={sortKey === key ? sortDirection : false}
    >
      <TableSortLabel
        active={sortKey === key}
        direction={sortKey === key ? sortDirection : "asc"}
        onClick={() => onSort?.(key)}
        sx={{ font: "inherit", letterSpacing: "inherit" }}
      >
        {label}
      </TableSortLabel>
    </TableCell>
  );

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={headerCellSx}>Image</TableCell>
            {sortableHeader("name", "Name")}
            <TableCell sx={headerCellSx}>Description</TableCell>
            <TableCell sx={headerCellSx}>Category</TableCell>
            {sortableHeader("price", "Price", "right")}
            <TableCell sx={headerCellSx} align="right">
              Rating
            </TableCell>
            {sortableHeader("stock", "Stock", "right")}
            {sortableHeader("expiry", "Expiry")}
            <TableCell sx={headerCellSx} align="right">
              Action
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {products.map((product) => (
            <TableRow key={product._id} sx={zebraRowSx}>
              <TableCell>
                <Avatar
                  src={product.image}
                  alt={product.name}
                  variant="rounded"
                  sx={{ width: 40, height: 40 }}
                >
                  {getInitials(product.name)}
                </Avatar>
              </TableCell>
              <TableCell sx={{ fontWeight: 500 }}>
                {product.name}
                {product.barcode ? (
                  <Typography
                    variant="caption"
                    display="block"
                    color="text.secondary"
                    sx={{ fontFamily: "monospace" }}
                  >
                    {product.barcode}
                  </Typography>
                ) : null}
              </TableCell>
              <TableCell
                sx={{
                  maxWidth: 220,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  color: "text.secondary",
                }}
              >
                {product.description}
              </TableCell>
              <TableCell>{product.category}</TableCell>
              <TableCell align="right" className="tabular-nums">
                {hasDiscount(product) ? (
                  <>
                    {formatPrice(effectivePrice(product))}{" "}
                    <Typography
                      component="span"
                      variant="body2"
                      color="text.secondary"
                      sx={{ textDecoration: "line-through" }}
                    >
                      {formatPrice(product.price)}
                    </Typography>
                  </>
                ) : (
                  formatPrice(product.price)
                )}
                {product.costPrice != null && (
                  <Typography variant="caption" display="block" color="text.secondary">
                    Cost {formatPrice(product.costPrice)} · margin{" "}
                    {formatPrice(effectivePrice(product) - product.costPrice)}
                    {effectivePrice(product) > 0
                      ? ` (${Math.round(((effectivePrice(product) - product.costPrice) / effectivePrice(product)) * 100)}%)`
                      : ""}
                  </Typography>
                )}
              </TableCell>
              <TableCell align="right">
                {product.rating != null && product.rating !== "" ? (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star
                      className="h-4 w-4"
                      style={{ color: "#fbbf24", fill: "#fbbf24" }}
                    />
                    {Number(product.rating).toFixed(1)}
                  </span>
                ) : (
                  <Typography variant="body2" color="text.secondary" component="span">
                    —
                  </Typography>
                )}
              </TableCell>
              <TableCell align="right">
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    gap: 1,
                  }}
                >
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(Number(product.stock) || 0, 100)}
                    color={getStockBarColor(product)}
                    sx={{ width: 80, borderRadius: 1 }}
                  />
                  {getStockBadge(product)}
                </Box>
              </TableCell>
              <TableCell>{getExpiryCell(product)}</TableCell>
              <TableCell align="right">
                {!canEdit && !canDelete ? (
                  <Typography variant="body2" color="text.secondary">
                    —
                  </Typography>
                ) : (
                  <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 0.5 }}>
                    {canEdit ? (
                      <Tooltip
                        title={
                          atLimit
                            ? "Plan limit reached — upgrade to add more products"
                            : "Duplicate"
                        }
                      >
                        <span>
                          <IconButton
                            size="small"
                            onClick={() => onDuplicate(product)}
                            disabled={atLimit}
                            aria-label={`Duplicate ${product.name}`}
                          >
                            <Copy className="h-4 w-4" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    ) : null}
                    {canEdit ? (
                      <IconButton
                        size="small"
                        onClick={() => onEdit(product)}
                        aria-label={`Edit ${product.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </IconButton>
                    ) : null}
                    {canDelete && expiryStatus(product) === "expired" ? (
                      <Tooltip title="Write off expired">
                        <IconButton
                          size="small"
                          color="warning"
                          onClick={() => onWriteOffExpired?.(product)}
                          aria-label={`Write off expired stock of ${product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </IconButton>
                      </Tooltip>
                    ) : null}
                    {canDelete ? (
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => onDelete(product._id)}
                        aria-label={`Delete ${product.name}`}
                      >
                        <Trash className="h-4 w-4" />
                      </IconButton>
                    ) : null}
                  </Box>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={4} sx={{ color: "text.secondary" }}>
              {totalCount != null && totalCount !== products.length
                ? `Showing ${products.length} of ${totalCount} products`
                : `${products.length} product${
                    products.length === 1 ? "" : "s"
                  }`}
            </TableCell>
            <TableCell colSpan={4} align="right" sx={{ fontWeight: 500 }}>
              Total stock value
            </TableCell>
            <TableCell align="right" sx={{ fontWeight: 600 }} className="tabular-nums">
              {formatPrice(stockValue)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </TableContainer>
  );
};

export default ProductTable;
