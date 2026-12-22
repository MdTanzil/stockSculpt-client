/* eslint-disable react/prop-types */
import Brand from "@/components/Brand";
import { Link } from "react-router-dom";

// Footer with two variants: "rich" for the public site (brand, link
// columns, bottom bar) and the default slim bar inside the dashboard
// and admin shells, where vertical space belongs to the app.
const columns = [
  {
    title: "Product",
    links: [
      { to: "/services", label: "Features" },
      { to: "/subscription", label: "Pricing" },
      { to: "/register", label: "Get started" },
      { to: "/login", label: "Log in" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About" },
      { to: "/", label: "Home" },
    ],
  },
];

export function Footer({ variant = "slim" }) {
  const year = new Date().getFullYear();

  if (variant !== "rich") {
    return (
      <footer className="border-t border-border bg-card px-4 py-3">
        <p className="text-center text-[13px] text-muted-foreground">
          © {year} StockSculpt · All rights reserved.
        </p>
      </footer>
    );
  }

  return (
    <footer className="bg-[#0b1f35] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Brand light />
            <p className="mt-5 max-w-sm leading-relaxed text-slate-400">
              Inventory, orders, point of sale and reports for small shops —
              everything in one clean dashboard.
            </p>
          </div>
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="text-sm font-semibold uppercase tracking-widest text-white">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-[15px] text-slate-400 transition hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-7 text-sm text-slate-500 sm:flex-row">
          <p>© {year} StockSculpt. All rights reserved.</p>
          <p>Built for small shops, everywhere.</p>
        </div>
      </div>
    </footer>
  );
}
