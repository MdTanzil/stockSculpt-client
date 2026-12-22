import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import PlanFeatures from "../PlanFeatures";
import useAxiosPublic from "../../hooks/useAxiosPublic";

// Shown while the plans load, and if the server can't be reached — the
// live prices come from the same plans API the subscription page uses
// (the admin manages them), so a price change shows up here too. The
// fallback mirrors the seeded plans, Free with the core features only.
const FALLBACK_FEATURES_FREE = [
  "Up to 3 products",
  "Inventory & stock tracking",
  "Orders & invoicing",
  "Dashboard",
];
const FALLBACK_FEATURES_PAID = (limit) => [
  `Up to ${limit} products`,
  "Inventory & stock tracking",
  "Orders & invoicing",
  "Dashboard",
  "Point of sale (POS)",
  "Barcode scanning",
  "Reports & export",
  "Suppliers & purchase orders",
  "Staff roles",
];
const FALLBACK_PLANS = [
  {
    name: "Free",
    price: 0,
    limit: "Up to 3 products",
    text: " Try StockSculpt with your first products, no card needed.",
    features: FALLBACK_FEATURES_FREE,
    buttonText: "Start free",
    to: "/register",
  },
  {
    name: "Starter",
    price: 10,
    limit: "Up to 200 products",
    text: "For small shops getting organised.",
    features: FALLBACK_FEATURES_PAID("200"),
    buttonText: "Get started",
    to: "/subscription",
  },
  {
    name: "Company",
    price: 20,
    limit: "Up to 450 products",
    text: "For growing shops with a bigger catalogue.",
    features: FALLBACK_FEATURES_PAID("450"),
    buttonText: "Get started",
    to: "/subscription",
  },
  {
    name: "Enterprise",
    price: 50,
    limit: "Up to 1,500 products",
    text: "For large shops with a wide range.",
    features: FALLBACK_FEATURES_PAID("1,500"),
    buttonText: "Get started",
    to: "/subscription",
  },
];

const Plans = () => {
  const axiosPublic = useAxiosPublic();
  const { data: apiPlans, isPending } = useQuery({
    queryKey: ["plans-public"],
    queryFn: async () => {
      const res = await axiosPublic.get("/plans");
      return res.data;
    },
    // The home page must never break on a plans failure — fall back to
    // the built-in list instead of retrying loudly. No stale time: a
    // price or feature change the admin just saved shows up on the
    // next visit instead of lingering for minutes.
    retry: 1,
    staleTime: 0,
  });

  const plans =
    apiPlans && apiPlans.length > 0
      ? apiPlans.map((plan) => ({
          name: plan.name,
          price: plan.price,
          limit: `Up to ${plan.productLimit.toLocaleString()} products`,
          text: plan.description,
          features: plan.features?.length > 0 ? plan.features : null,
          popular: plan.popular,
          buttonText: plan.price === 0 ? "Start free" : "Get started",
          to: plan.price === 0 ? "/register" : "/subscription",
        }))
      : FALLBACK_PLANS;

  return (
    <section className="relative py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            Pricing
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Simple plans that grow with your shop
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Start free with the core features. Upgrade for more products
            and the paid features — cancel any time.
          </p>
        </div>

        <div className="mt-14 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {isPending
            ? [0, 1, 2, 3].map((key) => (
                <div
                  key={key}
                  className="h-[420px] animate-pulse rounded-2xl border border-border bg-muted/60"
                />
              ))
            : plans.map((plan, i) => (
                <motion.article
                  key={plan.name}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.45, delay: i * 0.08 }}
                  className={`relative flex flex-col rounded-2xl border bg-card p-7 ${
                    plan.popular
                      ? "border-blue-600 shadow-2xl shadow-blue-600/15 ring-1 ring-blue-600 lg:-my-3 lg:py-10 dark:border-blue-500 dark:ring-blue-500"
                      : "border-border shadow-sm"
                  }`}
                >
                  {plan.popular && (
                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-blue-600 to-sky-500 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-lg shadow-blue-600/30">
                      Most popular
                    </span>
                  )}
                  <h3 className="text-lg font-bold tracking-tight text-foreground">
                    {plan.name}
                  </h3>
                  <p className="mt-1.5 min-h-[44px] text-sm leading-relaxed text-muted-foreground">
                    {plan.text}
                  </p>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="text-5xl font-extrabold tracking-tight text-foreground">
                      $
                      {Number.isInteger(plan.price)
                        ? plan.price
                        : plan.price.toFixed(2)}
                    </span>
                    <span className="text-sm font-medium text-muted-foreground">
                      /month
                    </span>
                  </div>
                  <div className="mt-6 flex-1 text-[15px] text-foreground">
                    <PlanFeatures features={plan.features || [plan.limit]} />
                  </div>
                  <Link
                    to={plan.to}
                    className={`mt-7 inline-flex h-11 items-center justify-center rounded-xl text-[15px] font-semibold transition ${
                      plan.popular
                        ? "bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40"
                        : "border border-border bg-background text-foreground hover:border-blue-600/50 hover:text-blue-700 dark:hover:text-blue-300"
                    }`}
                  >
                    {plan.buttonText}
                  </Link>
                </motion.article>
              ))}
        </div>

        <p className="mt-10 text-center text-sm text-muted-foreground">
          Yearly billing saves two months on every paid plan.{" "}
          <Link
            to="/subscription"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Compare plans in detail
          </Link>
        </p>
      </div>
    </section>
  );
};

export default Plans;
