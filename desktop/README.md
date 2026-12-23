# StockSculpt POS — Desktop

Lightweight Windows counter app for shop staff, built with
[Tauri 2](https://tauri.app) + React. It talks to the same
StockSculpt server as the web app
([stockSculpt-client](https://github.com/MdTanzil/stockSculpt-client) /
[stockSculpt-server](https://github.com/MdTanzil/stockSculpt-server)),
so products, stock, orders and loyalty points stay in sync everywhere.

## Features

- Staff sign-in (same email/password as the web app) + demo shop button
- Barcode scan (USB scanner or type + Enter) or tap products to add
- Search by name or barcode, quantity steppers / typed quantities
- Customer loyalty points: typing a phone number shows the
  customer's details (name auto-fills, order count, total spent,
  last order) and points balance; redeem 100 points for 75 off
  (whole blocks, minimum 100), earn 1 point per full 100 paid,
  points expire after one year
- Create a customer from the POS with a validated Bangladeshi mobile
  number (01XXXXXXXXX; +880 spellings fold to the same customer)
- Order history tab: today's orders/sales summary, search by order
  number, customer, phone or product, status filter, order detail
  with receipt reprint and cancel (stock + points reversed)
- Cash received + change due calculator, cash/card recording
- Supershop-style thermal receipt (80mm) with print button; receipt
  shows points redeemed, earned and the new balance

## Development

```bash
npm install
npm run tauri dev     # desktop window with hot reload
npm run dev           # frontend only, in a browser at localhost:1420
```

Requires Rust (rustup) and, on Windows, the MSVC build tools +
WebView2 (preinstalled on Windows 10/11). See
https://tauri.app/start/prerequisites/

## Building the Windows installer

```bash
npx tauri icon app-icon.svg   # generate platform icons (once)
npm run tauri build
```

Produces an NSIS installer (`.exe`) and MSI under
`src-tauri/target/release/bundle/`. The app itself is a few MB —
Tauri uses the system WebView2 instead of bundling a browser.

A GitHub Actions workflow (`.github/workflows/build-desktop-windows.yml` in the client repo)
builds the installer on a Windows runner and uploads it as a
downloadable artifact (`StockSculpt-POS-Windows`, containing the
NSIS `.exe` and `.msi`), so no local Windows build setup is needed.
It runs on pushes that touch `desktop/**` and can also be started
manually from the Actions tab ("Build desktop Windows installer" →
"Run workflow"). Each build also publishes the installer to the
GitHub Release **StockSculpt POS Desktop** (tag `desktop-v0.1.0`),
so staff can download the `.exe` straight from the Releases page.
