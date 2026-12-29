import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import Receipt from "@/components/Receipt";
import useAxiosSecure from "@/hooks/useAxiosSecure";
import useShop from "@/hooks/useShop";
import formatDate from "@/utils/formatDate";
import { cashChange, parseCashReceived } from "@/utils/cashChange";
import {
  LOYALTY_REDEEM_BLOCK,
  LOYALTY_REDEEM_VALUE,
  maxRedeemBlocks,
  pointsForAmount,
} from "@/utils/loyalty";
import generateInvoicePDF from "@/utils/generateInvoicePDF";
import { summarizeDay } from "@/utils/daySummary";
import {
  effectivePrice,
  hasDiscount,
  orderSavings,
} from "@/utils/productPrice";
import { Html5QrcodeScanner } from "html5-qrcode";
import {
  Banknote,
  Barcode,
  Camera,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  Printer,
  ReceiptText,
  Search,
  Sparkles,
  ShoppingCart,
  Trash,
  CalendarCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { formatPrice } from "@/utils/currency";


const shortId = (id) => `#${String(id || "").slice(-6).toUpperCase()}`;

const POS = () => {
  const axiosSecure = useAxiosSecure();
  const {
    shop,
    shopLoading,
    products,
    orders,
    refetch,
    orderRefetch,
    isLoading,
    canEdit,
  } = useShop();
  const [searchTerm, setSearchTerm] = useState("");
  // Cart lines: [{ product, quantity }]. Quantities are capped at the
  // product's current stock; the server re-checks stock at sale time.
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  // Cash handed over by the customer (typed amount, cash sales only)
  // and the amount captured for the completed sale's success view.
  const [cashReceived, setCashReceived] = useState("");
  const [saleCash, setSaleCash] = useState(null);
  // Customer details — optional, recorded on the sale.
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  // Loyalty: the phone customer's points balance (null until looked
  // up) and how many 100-point blocks to redeem on this sale.
  const [loyalty, setLoyalty] = useState(null);
  const [customerInfo, setCustomerInfo] = useState(null);
  const [redeemBlocks, setRedeemBlocks] = useState(0);
  const [billDiscount, setBillDiscount] = useState("");
  const [heldSales, setHeldSales] = useState(() => {
    try { return JSON.parse(localStorage.getItem("stocksculpt-held-sales")) || []; }
    catch { return []; }
  });
  // Look up the customer's points balance as the phone is typed.
  useEffect(() => {
    const phone = customerPhone.trim();
    setRedeemBlocks(0);
    if (!shop?._id || phone.replace(/\D/g, "").length < 6) {
      setLoyalty(null);
      setCustomerInfo(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      axiosSecure
        .get(`/shop/${shop._id}/loyalty/${encodeURIComponent(phone)}`)
        .then((res) => setLoyalty(res.data))
        .catch(() => setLoyalty(null));
      axiosSecure
        .get(`/shop/${shop._id}/customers`)
        .then((res) => {
          const digits = phone.replace(/\D/g, "").slice(-10);
          const found = (res.data || []).find(
            (c) => (c.phone || "").replace(/\D/g, "").slice(-10) === digits
          );
          setCustomerInfo(found || null);
          if (found?.name) setCustomerName((prev) => prev || found.name);
        })
        .catch(() => setCustomerInfo(null));
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerPhone, shop?._id]);

  const [isCompleting, setIsCompleting] = useState(false);
  // The completed sale, once the server confirms it.
  const [sale, setSale] = useState(null);
  // Barcode scanning into the cart: a typed/pasted code, a USB wedge
  // scanner (it types the code + Enter), or the camera.
  const [barcode, setBarcode] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const scannerRef = useRef(null);
  const barcodeRef = useRef(null);
  // The same code scanned twice within 2s is one scan — the camera
  // keeps seeing the same barcode while it stays in view.
  const lastScanRef = useRef(null);
  // The camera callback outlives renders, so it calls the latest
  // addScannedCode through this ref instead of a stale closure.
  const addScannedCodeRef = useRef(null);
  // Draft text for the quantity field on each cart line, keyed by
  // product id. Typing updates the draft; blur or Enter commits it.
  const [qtyDrafts, setQtyDrafts] = useState({});
  const [summaryOpen, setSummaryOpen] = useState(false);
  const daySummary = summarizeDay(orders || []);

  // Stop the camera when leaving the page.
  useEffect(
    () => () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    },
    []
  );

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
        You do not have a shop yet. Create one to use the point of sale.
      </Typography>
    );
  }

  if (!canEdit) {
    return (
      <Typography variant="h6" align="center" color="text.secondary">
        Only staff and above can use the point of sale.
      </Typography>
    );
  }

  // Search matches the product name or its barcode, so staff can find
  // a product either way.
  const filteredProducts = (products || []).filter((product) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      product.name.toLowerCase().includes(q) ||
      (product.barcode || "").toLowerCase().includes(q)
    );
  });

  const cartQuantity = (productId) =>
    cart.find((line) => line.product._id === productId)?.quantity || 0;

  // Drop the typed-quantity draft for a line whose quantity just
  // changed another way (tap, scan, stepper) so the draft cannot mask
  // the new quantity.
  const clearQtyDraft = (productId) =>
    setQtyDrafts((prev) => {
      if (!(productId in prev)) return prev;
      const next = { ...prev };
      delete next[productId];
      return next;
    });

  // Adds one unit. Returns false when the stock cap blocks the add.
  const addToCart = (product) => {
    const stock = Number(product.stock) || 0;
    const inCart = cartQuantity(product._id);
    if (inCart >= stock) {
      toast.error(
        stock === 0
          ? `${product.name} is out of stock.`
          : `Only ${stock} ${product.name} in stock.`
      );
      return false;
    }
    clearQtyDraft(product._id);
    setCart((prev) => {
      const existing = prev.find((line) => line.product._id === product._id);
      if (existing) {
        return prev.map((line) =>
          line.product._id === product._id
            ? { ...line, quantity: line.quantity + 1 }
            : line
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    return true;
  };

  const changeQuantity = (productId, delta) => {
    clearQtyDraft(productId);
    setCart((prev) =>
      prev
        .map((line) => {
          if (line.product._id !== productId) return line;
          const next = line.quantity + delta;
          const stock = Number(line.product.stock) || 0;
          if (next > stock) {
            toast.error(`Only ${stock} ${line.product.name} in stock.`);
            return line;
          }
          return { ...line, quantity: next };
        })
        .filter((line) => line.quantity > 0)
    );
  };

  // Commit a typed quantity (blur or Enter): whole numbers only,
  // clamped to stock. An empty or invalid value leaves the line as is.
  const commitQuantity = (productId) => {
    const raw = qtyDrafts[productId];
    if (raw === undefined) return;
    const value = Math.floor(Number(raw));
    setCart((prev) =>
      prev.map((line) => {
        if (line.product._id !== productId) return line;
        const stock = Number(line.product.stock) || 0;
        if (!Number.isFinite(value) || value < 1) return line;
        if (value > stock) {
          toast.error(`Only ${stock} ${line.product.name} in stock.`);
          return { ...line, quantity: stock };
        }
        return { ...line, quantity: value };
      })
    );
    clearQtyDraft(productId);
  };

  const removeFromCart = (productId) => {
    clearQtyDraft(productId);
    setCart((prev) => prev.filter((line) => line.product._id !== productId));
  };

  // Look a barcode up and add the product to the sale (one more unit
  // if it is already in the cart).
  const addScannedCode = async (rawCode) => {
    const code = String(rawCode || "").trim();
    if (!code) return;
    try {
      const res = await axiosSecure.get(
        `/products/barcode/${encodeURIComponent(code)}`
      );
      if (addToCart(res.data)) {
        toast.success(`${res.data.name} added to sale.`);
      }
    } catch (error) {
      if (error.response?.status === 404) {
        toast.error(`No product with barcode ${code}.`);
      } else {
        toast.error(error.response?.data?.error || "Barcode lookup failed.");
      }
    }
  };
  // Keep the camera callback on the latest handler (it outlives renders).
  addScannedCodeRef.current = addScannedCode;

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.clear();
      } catch {
        // Already stopped.
      }
      scannerRef.current = null;
    }
    setCameraOn(false);
  };

  // The camera keeps running after a successful scan so staff can scan
  // item after item; the 2s same-code guard stops one barcode from
  // adding itself over and over while it stays in view.
  const startCamera = () => {
    setCameraOn(true);
    // Create the scanner after React has rendered the reader div.
    setTimeout(() => {
      if (scannerRef.current) return;
      const scanner = new Html5QrcodeScanner(
        "pos-barcode-reader",
        { fps: 10, qrbox: { width: 250, height: 250 } },
        /* verbose */ false
      );
      scannerRef.current = scanner;
      scanner.render(
        (decodedText) => {
          const now = Date.now();
          const last = lastScanRef.current;
          if (last && last.code === decodedText && now - last.at < 2000) {
            return;
          }
          lastScanRef.current = { code: decodedText, at: now };
          addScannedCodeRef.current?.(decodedText);
        },
        // Called for every frame without a readable code — ignore.
        () => {}
      );
    }, 0);
  };

  // Manual barcode entry (also how a USB wedge scanner submits: it
  // types the code and presses Enter). The field clears and keeps
  // focus so the next code can be scanned straight away.
  const handleBarcodeSubmit = (event) => {
    event.preventDefault();
    addScannedCode(barcode);
    setBarcode("");
    barcodeRef.current?.focus();
  };

  const total = cart.reduce(
    (sum, line) => sum + effectivePrice(line.product) * line.quantity,
    0
  );

  // Loyalty redemption: blocks of 100 points for 75 off, capped by
  // the balance and the bill. The payable total drives the cash
  // change math and the earn preview.
  const maxBlocks = maxRedeemBlocks(loyalty?.balance, total);
  const appliedBlocks = Math.min(redeemBlocks, maxBlocks);
  const loyaltyDiscount = appliedBlocks * LOYALTY_REDEEM_VALUE;
  const discountValue = Math.min(
    Math.max(Number(billDiscount) || 0, 0),
    Math.max(total - loyaltyDiscount, 0)
  );
  const taxRate = Math.max(Number(shop?.taxRate) || 0, 0);
  const taxAmount =
    Math.round(Math.max(total - loyaltyDiscount - discountValue, 0) * (taxRate / 100) * 100) / 100;
  const payable = Math.max(0, total - loyaltyDiscount - discountValue) + taxAmount;
  const earnPreview = customerPhone.trim()
    ? pointsForAmount(payable)
    : 0;


  // Live change/shortfall for the cash field (null until a usable
  // amount is typed). Display only — it never blocks the sale.
  const parsedCash =
    paymentMethod === "cash" ? parseCashReceived(cashReceived) : null;
  const changeInfo =
    parsedCash === null ? null : cashChange(payable, parsedCash);

  const saveHeld = (list) => {
    setHeldSales(list);
    localStorage.setItem("stocksculpt-held-sales", JSON.stringify(list));
  };
  const holdSale = () => {
    if (cart.length === 0) return;
    saveHeld([
      ...heldSales,
      {
        id: Date.now(),
        cart: cart.map((line) => ({ productId: line.product._id, quantity: line.quantity })),
        customerName,
        customerPhone,
        label: customerName.trim() || `${cart.reduce((n, l) => n + l.quantity, 0)} items`,
      },
    ]);
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setBillDiscount("");
    toast.success("Sale held. Resume it any time.");
  };
  const resumeSale = (held) => {
    const lines = held.cart
      .map((line) => {
        const product = (products || []).find((p) => p._id === line.productId);
        return product ? { product, quantity: line.quantity } : null;
      })
      .filter(Boolean);
    if (lines.length === 0) {
      toast.error("Those products are no longer available.");
      return;
    }
    setCart(lines);
    setCustomerName(held.customerName || "");
    setCustomerPhone(held.customerPhone || "");
    saveHeld(heldSales.filter((h) => h.id !== held.id));
  };

  const handleCompleteSale = async () => {
    if (cart.length === 0) return;
    setIsCompleting(true);
    try {
      const res = await axiosSecure.post("/order/pos", {
        items: cart.map((line) => ({
          product: line.product._id,
          quantity: line.quantity,
        })),
        paymentMethod,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        pointsToRedeem: appliedBlocks * LOYALTY_REDEEM_BLOCK,
        discountAmount: discountValue,
      });
      setSale(res.data);
      setSaleCash(parsedCash);
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setLoyalty(null);
      setRedeemBlocks(0);
      setCashReceived("");
      setBillDiscount("");
      toast.success("Sale completed.");
      refetch();
      orderRefetch();
    } catch (error) {
      toast.error(error.response?.data?.error || "Sale failed.");
    } finally {
      setIsCompleting(false);
    }
  };

  const handleNewSale = () => {
    setSale(null);
    setSaleCash(null);
  };

  const saleChangeInfo =
    sale && saleCash !== null ? cashChange(sale.totalPrice, saleCash) : null;

  if (sale) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardContent sx={{ textAlign: "center", py: 4 }}>
            <CheckCircle2
              className="mx-auto h-12 w-12"
              style={{ color: "#16a34a" }}
            />
            <Typography variant="h5" fontWeight={700} sx={{ mt: 2 }}>
              Sale complete
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
              Order {shortId(sale._id)} · {formatDate(sale.createdAt)} ·{" "}
              {sale.paymentMethod === "card" ? "Card" : "Cash"}
            </Typography>
            {sale.customerName ? (
              <Typography variant="body1" color="text.secondary">
                Customer: {sale.customerName}
                {sale.customerPhone ? ` · ${sale.customerPhone}` : ""}
              </Typography>
            ) : null}
            <Box sx={{ mt: 3, textAlign: "left" }}>
              {(sale.products || []).map((item, index) => (
                <Box
                  key={index}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    py: 0.75,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Typography variant="body2">
                    {item.product?.name || "Unknown"} (x{item.quantity})
                  </Typography>
                  <Typography variant="body2" className="tabular-nums">
                    {formatPrice(
                      effectivePrice(item.product) * item.quantity
                    )}
                  </Typography>
                </Box>
              ))}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  pt: 1.5,
                }}
              >
                <Typography variant="subtitle1" fontWeight={600}>
                  Total
                </Typography>
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  className="tabular-nums"
                >
                  {formatPrice(sale.totalPrice)}
                </Typography>
              </Box>
              {orderSavings(sale.products) > 0 && (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    pt: 0.5,
                  }}
                >
                  <Typography
                    variant="body2"
                    color="success.main"
                    fontWeight={600}
                  >
                    You saved
                  </Typography>
                  <Typography
                    variant="body2"
                    color="success.main"
                    fontWeight={700}
                    className="tabular-nums"
                  >
                    {formatPrice(orderSavings(sale.products))}
                  </Typography>
                </Box>
              )}
              {sale.loyalty && (
                <>
                  {sale.loyalty.redeemed > 0 && (
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        pt: 0.5,
                      }}
                    >
                      <Typography variant="body2" color="success.main" fontWeight={600}>
                        Points redeemed
                      </Typography>
                      <Typography
                        variant="body2"
                        color="success.main"
                        fontWeight={700}
                        className="tabular-nums"
                      >
                        {sale.loyalty.redeemed} pts (-{formatPrice(sale.loyalty.discount)})
                      </Typography>
                    </Box>
                  )}
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      pt: 0.5,
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Points earned · balance
                    </Typography>
                    <Typography variant="body2" fontWeight={600} className="tabular-nums">
                      +{sale.loyalty.earned} · {sale.loyalty.balance} pts
                    </Typography>
                  </Box>
                </>
              )}
              {saleCash !== null && (
                <>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      pt: 0.5,
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Cash received
                    </Typography>
                    <Typography variant="body2" className="tabular-nums">
                      {formatPrice(saleCash)}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      pt: 0.5,
                    }}
                  >
                    <Typography
                      variant="body2"
                      fontWeight={600}
                      color={
                        saleChangeInfo.shortfall > 0
                          ? "error.main"
                          : "success.main"
                      }
                    >
                      {saleChangeInfo.shortfall > 0 ? "Short by" : "Change"}
                    </Typography>
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      className="tabular-nums"
                      color={
                        saleChangeInfo.shortfall > 0
                          ? "error.main"
                          : "success.main"
                      }
                    >
                      {formatPrice(
                        saleChangeInfo.shortfall > 0
                          ? saleChangeInfo.shortfall
                          : saleChangeInfo.change
                      )}
                    </Typography>
                  </Box>
                </>
              )}
            </Box>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 3 }}
            >
              Receipt preview — prints like a shop receipt (80mm)
            </Typography>
            <Box sx={{ mt: 1, display: "flex", justifyContent: "center" }}>
              <Receipt order={sale} shop={shop} cashReceived={saleCash} />
            </Box>
            <Box
              sx={{
                mt: 3,
                display: "flex",
                flexWrap: "wrap",
                gap: 2,
                justifyContent: "center",
              }}
            >
              <Button
                variant="outlined"
                onClick={() => window.print()}
                endIcon={<Printer className="h-4 w-4" />}
              >
                Print receipt
              </Button>
              <Button
                variant="outlined"
                onClick={() => generateInvoicePDF(sale, shop)}
                endIcon={<ReceiptText className="h-4 w-4" />}
              >
                Download receipt (PDF)
              </Button>
              <Button
                variant="contained"
                onClick={handleNewSale}
                endIcon={<ShoppingCart className="h-4 w-4" />}
              >
                New sale
              </Button>
            </Box>
          </CardContent>
        </Card>
      </div>
    );
  }


  const printDaySummary = () => {
    const d = daySummary;
    const rows = [
      ["Sales", d.salesCount],
      ["Units sold", d.unitsSold],
      ["Cash", formatPrice(d.cash)],
      ["Card", formatPrice(d.card)],
      ...(d.other > 0 ? [["Other / not recorded", formatPrice(d.other)]] : []),
      ...(d.loyaltyDiscount > 0
        ? [["Loyalty discount", `-${formatPrice(d.loyaltyDiscount)}`]]
        : []),
      ["Total", formatPrice(d.total)],
    ];
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`<!doctype html><html><head><title>Day summary</title>
      <style>body{font-family:'Courier New',monospace;width:300px;margin:16px auto}
      h2{text-align:center;margin:0}.c{text-align:center}.row{display:flex;justify-content:space-between;margin:4px 0}
      .dash{border-top:1px dashed #000;margin:8px 0}.b{font-weight:700}</style></head><body>
      <h2>${shop?.shopName || shop?.name || "StockSculpt"}</h2>
      <div class="c">End-of-day summary<br>${formatDate(new Date())}</div>
      <div class="dash"></div>
      ${rows.map(([k, v]) => `<div class="row${k === "Total" ? " b" : ""}"><span>${k}</span><span>${v}</span></div>`).join("")}
      ${d.topItems.length ? `<div class="dash"></div><div class="b">Top items</div>${d.topItems.map((i) => `<div class="row"><span>${i.name}</span><span>x${i.quantity}</span></div>`).join("")}` : ""}
      <script>window.onload=()=>window.print()</script></body></html>`);
    win.document.close();
  };

  return (
    <div>
      <Typography variant="h4" align="center" fontWeight={700} color="primary.main">
        Point of Sale
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        align="center"
        sx={{ mt: 1 }}
      >
        Tap a product, or scan its barcode, to add it to the sale. Stock
        is decremented when the sale completes.
      </Typography>
      <Box sx={{ display: "flex", justifyContent: "center", mt: 1.5 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<CalendarCheck className="h-4 w-4" />}
          onClick={() => setSummaryOpen(true)}
        >
          Today&apos;s summary
        </Button>
      </Box>
      <Dialog open={summaryOpen} onClose={() => setSummaryOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Today&apos;s summary</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {formatDate(new Date())} · completed sales only — cash in the
            drawer should match the cash line.
          </Typography>
          {[
            ["Sales", daySummary.salesCount],
            ["Units sold", daySummary.unitsSold],
            ["Cash", formatPrice(daySummary.cash)],
            ["Card", formatPrice(daySummary.card)],
            ...(daySummary.other > 0
              ? [["Other / not recorded", formatPrice(daySummary.other)]]
              : []),
            ...(daySummary.loyaltyDiscount > 0
              ? [["Loyalty discount", `-${formatPrice(daySummary.loyaltyDiscount)}`]]
              : []),
            ...(daySummary.pointsEarned > 0
              ? [["Points earned / redeemed", `${daySummary.pointsEarned} / ${daySummary.pointsRedeemed}`]]
              : []),
          ].map(([label, value]) => (
            <Box key={label} sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
              <Typography variant="body2">{label}</Typography>
              <Typography variant="body2" fontWeight={600} className="tabular-nums">{value}</Typography>
            </Box>
          ))}
          <Divider sx={{ my: 1.5 }} />
          <Box sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography fontWeight={700}>Total</Typography>
            <Typography fontWeight={700} className="tabular-nums">{formatPrice(daySummary.total)}</Typography>
          </Box>
          {daySummary.topItems.length > 0 && (
            <>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 2, mb: 0.5 }}>
                Top items today
              </Typography>
              {daySummary.topItems.map((item) => (
                <Box key={item.name} sx={{ display: "flex", justifyContent: "space-between", py: 0.25 }}>
                  <Typography variant="body2">{item.name}</Typography>
                  <Typography variant="body2" className="tabular-nums">x{item.quantity}</Typography>
                </Box>
              ))}
            </>
          )}
          {daySummary.salesCount === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              No completed sales yet today.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSummaryOpen(false)}>Close</Button>
          <Button variant="contained" startIcon={<Printer className="h-4 w-4" />} onClick={printDaySummary}>
            Print summary
          </Button>
        </DialogActions>
      </Dialog>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px]">
        <div>
          <Card variant="outlined" sx={{ mb: 2 }}>
            <CardContent sx={{ "&:last-child": { pb: 2 } }}>
              <form
                onSubmit={handleBarcodeSubmit}
                className="flex flex-wrap items-end gap-2"
              >
                <TextField
                  label="Scan or type a barcode"
                  inputRef={barcodeRef}
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Scan a barcode to add it to the sale"
                  sx={{ flexGrow: 1, minWidth: 200 }}
                  slotProps={{
                    input: {
                      startAdornment: <Barcode className="mr-2 h-5 w-5" />,
                    },
                  }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={!barcode.trim()}
                  endIcon={<Plus className="h-4 w-4" />}
                >
                  Add
                </Button>
              </form>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ mt: 1, display: "block" }}
              >
                A USB barcode scanner types the code for you — press Enter
                to add. Scanning a product already in the sale adds one
                more.
              </Typography>
              {cameraOn ? (
                <Box sx={{ mt: 2 }}>
                  <div id="pos-barcode-reader" />
                  <Button
                    variant="outlined"
                    onClick={stopCamera}
                    sx={{ mt: 2 }}
                    fullWidth
                  >
                    Stop camera
                  </Button>
                </Box>
              ) : (
                <Button
                  variant="outlined"
                  onClick={startCamera}
                  endIcon={<Camera className="h-4 w-4" />}
                  sx={{ mt: 2 }}
                  fullWidth
                >
                  Scan with camera
                </Button>
              )}
            </CardContent>
          </Card>
          <TextField
            fullWidth
            label="Search by name or barcode"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              endAdornment: <Search className="h-5 w-5" />,
            }}
          />
          {isLoading ? (
            <Box sx={{ mt: 2, display: "grid", gap: 1 }}>
              <Skeleton variant="rounded" height={64} />
              <Skeleton variant="rounded" height={64} />
              <Skeleton variant="rounded" height={64} />
            </Box>
          ) : filteredProducts.length === 0 ? (
            <Paper variant="outlined" sx={{ mt: 2, py: 6, textAlign: "center" }}>
              <Typography variant="h6">No products found</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {searchTerm
                  ? "Try a different search."
                  : "Add products to your shop first."}
              </Typography>
            </Paper>
          ) : (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {filteredProducts.map((product) => {
                const stock = Number(product.stock) || 0;
                const inCart = cartQuantity(product._id);
                const outOfStock = stock === 0;
                return (
                  <Card
                    key={product._id}
                    variant="outlined"
                    onClick={() => !outOfStock && addToCart(product)}
                    sx={{
                      cursor: outOfStock ? "not-allowed" : "pointer",
                      opacity: outOfStock ? 0.6 : 1,
                      "&:hover": outOfStock
                        ? {}
                        : { borderColor: "primary.main" },
                    }}
                  >
                    <CardContent
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                        py: 1.5,
                        "&:last-child": { pb: 1.5 },
                      }}
                    >
                      <Avatar
                        src={product.image}
                        alt={product.name}
                        variant="rounded"
                        sx={{ width: 48, height: 48 }}
                      >
                        {product.name?.charAt(0)?.toUpperCase() || "P"}
                      </Avatar>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography
                          variant="subtitle1"
                          fontWeight={600}
                          sx={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {product.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {formatPrice(effectivePrice(product))}{" "}
                          {hasDiscount(product) && (
                            <span
                              style={{ textDecoration: "line-through" }}
                            >
                              {formatPrice(product.price)}
                            </span>
                          )}{" "}
                          · {stock} in stock
                        </Typography>
                      </Box>
                      {outOfStock ? (
                        <Chip label="Out of stock" size="small" color="error" />
                      ) : inCart > 0 ? (
                        <Chip
                          label={`In sale: ${inCart}`}
                          size="small"
                          color="primary"
                        />
                      ) : (
                        <Plus className="h-5 w-5" />
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <Card variant="outlined" sx={{ height: "fit-content" }}>
          <CardContent>
            <Typography variant="h6">Current sale</Typography>
            {cart.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                No items yet. Tap a product to add it.
              </Typography>
            ) : (
              <>
                <Box sx={{ mt: 1 }}>
                  {cart.map((line) => (
                    <Box
                      key={line.product._id}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        py: 1,
                        borderBottom: "1px solid",
                        borderColor: "divider",
                      }}
                    >
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography
                          variant="body2"
                          fontWeight={500}
                          sx={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {line.product.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {formatPrice(effectivePrice(line.product))} each{" "}
                          {hasDiscount(line.product) && (
                            <span
                              style={{ textDecoration: "line-through" }}
                            >
                              {formatPrice(line.product.price)}
                            </span>
                          )}
                        </Typography>
                      </Box>
                      <IconButton
                        size="small"
                        onClick={() => changeQuantity(line.product._id, -1)}
                        aria-label={`Decrease quantity of ${line.product.name}`}
                      >
                        <Minus className="h-4 w-4" />
                      </IconButton>
                      <TextField
                        type="number"
                        size="small"
                        value={
                          qtyDrafts[line.product._id] ?? line.quantity
                        }
                        onChange={(e) =>
                          setQtyDrafts((prev) => ({
                            ...prev,
                            [line.product._id]: e.target.value,
                          }))
                        }
                        onBlur={() => commitQuantity(line.product._id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            commitQuantity(line.product._id);
                            e.currentTarget.blur();
                          }
                        }}
                        sx={{ width: 72 }}
                        slotProps={{
                          input: {
                            inputProps: {
                              min: 1,
                              max: Number(line.product.stock) || 1,
                              "aria-label": `Quantity of ${line.product.name}`,
                            },
                          },
                        }}
                      />
                      <IconButton
                        size="small"
                        onClick={() => changeQuantity(line.product._id, 1)}
                        aria-label={`Increase quantity of ${line.product.name}`}
                      >
                        <Plus className="h-4 w-4" />
                      </IconButton>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ minWidth: 64, textAlign: "right" }}
                        className="tabular-nums"
                      >
                        {formatPrice(
                          effectivePrice(line.product) * line.quantity
                        )}
                      </Typography>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => removeFromCart(line.product._id)}
                        aria-label={`Remove ${line.product.name} from sale`}
                      >
                        <Trash className="h-4 w-4" />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    mt: 2,
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={600}>
                    Total
                  </Typography>
                  <Typography
                    variant="subtitle1"
                    fontWeight={700}
                    className="tabular-nums"
                  >
                    {formatPrice(total)}
                  </Typography>
                </Box>
                <TextField
                  label="Bill discount"
                  type="number"
                  size="small"
                  value={billDiscount}
                  onChange={(e) => setBillDiscount(e.target.value)}
                  sx={{ mt: 1.5 }}
                  slotProps={{ htmlInput: { min: 0, step: "0.01" } }}
                />
                {(discountValue > 0 || taxAmount > 0 || appliedBlocks > 0) && (
                  <>
                    {discountValue > 0 && (
                      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 1 }}>
                        <Typography variant="body2" color="success.main" fontWeight={600}>Discount</Typography>
                        <Typography variant="body2" color="success.main" fontWeight={700} className="tabular-nums">-{formatPrice(discountValue)}</Typography>
                      </Box>
                    )}
                    {taxAmount > 0 && (
                      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 0.5 }}>
                        <Typography variant="body2">VAT / tax ({taxRate}%)</Typography>
                        <Typography variant="body2" fontWeight={700} className="tabular-nums">{formatPrice(taxAmount)}</Typography>
                      </Box>
                    )}
                  </>
                )}
                {appliedBlocks > 0 && (
                  <>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mt: 0.5,
                      }}
                    >
                      <Typography variant="body2" color="success.main" fontWeight={600}>
                        Points discount ({appliedBlocks * LOYALTY_REDEEM_BLOCK} pts)
                      </Typography>
                      <Typography
                        variant="body2"
                        color="success.main"
                        fontWeight={700}
                        className="tabular-nums"
                      >
                        -{formatPrice(loyaltyDiscount)}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mt: 0.5,
                      }}
                    >
                      <Typography variant="subtitle1" fontWeight={700}>
                        Payable
                      </Typography>
                      <Typography
                        variant="subtitle1"
                        fontWeight={800}
                        className="tabular-nums"
                      >
                        {formatPrice(payable)}
                      </Typography>
                    </Box>
                  </>
                )}
                {/* Customer — optional, recorded on the sale. */}
                <TextField
                  label="Customer name (optional)"
                  fullWidth
                  size="small"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  sx={{ mt: 2 }}
                />
                <TextField
                  label="Customer phone (optional)"
                  fullWidth
                  size="small"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  sx={{ mt: 1.5 }}
                />
                {customerInfo && (
                  <Box sx={{ mt: 1.5, p: 1.5, borderRadius: "12px", border: "1px solid", borderColor: "divider" }}>
                    <Typography variant="body2" fontWeight={700}>
                      {customerInfo.name || "Returning customer"}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {customerInfo.orderCount ?? customerInfo.orders ?? 0} orders · spent {formatPrice(customerInfo.totalSpent ?? customerInfo.spent ?? 0)}
                      {customerInfo.lastOrderAt ? ` · last ${formatDate(customerInfo.lastOrderAt)}` : ""}
                    </Typography>
                  </Box>
                )}
                {customerPhone.trim() && !customerInfo && (
                  <Button
                    size="small"
                    sx={{ mt: 1 }}
                    onClick={async () => {
                      try {
                        await axiosSecure.post(`/shop/${shop._id}/customer`, {
                          name: customerName.trim(),
                          phone: customerPhone.trim(),
                        });
                        toast.success("Customer saved.");
                      } catch (error) {
                        toast.error(error.response?.data?.error || "Could not save customer.");
                      }
                    }}
                  >
                    Save as customer
                  </Button>
                )}
                {loyalty && (
                  <Box
                    sx={{
                      mt: 1.5,
                      p: 1.5,
                      borderRadius: "12px",
                      border: "1px solid",
                      borderColor: "divider",
                      backgroundColor: "action.hover",
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
                      >
                        <Sparkles className="h-4 w-4" />
                        Loyalty points
                      </Typography>
                      <Chip
                        size="small"
                        color={loyalty.balance >= LOYALTY_REDEEM_BLOCK ? "primary" : "default"}
                        label={`${loyalty.balance} pts`}
                      />
                    </Box>
                    {loyalty.expiringSoon > 0 && (
                      <Typography variant="caption" color="warning.main" sx={{ display: "block", mt: 0.5 }}>
                        {loyalty.expiringSoon} points expire within 30 days
                      </Typography>
                    )}
                    {maxBlocks > 0 ? (
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          mt: 1,
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          Redeem {LOYALTY_REDEEM_BLOCK} pts ={" "}
                          {formatPrice(LOYALTY_REDEEM_VALUE)} off
                        </Typography>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <IconButton
                            size="small"
                            aria-label="Redeem fewer points"
                            disabled={appliedBlocks === 0}
                            onClick={() => setRedeemBlocks(Math.max(0, appliedBlocks - 1))}
                          >
                            <Minus className="h-4 w-4" />
                          </IconButton>
                          <Typography
                            variant="body2"
                            fontWeight={700}
                            className="tabular-nums"
                            sx={{ minWidth: 64, textAlign: "center" }}
                          >
                            {appliedBlocks * LOYALTY_REDEEM_BLOCK} pts
                          </Typography>
                          <IconButton
                            size="small"
                            aria-label="Redeem more points"
                            disabled={appliedBlocks >= maxBlocks}
                            onClick={() => setRedeemBlocks(appliedBlocks + 1)}
                          >
                            <Plus className="h-4 w-4" />
                          </IconButton>
                        </Box>
                      </Box>
                    ) : (
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                        {loyalty.balance >= LOYALTY_REDEEM_BLOCK
                          ? "Bill is too small to redeem points."
                          : `Needs ${LOYALTY_REDEEM_BLOCK} points to redeem.`}
                      </Typography>
                    )}
                    {earnPreview > 0 && (
                      <Typography variant="caption" color="success.main" fontWeight={600} sx={{ display: "block", mt: 0.5 }}>
                        This sale earns {earnPreview} point{earnPreview === 1 ? "" : "s"}
                      </Typography>
                    )}
                  </Box>
                )}
                <ToggleButtonGroup
                  value={paymentMethod}
                  exclusive
                  onChange={(_, value) => value && setPaymentMethod(value)}
                  fullWidth
                  sx={{ mt: 2 }}
                  aria-label="Payment method"
                >
                  <ToggleButton value="cash" aria-label="Cash payment">
                    <Banknote className="mr-2 h-4 w-4" />
                    Cash
                  </ToggleButton>
                  <ToggleButton value="card" aria-label="Card payment">
                    <CreditCard className="mr-2 h-4 w-4" />
                    Card
                  </ToggleButton>
                </ToggleButtonGroup>
                {paymentMethod === "cash" && (
                  <>
                    <TextField
                      label="Cash received"
                      type="number"
                      fullWidth
                      size="small"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(e.target.value)}
                      sx={{ mt: 2 }}
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              $
                            </InputAdornment>
                          ),
                        },
                        htmlInput: { min: 0, step: "0.01", inputMode: "decimal" },
                      }}
                    />
                    {changeInfo && (
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          mt: 1.5,
                        }}
                      >
                        <Typography
                          variant="subtitle2"
                          fontWeight={600}
                          color={
                            changeInfo.shortfall > 0
                              ? "error.main"
                              : "success.main"
                          }
                        >
                          {changeInfo.shortfall > 0
                            ? "Short by"
                            : "Change due"}
                        </Typography>
                        <Typography
                          variant="subtitle2"
                          fontWeight={700}
                          className="tabular-nums"
                          color={
                            changeInfo.shortfall > 0
                              ? "error.main"
                              : "success.main"
                          }
                        >
                          {formatPrice(
                            changeInfo.shortfall > 0
                              ? changeInfo.shortfall
                              : changeInfo.change
                          )}
                        </Typography>
                      </Box>
                    )}
                  </>
                )}
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 1, display: "block" }}
                >
                  The payment method is recorded only — no payment is
                  processed.
                </Typography>
                <Button
                  variant="contained"
                  fullWidth
                  size="large"
                  sx={{ mt: 2 }}
                  onClick={handleCompleteSale}
                  disabled={isCompleting || cart.length === 0}
                >
                  {isCompleting ? "Completing..." : "Complete sale"}
                </Button>
                <Button
                  variant="outlined"
                  fullWidth
                  sx={{ mt: 1 }}
                  onClick={holdSale}
                  disabled={cart.length === 0}
                >
                  Hold sale
                </Button>
                {heldSales.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle2" fontWeight={700}>
                      Held sales ({heldSales.length})
                    </Typography>
                    {heldSales.map((held) => (
                      <Box key={held.id} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 0.5 }}>
                        <Typography variant="body2">{held.label}</Typography>
                        <Box sx={{ display: "flex", gap: 0.5 }}>
                          <Button size="small" onClick={() => resumeSale(held)}>Resume</Button>
                          <Button size="small" color="error" onClick={() => saveHeld(heldSales.filter((h) => h.id !== held.id))}>Discard</Button>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default POS;
