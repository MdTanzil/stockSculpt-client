import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Check,
  ClipboardList,
  LayoutDashboard,
  Package,
  ScanBarcode,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Truck,
} from "lucide-react";
import { Link } from "react-router-dom";

// Landing hero in the 21st.dev / shadcn style: announcement badge,
// gradient headline, dual CTA, trust points and a product preview
// built from the app's own UI patterns (sidebar, stat cards, chart,
// recent orders) so visitors see the real dashboard before signing up.
const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
};

const sidebarItems = [
  { icon: LayoutDashboard, label: "Dashboard", active: true },
  { icon: Package, label: "Products" },
  { icon: ClipboardList, label: "Orders" },
  { icon: ShoppingCart, label: "Point of Sale" },
  { icon: ScanBarcode, label: "Scan" },
  { icon: Truck, label: "Suppliers" },
  { icon: BarChart3, label: "Reports" },
];

const stats = [
  { label: "Total Products", value: "128", delta: "+12 this month" },
  { label: "Total Orders", value: "342", delta: "+8.2% vs last month" },
  { label: "Revenue", value: "$12,480", delta: "+15.4% vs last month" },
  { label: "Low Stock", value: "3 items", delta: "Restock suggested" },
];

const bars = [38, 52, 44, 63, 57, 78, 70, 92];

const recentOrders = [
  { id: "#8DDFFC", items: "3 items", total: "$117.00", status: "Completed" },
  { id: "#8DE00A", items: "1 item", total: "$59.00", status: "Completed" },
  { id: "#8DE014", items: "3 items", total: "$269.00", status: "Pending" },
];

const Hero = () => {
  return (
    <section className="relative overflow-hidden">
      {/* Background: soft grid + brand glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.55)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.55)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,black,transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full bg-blue-500/15 blur-3xl dark:bg-blue-500/20"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div {...fadeUp} transition={{ duration: 0.5 }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-[13px] font-medium text-muted-foreground shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              Inventory, POS and reports — in one place
            </span>
          </motion.div>

          <motion.h1
            {...fadeUp}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
          >
            Run your shop from{" "}
            <span className="bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-500 bg-clip-text text-transparent dark:from-blue-400 dark:via-sky-400 dark:to-cyan-400">
              one dashboard
            </span>
          </motion.h1>

          <motion.p
            {...fadeUp}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground"
          >
            StockSculpt helps small shop owners manage products, stock
            levels, orders and sales without the spreadsheet chaos. Create
            your shop, add products, track every order — and start free.
          </motion.p>

          <motion.div
            {...fadeUp}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link
              to="/register"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 text-[15px] font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 hover:shadow-blue-600/35 sm:w-auto"
            >
              Start free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-7 text-[15px] font-semibold text-foreground shadow-sm transition hover:bg-accent sm:w-auto"
            >
              Explore features
            </Link>
          </motion.div>

          <motion.ul
            {...fadeUp}
            transition={{ duration: 0.55, delay: 0.32 }}
            className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground"
          >
            {["Free plan included", "No credit card needed", "Set up in minutes"].map(
              (point) => (
                <li key={point} className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-500" />
                  {point}
                </li>
              )
            )}
          </motion.ul>
        </div>

        {/* Product preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="relative mx-auto mt-16 max-w-5xl"
        >
          <div
            aria-hidden
            className="absolute -inset-x-8 -top-8 bottom-0 rounded-[32px] bg-gradient-to-b from-blue-500/12 to-transparent blur-2xl"
          />
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-slate-900/10 dark:shadow-black/40">
            {/* Window chrome */}
            <div className="flex items-center gap-2 border-b border-border bg-muted/60 px-4 py-3">
              <span className="h-3 w-3 rounded-full bg-red-400" />
              <span className="h-3 w-3 rounded-full bg-amber-400" />
              <span className="h-3 w-3 rounded-full bg-emerald-400" />
              <span className="ml-3 hidden rounded-md bg-background px-3 py-1 text-xs text-muted-foreground sm:block">
                stocksculpt.web.app/dashboard
              </span>
            </div>

            <div className="flex text-left">
              {/* Mini sidebar */}
              <div className="hidden w-48 shrink-0 flex-col gap-1 border-r border-border p-3 md:flex">
                <div className="mb-2 flex items-center gap-2 px-2 py-1">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-sky-500 text-white">
                    <Boxes className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    Stock<span className="text-blue-600 dark:text-blue-400">Sculpt</span>
                  </span>
                </div>
                {sidebarItems.map((item) => (
                  <span
                    key={item.label}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium ${
                      item.active
                        ? "bg-blue-600/10 text-blue-700 dark:text-blue-300"
                        : "text-muted-foreground"
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </span>
                ))}
              </div>

              {/* Mini dashboard */}
              <div className="min-w-0 flex-1 space-y-4 bg-background/60 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-foreground">
                      Welcome back
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Here is a quick overview of your shop.
                    </p>
                  </div>
                  <span className="hidden items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 sm:flex">
                    <TrendingUp className="h-3.5 w-3.5" />
                    Sales up 15%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-border bg-card p-3.5"
                    >
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        {stat.label}
                      </p>
                      <p className="mt-1 text-xl font-bold text-foreground">
                        {stat.value}
                      </p>
                      <p className="mt-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                        {stat.delta}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 lg:grid-cols-5">
                  <div className="rounded-xl border border-border bg-card p-4 lg:col-span-3">
                    <p className="text-sm font-semibold text-foreground">
                      Revenue — last 8 weeks
                    </p>
                    <div className="mt-4 flex h-28 items-end gap-2">
                      {bars.map((height, i) => (
                        <motion.div
                          key={i}
                          initial={{ height: 0 }}
                          animate={{ height: `${height}%` }}
                          transition={{ duration: 0.6, delay: 0.7 + i * 0.06 }}
                          className={`flex-1 rounded-t-md ${
                            i === bars.length - 1
                              ? "bg-gradient-to-t from-blue-600 to-sky-400"
                              : "bg-blue-600/25 dark:bg-blue-400/25"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4 lg:col-span-2">
                    <p className="text-sm font-semibold text-foreground">
                      Recent orders
                    </p>
                    <ul className="mt-3 space-y-3">
                      {recentOrders.map((order) => (
                        <li
                          key={order.id}
                          className="flex items-center justify-between gap-2 text-[13px]"
                        >
                          <span className="font-medium text-foreground">
                            {order.id}
                            <span className="ml-2 font-normal text-muted-foreground">
                              {order.items}
                            </span>
                          </span>
                          <span className="flex items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                order.status === "Completed"
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                              }`}
                            >
                              {order.status}
                            </span>
                            <span className="font-semibold text-foreground">
                              {order.total}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
