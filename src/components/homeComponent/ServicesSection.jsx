import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardList,
  ScanBarcode,
  ShoppingCart,
  Truck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

// Feature bento grid (21st.dev style): two wide cards for the headline
// features, four standard cards for the rest. Every feature listed is
// a real, shipped StockSculpt capability.
const features = [
  {
    icon: Boxes,
    title: "Inventory that stays accurate",
    text: "Products with images, categories, discount pricing and per-product low-stock thresholds. Stock moves automatically with every order, return and purchase — no manual recounts.",
    wide: true,
    accent: "bg-blue-600/10 text-blue-600 dark:text-blue-400",
  },
  {
    icon: ShoppingCart,
    title: "Point of sale",
    text: "Ring up sales in seconds with search, barcode entry, cash-change calculation and a printable thermal receipt.",
    wide: true,
    accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    icon: ClipboardList,
    title: "Orders & invoices",
    text: "Searchable orders with customer details, status tracking and one-click PDF invoices.",
    accent: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  {
    icon: ScanBarcode,
    title: "Barcode scanning",
    text: "Scan with your camera or a USB scanner to find and sell products instantly.",
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    icon: Truck,
    title: "Suppliers & purchase orders",
    text: "Track suppliers, raise purchase orders and receive stock straight into inventory.",
    accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  {
    icon: BarChart3,
    title: "Reports & CSV export",
    text: "Revenue, top products and inventory value at a glance — export anything to CSV.",
    accent: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    icon: Users,
    title: "Staff roles",
    text: "Owner, manager, staff and viewer roles, so your team sees exactly what they should.",
    accent: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  },
];

const ServicesSection = () => {
  return (
    <section className="relative py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            Features
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Everything your shop needs, nothing it doesn&apos;t
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            From the first product to the monthly report, StockSculpt keeps
            your whole operation in one clean dashboard.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, i) => (
            <motion.article
              key={feature.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: (i % 4) * 0.07 }}
              className={`group rounded-2xl border border-border bg-card p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10 dark:hover:shadow-black/40 ${
                feature.wide ? "sm:col-span-2" : ""
              }`}
            >
              <span
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${feature.accent}`}
              >
                <feature.icon size={22} />
              </span>
              <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">
                {feature.text}
              </p>
            </motion.article>
          ))}

          <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: 0.21 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 p-6 text-white shadow-lg shadow-blue-600/25"
          >
            <h3 className="text-lg font-bold tracking-tight">
              Start free today
            </h3>
            <p className="mt-2 leading-relaxed text-blue-100">
              Up to 3 products on the free plan. Upgrade only when your shop
              grows.
            </p>
            <Link
              to="/register"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
            >
              Create your shop
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.article>
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 font-semibold text-blue-600 transition hover:gap-2.5 dark:text-blue-400"
          >
            View all services
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
