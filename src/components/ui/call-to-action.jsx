import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";

// Closing call-to-action: deep-navy panel with brand glow, mirroring
// the hero. Same destinations as before (register / subscription).
function CTA() {
  return (
    <section className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55 }}
          className="relative overflow-hidden rounded-[28px] bg-[#0b1f35] px-6 py-16 text-center shadow-2xl shadow-slate-900/25 sm:px-12 lg:py-20"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-blue-500/25 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.07)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_80%_at_50%_50%,black,transparent)]"
          />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Ready to run your shop
              <br className="hidden sm:block" /> the smart way?
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
              Join StockSculpt today and replace the notebook and
              spreadsheet with one dashboard for products, orders and
              sales.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 text-[15px] font-semibold text-white shadow-lg shadow-blue-600/40 transition hover:bg-blue-500 sm:w-auto"
              >
                Start free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/subscription"
                className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-white/20 bg-white/5 px-7 text-[15px] font-semibold text-white backdrop-blur transition hover:bg-white/10 sm:w-auto"
              >
                View plans
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-400">
              {["Free plan included", "No credit card needed", "Cancel any time"].map(
                (point) => (
                  <li key={point} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-emerald-400" />
                    {point}
                  </li>
                )
              )}
            </ul>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export { CTA };
