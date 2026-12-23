# StockSculpt POS — Desktop

Lightweight **Windows counter app** for shop staff (Tauri 2 + React, ~2 MB
installer). Same server as the web app — products, stock, orders and
loyalty points stay in sync everywhere.

## 📥 Download

**[StockSculpt.POS_0.1.0_x64-setup.exe](https://github.com/MdTanzil/stockSculpt-client/releases/download/desktop-v0.1.0/StockSculpt.POS_0.1.0_x64-setup.exe)**
from [GitHub Releases](https://github.com/MdTanzil/stockSculpt-client/releases/tag/desktop-v0.1.0).
SmartScreen may warn (no code-signing certificate yet): **More info → Run anyway**.

## Features

- 🔐 Staff sign-in (same email/password as web) + one-click demo shop
- 🔍 Barcode scan (USB scanner or type + Enter), search, tap-to-add product list
- ⭐ **Loyalty points** — type a phone number: customer details + balance
  appear, name auto-fills; redeem 100 pts = 75 off; earn 1 pt per 100 paid
- 👤 Create customer at the counter with a validated BD mobile number
- 🧾 **Order history** — today's summary, search, status filter,
  receipt reprint, cancel order (stock + points reversed)
- 💵 Cash received + change due calculator, cash/card recording
- 🖨️ Thermal receipt (80mm) with points redeemed / earned / balance

## Development

```bash
npm install
npm run tauri dev   # desktop window with hot reload
npm run dev         # frontend only, browser at localhost:1420
```

Needs Rust (rustup) and, on Windows, MSVC build tools + WebView2
(preinstalled on Windows 10/11) — see https://tauri.app/start/prerequisites/

## Building the installer

```bash
npx tauri icon app-icon.svg   # generate icons (once)
npm run tauri build           # .exe + .msi in src-tauri/target/release/bundle/
```

No local Windows setup needed: GitHub Actions
(`.github/workflows/build-desktop-windows.yml`) builds on every push
touching `desktop/**` (or manually from the Actions tab) and publishes
the installer to the **desktop-v0.1.0** Release automatically.
