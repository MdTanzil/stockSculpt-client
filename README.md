# StockSculpt — Client

**Inventory management for small shops** — products, orders, POS,
loyalty points, suppliers and reports in one dashboard.

| | |
|---|---|
| 🌐 Live site | https://stocksculpt.web.app/ |
| 🖥️ Desktop POS | [Download for Windows](https://github.com/MdTanzil/stockSculpt-client/releases/tag/desktop-v0.1.0) · [details](desktop/README.md) |
| 🔌 API | https://stock-sculpt-server.vercel.app/api/ ([server repo](https://github.com/MdTanzil/stockSculpt-server)) |
| 🧪 Demo | `demo@stocksculpt.app` / `Demo1234` — or click **Login as Demo User** |

> The demo shop is shared: anyone signed in as the demo user can change its data.

## Features

### 📦 Products
- Add / edit / delete / duplicate, search, category + low-stock + expiry filters, sortable columns
- Per-product low-stock threshold (default 5) with badges and dashboard alerts
- Discount price — POS, orders and reports use it; receipts show "You saved"
- **Batch expiry tracking** — one row per carton (quantity + expiry date);
  sales deduct earliest-expiry first (FEFO); near-expiry badges
- Barcode per product (unique per shop), CSV import (with per-row errors) and export
- **Barcode label printing** — printable label sheet (name, price, scannable barcode)
- **Expired batch write-off** — one click removes expired cartons from stock (manager+, audit-logged)

### 🛒 Orders & POS
- Orders check and decrement stock; cancelling or deleting gives it back
- Search, status + date-range filters, CSV export
- **POS register** — scan barcode (USB scanner, camera, or type), tap to add,
  typed quantities, cash change calculator, thermal receipt (80mm) + PDF
- **Loyalty points** — phone number on a sale earns 1 point per 100 paid;
  100 points = 75 off; points expire after 1 year
- PDF invoices and receipts with customer name/phone and "Prepared by"
- Bill discount, VAT/tax rate (Settings), held sales, shop currency symbol (Settings)
- **End-of-day summary (Z-report)** — today's sales, cash vs card, loyalty discount, top items; printable

### 👥 Customers & team
- Customers page — order count, total spent, **points balance** with
  "Redeem ready" badge, last order; counter-registered customers included
- Staff roles per shop: **Owner · Manager · Staff · Viewer** (viewers read-only)
- Activity log — who changed what, with before → after details

### 🚚 Suppliers & purchase orders
- Supplier records with search + CSV export
- Purchase orders: draft → ordered → received (receiving adds stock,
  with optional per-line expiry date); PDF download/print
- One-click restock from the dashboard's low-stock warning

### 📊 Reports & dashboard
- Revenue chart (6 months), KPI cards, low-stock banner, recent orders
- Sales by product / category / month, best sellers, inventory valuation
- **Expenses page** — rent/salary/utility tracking; Reports shows expenses + net profit
- **Cost price + margin** — optional per product; margin in table, estimated profit in Reports
- **Supplier due tracking** — record PO payments, Unpaid/Partial/Paid, total due per supplier
- **Expiry report** — dated batches soonest-first, days left, value at risk
- Date-range filter, CSV + PDF export; dark mode

### 💳 Plans & payments
| Plan | Price | Products |
|---|---|---|
| Free | $0 | 3 |
| Starter | $10/mo | 200 |
| Company | $20/mo | 450 |
| Enterprise | $50/mo | 1,500 |

Yearly billing = 2 months free. Stripe checkout (test mode — try `4242 4242 4242 4242`).
Free covers products, orders, dashboard and invoices; POS, barcode scanning,
reports, suppliers, purchase orders and staff roles are paid features.
A paid plan gets a 5-day grace period after its end date, then drops to Free —
products are never deleted, only adding new ones is blocked over the limit.

### 🛡️ Admin panel
Platform stats, manage shops / users / plans, set any shop's plan and period.

## Tech stack

React 18 · Vite 5 · React Router 6 · MUI 9 + Tailwind · Firebase Auth ·
TanStack Query · Stripe · jsPDF · Framer Motion

Design: Inter, blue `#2563eb` on slate, deep navy `#0b1f35`, light + dark.
Landing = Tailwind with shadcn-style tokens (`src/index.css`);
dashboard = MUI theme (`src/theme.js`); brand mark in `src/components/Brand.jsx`.

## Getting started

```bash
npm install
npm run dev        # talks to the production API by default
```

Optional env var: `VITE_STRIPE_PUBLISHABLE_KEY` (a test key is built in as
fallback; only needed for a live key). See `.env.example`.

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run preview` | Preview the build |

## Deployment

Pushes to `main` deploy to **Firebase Hosting** (project `stocksculpt`)
via GitHub Actions. Desktop installer builds publish to
[GitHub Releases](https://github.com/MdTanzil/stockSculpt-client/releases).

## Project structure

```
src/
├── components/   # Shared UI, brand, receipts
├── firebase/     # Firebase config
├── hooks/        # API + shop hooks
├── layouts/      # Main, dashboard, admin shells
├── pages/        # Home, subscription, dashboard, admin
├── provider/     # Auth provider
├── router/       # Routes
└── utils/        # Pricing, loyalty, CSV, PDF helpers
desktop/          # Tauri Windows POS app (see desktop/README.md)
```
