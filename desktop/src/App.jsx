import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  cancelOrder,
  createCustomer,
  createSale,
  fetchCustomers,
  fetchLoyalty,
  fetchOrders,
  fetchProducts,
  loadSession,
  saveSession,
  signIn,
} from "./api";

// StockSculpt desktop POS — a lightweight counter app for shop staff.
// Same server, same rules as the web POS: barcode scan or tap to add,
// cash change calculator, customer loyalty points (earn 1 per 100,
// redeem 100 points for 75 off), thermal receipt printing.

const money = (value) => `$${(Number(value) || 0).toFixed(2)}`;
const effectivePrice = (product) =>
  product.discountPrice != null &&
  product.discountPrice >= 0 &&
  product.discountPrice < product.price
    ? product.discountPrice
    : product.price;
const REDEEM_BLOCK = 100;
const REDEEM_VALUE = 75;

// Same phone rules as the server: BD numbers fold to 01XXXXXXXXX, and
// a valid mobile is 01[3-9] plus 8 digits.
const normalizePhone = (phone) => {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) {
    digits = `0${digits.slice(3)}`;
  }
  return digits.length >= 6 ? digits : "";
};
const isValidBdPhone = (phone) => /^01[3-9]\d{8}$/.test(normalizePhone(phone));
const orderNumber = (order) => `#${String(order._id).slice(-6).toUpperCase()}`;
const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString([], {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

export default function App() {
  const [session, setSession] = useState(() => loadSession());
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [barcode, setBarcode] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [loyalty, setLoyalty] = useState(null);
  const [redeemBlocks, setRedeemBlocks] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [cashReceived, setCashReceived] = useState("");
  const [sale, setSale] = useState(null);
  const [saleCash, setSaleCash] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState("pos");
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [historyStatus, setHistoryStatus] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [customerInfo, setCustomerInfo] = useState(null);
  const [customerLookupDone, setCustomerLookupDone] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [notice, setNotice] = useState("");
  const barcodeRef = useRef(null);

  const refreshProducts = useCallback(async () => {
    if (!session?.shop) return;
    try {
      setProducts(await fetchProducts(session));
    } catch (err) {
      if (err.status === 401) {
        saveSession(null);
        setSession(null);
      } else {
        setError(err.message);
      }
    }
  }, [session]);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  // As the phone is typed: loyalty balance plus the customer's
  // details (name, order count, total spent, last order) when this
  // phone already belongs to a customer. The name fills itself in.
  useEffect(() => {
    setRedeemBlocks(0);
    const phone = customerPhone.trim();
    if (!session?.shop || phone.replace(/\D/g, "").length < 6) {
      setLoyalty(null);
      setCustomerInfo(null);
      setCustomerLookupDone(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      fetchLoyalty(session, phone)
        .then(setLoyalty)
        .catch(() => setLoyalty(null));
      fetchCustomers(session)
        .then((data) => {
          const match = (data.customers || []).find(
            (customer) =>
              normalizePhone(customer.phone) === normalizePhone(phone)
          );
          setCustomerInfo(match || null);
          setCustomerLookupDone(true);
          if (match?.name) {
            setCustomerName((current) => current || match.name);
          }
        })
        .catch(() => {
          setCustomerInfo(null);
          setCustomerLookupDone(false);
        });
    }, 450);
    return () => clearTimeout(timer);
  }, [customerPhone, session]);

  const refreshOrders = useCallback(async () => {
    if (!session?.shop) return;
    setOrdersLoading(true);
    try {
      const data = await fetchOrders(session);
      setOrders(
        [...data].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setOrdersLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (view === "history") refreshOrders();
  }, [view, refreshOrders]);

  const total = useMemo(
    () =>
      cart.reduce(
        (sum, line) => sum + effectivePrice(line.product) * line.quantity,
        0
      ),
    [cart]
  );
  const maxBlocks = Math.max(
    0,
    Math.min(
      Math.floor((loyalty?.balance || 0) / REDEEM_BLOCK),
      Math.floor(total / REDEEM_VALUE)
    )
  );
  const appliedBlocks = Math.min(redeemBlocks, maxBlocks);
  const discount = appliedBlocks * REDEEM_VALUE;
  const payable = Math.max(0, total - discount);
  const parsedCash =
    paymentMethod === "cash" && cashReceived !== ""
      ? Number(cashReceived)
      : null;
  const change =
    parsedCash !== null && Number.isFinite(parsedCash)
      ? parsedCash - payable
      : null;
  const earnPreview = customerPhone.trim()
    ? Math.floor(payable / 100)
    : 0;

  const addToCart = (product) => {
    setCart((current) => {
      const line = current.find((item) => item.product._id === product._id);
      if (line) {
        if (line.quantity >= product.stock) return current;
        return current.map((item) =>
          item.product._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return product.stock > 0 ? [...current, { product, quantity: 1 }] : current;
    });
  };

  const setQuantity = (productId, quantity) => {
    setCart((current) =>
      current
        .map((line) =>
          line.product._id === productId
            ? {
                ...line,
                quantity: Math.max(
                  0,
                  Math.min(quantity, line.product.stock)
                ),
              }
            : line
        )
        .filter((line) => line.quantity > 0)
    );
  };

  const handleBarcode = (event) => {
    event.preventDefault();
    const code = barcode.trim().toLowerCase();
    if (!code) return;
    const product = products.find(
      (item) => (item.barcode || "").toLowerCase() === code
    );
    if (product) {
      addToCart(product);
      setError("");
    } else {
      setError(`No product with barcode ${barcode.trim()}`);
    }
    setBarcode("");
    barcodeRef.current?.focus();
  };

  const completeSale = async () => {
    if (cart.length === 0 || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await createSale(session, {
        items: cart.map((line) => ({
          product: line.product._id,
          quantity: line.quantity,
        })),
        paymentMethod,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        pointsToRedeem: appliedBlocks * REDEEM_BLOCK,
      });
      setSale(result);
      setSaleCash(parsedCash);
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerInfo(null);
      setCustomerLookupDone(false);
      setLoyalty(null);
      setRedeemBlocks(0);
      setCashReceived("");
      refreshProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!session) {
    return (
      <Login
        onSignedIn={(next) => {
          saveSession(next);
          setSession(next);
        }}
      />
    );
  }

  if (!session.shop) {
    return (
      <div className="center-page">
        <div className="login-card">
          <h1>No shop found</h1>
          <p>
            This account has no shop yet. Create one from the StockSculpt
            website first, then sign in here.
          </p>
          <button
            className="btn btn-ghost"
            onClick={() => {
              saveSession(null);
              setSession(null);
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const filtered = products.filter((product) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      product.name.toLowerCase().includes(q) ||
      (product.barcode || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-tile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z"/><path d="m7 16.5-4.74-2.85"/><path d="m7 16.5 5-3"/><path d="M7 16.5v5.17"/><path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z"/><path d="m17 16.5-5-3"/><path d="m17 16.5 4.74-2.85"/><path d="M17 16.5v5.17"/><path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z"/><path d="M12 8 7.26 5.15"/><path d="m12 8 4.74-2.85"/><path d="M12 13.5V8"/></svg></span>
          <div>
            <strong>StockSculpt POS</strong>
            <small>
              {session.shop.name} · {session.email}
            </small>
          </div>
        </div>
        <nav className="view-tabs">
          <button
            className={view === "pos" ? "active" : ""}
            onClick={() => setView("pos")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 9h18M3 15h18M12 3v18"/></svg>
            POS
          </button>
          <button
            className={view === "history" ? "active" : ""}
            onClick={() => setView("history")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 3"/></svg>
            Order history
          </button>
        </nav>
        <div className="topbar-actions">
          <button
            className="btn btn-ghost"
            onClick={view === "history" ? refreshOrders : refreshProducts}
          >
            {view === "history" ? "Refresh orders" : "Refresh products"}
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              saveSession(null);
              setSession(null);
            }}
          >
            Sign out
          </button>
        </div>
      </header>

      {error && <div className="error-bar">{error}</div>}
      {notice && <div className="notice-bar">{notice}</div>}

      {view === "history" ? (
        <OrderHistory
          orders={orders}
          loading={ordersLoading}
          search={historySearch}
          setSearch={setHistorySearch}
          status={historyStatus}
          setStatus={setHistoryStatus}
          onSelect={setSelectedOrder}
        />
      ) : (
      <main className="layout">
        <section className="catalog">
          <form onSubmit={handleBarcode} className="barcode-row">
            <input
              ref={barcodeRef}
              autoFocus
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Scan or type a barcode, then Enter"
              className="input barcode-input"
            />
            <button className="btn btn-primary" type="submit">
              Add
            </button>
          </form>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or barcode"
            className="input"
          />
          <div className="product-list">
            <div className="product-list-head">
              <span className="col-product">Product</span>
              <span className="col-barcode">Barcode</span>
              <span className="col-price">Price</span>
              <span className="col-stock">Stock</span>
              <span className="col-add" />
            </div>
            {filtered.map((product) => {
              const inCart =
                cart.find((line) => line.product._id === product._id)
                  ?.quantity || 0;
              const low =
                product.stock <= (product.lowStockThreshold ?? 5);
              return (
                <button
                  key={product._id}
                  className="product-row"
                  disabled={product.stock === 0}
                  onClick={() => addToCart(product)}
                >
                  <span className="col-product">
                    <span className="product-avatar">
                      {product.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="product-info">
                      <strong>{product.name}</strong>
                      {product.category && <small>{product.category}</small>}
                    </span>
                    {inCart > 0 && (
                      <span className="in-cart">In sale: {inCart}</span>
                    )}
                  </span>
                  <span className="col-barcode">
                    {product.barcode || "—"}
                  </span>
                  <span className="col-price">
                    <strong>{money(effectivePrice(product))}</strong>
                    {effectivePrice(product) < product.price && (
                      <small className="was-price">
                        {money(product.price)}
                      </small>
                    )}
                  </span>
                  <span className="col-stock">
                    <span
                      className={`stock-chip${product.stock === 0 ? " out" : low ? " low" : ""}`}
                    >
                      {product.stock === 0
                        ? "Out of stock"
                        : `${product.stock} in stock`}
                    </span>
                  </span>
                  <span className="col-add">
                    <span className="add-btn">+</span>
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="muted product-list-empty">No products match.</p>
            )}
          </div>
        </section>

        <aside className="cart-panel">
          <h2>Current sale</h2>
          <div className="customer-section">
            <div className="row">
              <strong>Customer</strong>
              <button
                className="btn btn-ghost btn-small"
                onClick={() => setShowNewCustomer(true)}
              >
                + New customer
              </button>
            </div>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer name (optional)"
              className="input"
            />
            <input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Customer phone — for loyalty points"
              className="input"
            />
            {customerInfo ? (
              <div className="customer-card">
                <div className="row">
                  <strong>{customerInfo.name || "Customer"}</strong>
                  <span className="points-chip">
                    {customerInfo.loyaltyPoints ?? loyalty?.balance ?? 0} pts
                  </span>
                </div>
                <p className="muted small">
                  {customerInfo.phone} · {customerInfo.orderCount} order
                  {customerInfo.orderCount === 1 ? "" : "s"} ·{" "}
                  {money(customerInfo.totalSpent)} spent
                  {customerInfo.lastOrderAt
                    ? ` · last order ${formatDateTime(customerInfo.lastOrderAt)}`
                    : " · no orders yet"}
                </p>
                {(customerInfo.loyaltyPoints ?? 0) >= REDEEM_BLOCK && (
                  <p className="green small">
                    Redeem ready — {REDEEM_BLOCK} pts = {money(REDEEM_VALUE)}{" "}
                    off
                  </p>
                )}
                {customerInfo.pointsExpiringSoon > 0 && (
                  <p className="warn">
                    {customerInfo.pointsExpiringSoon} points expire within
                    30 days
                  </p>
                )}
              </div>
            ) : customerLookupDone && isValidBdPhone(customerPhone) ? (
              <p className="muted small">
                No customer with this number yet.{" "}
                <button
                  className="link-btn"
                  onClick={() => setShowNewCustomer(true)}
                >
                  Create customer
                </button>{" "}
                to save their details for loyalty points.
              </p>
            ) : customerPhone.trim() &&
              customerPhone.replace(/\D/g, "").length >= 6 &&
              !isValidBdPhone(customerPhone) ? (
              <p className="warn">
                Enter a valid Bangladeshi mobile number (01XXXXXXXXX).
              </p>
            ) : null}
          </div>

          {cart.length === 0 ? (
            <p className="muted">
              Scan a barcode or tap a product to start the sale.
            </p>
          ) : (
            <>
              <div className="cart-lines">
                {cart.map((line) => (
                  <div key={line.product._id} className="cart-line">
                    <div className="cart-line-info">
                      <strong>{line.product.name}</strong>
                      <small>{money(effectivePrice(line.product))} each</small>
                    </div>
                    <div className="qty">
                      <button
                        onClick={() =>
                          setQuantity(line.product._id, line.quantity - 1)
                        }
                      >
                        −
                      </button>
                      <input
                        value={line.quantity}
                        inputMode="numeric"
                        onChange={(e) =>
                          setQuantity(
                            line.product._id,
                            Number(e.target.value) || 0
                          )
                        }
                      />
                      <button
                        onClick={() =>
                          setQuantity(line.product._id, line.quantity + 1)
                        }
                      >
                        +
                      </button>
                    </div>
                    <strong className="line-total">
                      {money(effectivePrice(line.product) * line.quantity)}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="totals">
                <div className="row">
                  <span>Total</span>
                  <strong>{money(total)}</strong>
                </div>
                {appliedBlocks > 0 && (
                  <>
                    <div className="row green">
                      <span>
                        Points discount ({appliedBlocks * REDEEM_BLOCK} pts)
                      </span>
                      <strong>-{money(discount)}</strong>
                    </div>
                    <div className="row payable">
                      <span>Payable</span>
                      <strong>{money(payable)}</strong>
                    </div>
                  </>
                )}
              </div>

              {loyalty && (
                <div className="loyalty-box">
                  <div className="row">
                    <strong>★ Loyalty points</strong>
                    <span className="points-chip">{loyalty.balance} pts</span>
                  </div>
                  {loyalty.expiringSoon > 0 && (
                    <p className="warn">
                      {loyalty.expiringSoon} points expire within 30 days
                    </p>
                  )}
                  {maxBlocks > 0 ? (
                    <div className="row">
                      <span className="muted">
                        Redeem {REDEEM_BLOCK} pts = {money(REDEEM_VALUE)} off
                      </span>
                      <span className="qty">
                        <button
                          disabled={appliedBlocks === 0}
                          onClick={() =>
                            setRedeemBlocks(Math.max(0, appliedBlocks - 1))
                          }
                        >
                          −
                        </button>
                        <span className="redeem-value">
                          {appliedBlocks * REDEEM_BLOCK} pts
                        </span>
                        <button
                          disabled={appliedBlocks >= maxBlocks}
                          onClick={() => setRedeemBlocks(appliedBlocks + 1)}
                        >
                          +
                        </button>
                      </span>
                    </div>
                  ) : (
                    <p className="muted small">
                      {loyalty.balance >= REDEEM_BLOCK
                        ? "Bill is too small to redeem points."
                        : `Needs ${REDEEM_BLOCK} points to redeem.`}
                    </p>
                  )}
                  {earnPreview > 0 && (
                    <p className="green small">
                      This sale earns {earnPreview} point
                      {earnPreview === 1 ? "" : "s"}
                    </p>
                  )}
                </div>
              )}

              <div className="pay-toggle">
                <button
                  className={paymentMethod === "cash" ? "active" : ""}
                  onClick={() => setPaymentMethod("cash")}
                >
                  Cash
                </button>
                <button
                  className={paymentMethod === "card" ? "active" : ""}
                  onClick={() => setPaymentMethod("card")}
                >
                  Card
                </button>
              </div>

              {paymentMethod === "cash" && (
                <>
                  <input
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    placeholder="Cash received"
                    inputMode="decimal"
                    className="input"
                  />
                  {change !== null && (
                    <div className={`row ${change < 0 ? "red" : "green"}`}>
                      <strong>{change < 0 ? "Short by" : "Change due"}</strong>
                      <strong>{money(Math.abs(change))}</strong>
                    </div>
                  )}
                </>
              )}

              <button
                className="btn btn-primary btn-big"
                disabled={busy}
                onClick={completeSale}
              >
                {busy ? "Completing..." : `Complete sale · ${money(payable)}`}
              </button>
            </>
          )}
        </aside>
      </main>
      )}

      {selectedOrder && (
        <OrderDetail
          order={selectedOrder}
          shop={session.shop}
          onClose={() => setSelectedOrder(null)}
          onCancelled={async () => {
            setSelectedOrder(null);
            setNotice(`Order ${orderNumber(selectedOrder)} cancelled — stock and points reversed.`);
            await refreshOrders();
            refreshProducts();
          }}
          session={session}
          setError={setError}
        />
      )}

      {showNewCustomer && (
        <NewCustomer
          session={session}
          initialName={customerName}
          initialPhone={customerPhone}
          onClose={() => setShowNewCustomer(false)}
          onCreated={(customer, existed) => {
            setShowNewCustomer(false);
            setCustomerName(customer.name);
            setCustomerPhone(customer.phone);
            setNotice(
              existed
                ? `${customer.name} (${customer.phone}) is already a customer — details loaded.`
                : `Customer ${customer.name} (${customer.phone}) created.`
            );
          }}
        />
      )}

      {sale && (
        <div className="modal-backdrop">
          <div className="modal">
            <h2>Sale complete</h2>
            <p className="muted">
              Order #{String(sale._id).slice(-6).toUpperCase()} ·{" "}
              {money(sale.totalPrice)}
              {sale.loyalty &&
                ` · +${sale.loyalty.earned} pts (balance ${sale.loyalty.balance})`}
            </p>
            <Receipt order={sale} shop={session.shop} cashReceived={saleCash} />
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={() => window.print()}>
                Print receipt
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setSale(null);
                  setSaleCash(null);
                  barcodeRef.current?.focus();
                }}
              >
                New sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Login({ onSignedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState("pos");
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [historyStatus, setHistoryStatus] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [customerInfo, setCustomerInfo] = useState(null);
  const [customerLookupDone, setCustomerLookupDone] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [notice, setNotice] = useState("");

  const submit = async (event, demo = false) => {
    event?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const session = await signIn(
        demo ? "demo@stocksculpt.app" : email.trim(),
        demo ? "Demo1234" : password
      );
      onSignedIn(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="center-page">
      <div className="login-shell">
        <section className="login-hero">
          <div className="brand">
            <span className="brand-tile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z"/><path d="m7 16.5-4.74-2.85"/><path d="m7 16.5 5-3"/><path d="M7 16.5v5.17"/><path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z"/><path d="m17 16.5-5-3"/><path d="m17 16.5 4.74-2.85"/><path d="M17 16.5v5.17"/><path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z"/><path d="M12 8 7.26 5.15"/><path d="m12 8 4.74-2.85"/><path d="M12 13.5V8"/></svg></span>
            <div>
              <strong>StockSculpt POS</strong>
              <small>Counter app for shop staff</small>
            </div>
          </div>
          <h1>
            Run your counter
            <br />
            <span>like a supershop.</span>
          </h1>
          <p>
            Barcode sales, customer loyalty points and thermal receipts —
            synced live with your StockSculpt shop.
          </p>
          <div className="login-points">
            <span><i>✓</i> Scan, sell and print in seconds</span>
            <span><i>★</i> Loyalty points earn &amp; redeem at the till</span>
            <span><i>↺</i> Full order history with reprint &amp; cancel</span>
          </div>
        </section>
        <form className="login-card" onSubmit={submit}>
          <h2>Welcome back</h2>
          <p className="login-sub">
            Sign in with the same email and password as the website.
          </p>
          {error && <div className="error-bar">{error}</div>}
          <input
            className="input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            autoFocus
          />
          <input
            className="input"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
          />
          <button className="btn btn-primary btn-big" disabled={busy}>
            {busy ? "Signing in..." : "Sign in →"}
          </button>
          <div className="login-divider">or</div>
          <button
            type="button"
            className="btn btn-ghost btn-big"
            disabled={busy}
            onClick={(e) => submit(e, true)}
          >
            Try the demo shop
          </button>
        </form>
      </div>
    </div>
  );
}

function Receipt({ order, shop, cashReceived }) {
  const change =
    cashReceived !== null && cashReceived !== undefined
      ? cashReceived - order.totalPrice
      : null;
  return (
    <div className="receipt" id="receipt-print">
      <div className="receipt-shop">{shop?.name || "StockSculpt"}</div>
      {shop?.location && <div className="receipt-center">{shop.location}</div>}
      <div className="receipt-divider" />
      <div className="row">
        <span>Order #{String(order._id).slice(-6).toUpperCase()}</span>
        <span>{new Date(order.createdAt).toLocaleDateString()}</span>
      </div>
      {order.customerName && <div>Customer: {order.customerName}</div>}
      {order.customerPhone && <div>Phone: {order.customerPhone}</div>}
      <div className="receipt-divider" />
      {(order.products || []).map((item, index) => (
        <div key={index} className="receipt-item">
          <div>{item.product?.name || "Unknown product"}</div>
          <div className="row">
            <span>
              {item.quantity} x {money(effectivePrice(item.product || {}))}
            </span>
            <span>
              {money(effectivePrice(item.product || {}) * item.quantity)}
            </span>
          </div>
        </div>
      ))}
      <div className="receipt-divider" />
      <div className="row receipt-total">
        <span>TOTAL</span>
        <span>{money(order.totalPrice)}</span>
      </div>
      {order.pointsRedeemed > 0 && (
        <div className="row">
          <span>Points redeemed ({order.pointsRedeemed} pts)</span>
          <span>-{money(order.loyaltyDiscount)}</span>
        </div>
      )}
      {order.paymentMethod && (
        <div>
          Payment:{" "}
          {order.paymentMethod.charAt(0).toUpperCase() +
            order.paymentMethod.slice(1)}
        </div>
      )}
      {change !== null && (
        <>
          <div className="row">
            <span>Cash received</span>
            <span>{money(cashReceived)}</span>
          </div>
          <div className="row">
            <strong>{change < 0 ? "Short by" : "Change"}</strong>
            <strong>{money(Math.abs(change))}</strong>
          </div>
        </>
      )}
      {order.loyalty && (
        <>
          <div className="row">
            <span>Points earned</span>
            <span>+{order.loyalty.earned}</span>
          </div>
          <div className="row">
            <span>Points balance</span>
            <span>{order.loyalty.balance} pts</span>
          </div>
        </>
      )}
      <div className="receipt-divider" />
      <div className="receipt-note">
        Note: Goods once sold cannot be returned or exchanged. Please
        check your items before leaving the shop.
      </div>
      <div className="receipt-center receipt-thanks">
        Thank you for shopping with us!
      </div>
    </div>
  );
}

function OrderHistory({ orders, loading, search, setSearch, status, setStatus, onSelect }) {
  const today = new Date().toDateString();
  const todayOrders = orders.filter(
    (order) => new Date(order.createdAt).toDateString() === today
  );
  const todayTotal = todayOrders
    .filter((order) => order.orderStatus === "completed")
    .reduce((sum, order) => sum + (Number(order.totalPrice) || 0), 0);
  const q = search.trim().toLowerCase();
  const filtered = orders.filter((order) => {
    if (status !== "all" && order.orderStatus !== status) return false;
    if (!q) return true;
    return (
      orderNumber(order).toLowerCase().includes(q) ||
      (order.customerName || "").toLowerCase().includes(q) ||
      (order.customerPhone || "").replace(/\D/g, "").includes(q.replace(/\D/g, "") || q) ||
      (order.products || []).some((item) =>
        (item.product?.name || "").toLowerCase().includes(q)
      )
    );
  });

  return (
    <main className="history">
      <div className="history-summary">
        <div className="summary-card">
          <small>Today's orders</small>
          <strong>{todayOrders.length}</strong>
        </div>
        <div className="summary-card">
          <small>Today's completed sales</small>
          <strong>{money(todayTotal)}</strong>
        </div>
        <div className="summary-card">
          <small>All orders</small>
          <strong>{orders.length}</strong>
        </div>
      </div>

      <div className="history-controls">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order #, customer name, phone or product"
          className="input"
        />
        <div className="status-tabs">
          {["all", "completed", "pending", "canceled"].map((value) => (
            <button
              key={value}
              className={status === value ? "active" : ""}
              onClick={() => setStatus(value)}
            >
              {value.charAt(0).toUpperCase() + value.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="product-list">
        <div className="history-head">
          <span>Order</span>
          <span>Customer</span>
          <span>Items</span>
          <span>Payment</span>
          <span className="col-price">Total</span>
          <span>Status</span>
        </div>
        {filtered.map((order) => (
          <button
            key={order._id}
            className="history-row"
            onClick={() => onSelect(order)}
          >
            <span className="product-info">
              <strong>{orderNumber(order)}</strong>
              <small>{formatDateTime(order.createdAt)}</small>
            </span>
            <span className="product-info">
              <strong>{order.customerName || "Walk-in"}</strong>
              {order.customerPhone && <small>{order.customerPhone}</small>}
            </span>
            <span className="muted">
              {(order.products || []).reduce(
                (sum, item) => sum + (item.quantity || 0),
                0
              )}{" "}
              item
              {(order.products || []).reduce(
                (sum, item) => sum + (item.quantity || 0),
                0
              ) === 1
                ? ""
                : "s"}
              {order.source === "pos" ? " · POS" : " · Manual"}
            </span>
            <span className="muted">
              {order.paymentMethod
                ? order.paymentMethod.charAt(0).toUpperCase() +
                  order.paymentMethod.slice(1)
                : "—"}
            </span>
            <span className="col-price">
              <strong>{money(order.totalPrice)}</strong>
              {order.pointsRedeemed > 0 && (
                <small className="was-price">
                  {order.pointsRedeemed} pts redeemed
                </small>
              )}
            </span>
            <span>
              <span className={`status-chip ${order.orderStatus}`}>
                {order.orderStatus}
              </span>
            </span>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="muted product-list-empty">
            {loading ? "Loading orders..." : "No orders match."}
          </p>
        )}
      </div>
    </main>
  );
}

function OrderDetail({ order, shop, session, onClose, onCancelled, setError }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    setBusy(true);
    try {
      await cancelOrder(session, order._id);
      await onCancelled();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>
          Order {orderNumber(order)}{" "}
          <span className={`status-chip ${order.orderStatus}`}>
            {order.orderStatus}
          </span>
        </h2>
        <p className="muted">
          {formatDateTime(order.createdAt)}
          {order.createdBy?.name ? ` · by ${order.createdBy.name}` : ""}
          {order.source === "pos" ? " · POS sale" : " · Manual order"}
        </p>
        {(order.customerName || order.customerPhone) && (
          <p className="muted">
            Customer: {order.customerName || "—"}
            {order.customerPhone ? ` · ${order.customerPhone}` : ""}
          </p>
        )}
        <Receipt order={order} shop={shop} cashReceived={null} />
        {order.pointsEarned > 0 && (
          <p className="green small">
            Points earned on this order: +{order.pointsEarned} pts
          </p>
        )}
        {confirming ? (
          <>
            <p className="warn">
              Cancel this order? Stock goes back and loyalty points from
              this order are reversed.
            </p>
            <div className="modal-actions">
              <button className="btn btn-danger" disabled={busy} onClick={cancel}>
                {busy ? "Cancelling..." : "Yes, cancel order"}
              </button>
              <button
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => setConfirming(false)}
              >
                Keep order
              </button>
            </div>
          </>
        ) : (
          <div className="modal-actions">
            <button className="btn btn-primary" onClick={() => window.print()}>
              Print receipt
            </button>
            {order.orderStatus !== "canceled" && (
              <button
                className="btn btn-ghost btn-danger-text"
                onClick={() => setConfirming(true)}
              >
                Cancel order
              </button>
            )}
            <button className="btn btn-ghost" onClick={onClose}>
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function NewCustomer({ session, initialName, initialPhone, onClose, onCreated }) {
  const [name, setName] = useState(initialName || "");
  const [phone, setPhone] = useState(initialPhone || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const phoneValid = isValidBdPhone(phone);

  const submit = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Customer name is required.");
      return;
    }
    if (!phoneValid) {
      setError(
        "Enter a valid Bangladeshi mobile number (01XXXXXXXXX, e.g. 01712345678)."
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await createCustomer(session, {
        name: name.trim(),
        phone: phone.trim(),
      });
      onCreated(result.customer, result.existed);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <form className="modal" onSubmit={submit}>
        <h2>New customer</h2>
        <p className="muted">
          Save the customer's name and mobile number so their loyalty
          points and order history stay together.
        </p>
        {error && <div className="error-bar">{error}</div>}
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Customer name"
          autoFocus
        />
        <input
          className="input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Mobile number (01XXXXXXXXX)"
          inputMode="tel"
        />
        {phone.trim() && !phoneValid && (
          <p className="warn">
            This is not a valid Bangladeshi mobile number yet — it should
            look like 01712345678.
          </p>
        )}
        {phoneValid && (
          <p className="green small">Valid number: {normalizePhone(phone)}</p>
        )}
        <div className="modal-actions">
          <button className="btn btn-primary" disabled={busy || !phoneValid}>
            {busy ? "Saving..." : "Create customer"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
