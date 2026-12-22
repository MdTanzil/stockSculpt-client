/* eslint-disable react/prop-types */
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

const demoData = {
  heading: "Frequently asked questions",
  description:
    "Everything you need to know about running your shop with StockSculpt.",
  items: [
    {
      id: "faq-1",
      question: "What is StockSculpt?",
      answer:
        "StockSculpt is an inventory management system for small shops. It tracks your products and stock levels, records orders and point-of-sale sales, manages suppliers and purchase orders, and turns it all into clear reports — from one dashboard.",
    },
    {
      id: "faq-2",
      question: "How do I add products to my inventory?",
      answer:
        "Open Products in your dashboard and click Add Product, or import your whole catalogue at once from a CSV file. Each product can have an image, price, discount price, category, barcode and its own low-stock threshold.",
    },
    {
      id: "faq-3",
      question: "Can I track low-stock alerts?",
      answer:
        "Yes. Your dashboard highlights products that are running low, and one click creates a draft purchase order to restock them from your supplier.",
    },
    {
      id: "faq-4",
      question: "How many products can I add for free?",
      answer:
        "The free plan includes up to 3 products with inventory, orders, invoicing and the dashboard. Paid plans raise the limit to 200, 450 or 1,500 products and unlock POS, barcode scanning, reports, suppliers and staff roles.",
    },
    {
      id: "faq-5",
      question: "Is my inventory data secure?",
      answer:
        "Yes. You sign in with your own account, and every request to your shop data requires your login, so other shop owners can't see your products or orders. Staff roles let you control exactly what your team can access.",
    },
  ],
};

const Faq3 = ({
  heading = demoData.heading,
  description = demoData.description,
  items = demoData.items,
}) => {
  // Single-open, collapsible accordion.
  const [expanded, setExpanded] = useState(items[0]?.id || false);

  return (
    <section className="border-t border-border bg-muted/40 py-20 lg:py-24 dark:bg-muted/20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            FAQ
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {heading}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">{description}</p>
        </div>

        <div className="mt-12 space-y-3">
          {items.map((item) => {
            const open = expanded === item.id;
            return (
              <div
                key={item.id}
                className={`overflow-hidden rounded-2xl border bg-card transition ${
                  open
                    ? "border-blue-600/40 shadow-lg shadow-blue-600/5"
                    : "border-border shadow-sm"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpanded(open ? false : item.id)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                >
                  <span className="text-[17px] font-semibold text-foreground">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-300 ${
                      open ? "rotate-180 text-blue-600 dark:text-blue-400" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: "easeInOut" }}
                    >
                      <p className="px-6 pb-6 leading-relaxed text-muted-foreground">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export { Faq3 };
