import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createSale,
  fetchLoyalty,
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

  // Loyalty balance lookup as the phone is typed.
  useEffect(() => {
    setRedeemBlocks(0);
    const phone = customerPhone.trim();
    if (!session?.shop || phone.replace(/\D/g, "").length < 6) {
      setLoyalty(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      fetchLoyalty(session, phone)
        .then(setLoyalty)
        .catch(() => setLoyalty(null));
    }, 450);
    return () => clearTimeout(timer);
  }, [customerPhone, session]);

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
          <span className="brand-tile">▦</span>
          <div>
            <strong>StockSculpt POS</strong>
            <small>
              {session.shop.name} · {session.email}
            </small>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="btn btn-ghost" onClick={refreshProducts}>
            Refresh products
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
      <form className="login-card" onSubmit={submit}>
        <div className="brand brand-center">
          <span className="brand-tile">▦</span>
          <div>
            <strong>StockSculpt POS</strong>
            <small>Counter app for shop staff</small>
          </div>
        </div>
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
          {busy ? "Signing in..." : "Sign in"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={busy}
          onClick={(e) => submit(e, true)}
        >
          Try the demo shop
        </button>
      </form>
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
