import { motion } from "framer-motion";
import { PackagePlus, Store, TrendingUp } from "lucide-react";

// "How it works" — three numbered steps on a connecting line. Replaces
// the old stock-photo carousel: faster, sharper, and it describes the
// actual product flow.
const steps = [
  {
    icon: Store,
    step: "01",
    title: "Set up your shop",
    text: "Create your account and shop in minutes — name, location and currency. No card needed to start.",
  },
  {
    icon: PackagePlus,
    step: "02",
    title: "Add your products",
    text: "Add products one by one or import your whole catalogue from CSV, with prices, barcodes and stock levels.",
  },
  {
    icon: TrendingUp,
    step: "03",
    title: "Sell and grow",
    text: "Take orders and POS sales, watch stock update itself, and follow revenue from your dashboard.",
  },
];

const Feature = () => {
  return (
    <section className="border-y border-border bg-muted/40 py-20 lg:py-24 dark:bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            How it works
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Up and running in three steps
          </h2>
        </div>

        <div className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          <div
            aria-hidden
            className="absolute left-0 right-0 top-7 hidden border-t-2 border-dashed border-border md:block"
          />
          {steps.map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: i * 0.12 }}
              className="relative text-center md:text-left"
            >
              <div className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card text-blue-600 shadow-md shadow-slate-900/5 md:mx-0 dark:text-blue-400">
                <item.icon size={26} />
                <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                  {i + 1}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground">
                {item.title}
              </h3>
              <p className="mx-auto mt-2 max-w-sm leading-relaxed text-muted-foreground md:mx-0">
                {item.text}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Feature;
