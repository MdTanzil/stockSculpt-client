import { API_BASE, FIREBASE_API_KEY } from "./config";

// Session handling mirrors the web client: Firebase proves who the
// staff member is, then the StockSculpt server mints its own JWT
// (POST /api/auth/login) which authorizes every API call.
const SESSION_KEY = "stocksculpt-desktop-session";

export const loadSession = () => {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
};

export const saveSession = (session) => {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
};

const request = async (path, { token, method = "GET", body } = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || data.message || `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return data;
};

export const signIn = async (email, password) => {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error("Wrong email or password.");
  }
  const { accessToken } = await request("/auth/login", {
    method: "POST",
    body: { email: data.email, provider: "google", idToken: data.idToken },
  });
  const shop = await request("/shop/user", { token: accessToken });
  return {
    token: accessToken,
    email: data.email,
    name: data.displayName || "",
    shop: shop?._id ? shop : shop?.shop || null,
  };
};

export const fetchProducts = (session) =>
  request(`/shop/${session.shop._id}/products`, { token: session.token });

export const fetchLoyalty = (session, phone) =>
  request(`/shop/${session.shop._id}/loyalty/${encodeURIComponent(phone)}`, {
    token: session.token,
  });

export const createSale = (session, payload) =>
  request("/order/pos", { token: session.token, method: "POST", body: payload });

export const fetchOrders = (session) =>
  request(`/shop/${session.shop._id}/orders`, { token: session.token });

export const fetchCustomers = (session) =>
  request(`/shop/${session.shop._id}/customers`, { token: session.token });

export const createCustomer = (session, payload) =>
  request(`/shop/${session.shop._id}/customer`, {
    token: session.token,
    method: "POST",
    body: payload,
  });

export const cancelOrder = (session, orderId) =>
  request(`/order/${orderId}`, {
    token: session.token,
    method: "PUT",
    body: { orderStatus: "canceled" },
  });
