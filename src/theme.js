import { createTheme } from "@mui/material/styles";

// StockSculpt design system (Dec 2026 professional redesign).
// Inter type, blue primary (#2563eb) on slate neutrals, deep navy
// (#0b1f35) for brand surfaces. The landing page uses the same tokens
// through Tailwind/shadcn variables in src/index.css, so marketing
// pages and the dashboard read as one product.
//
// Dark mode: primary lightens to #60a5fa so headings/links that use
// primary as text stay readable on the dark background.
const createStockSculptTheme = (mode = "light") => {
  const dark = mode === "dark";
  return createTheme({
    palette: {
      mode,
      primary: {
        main: dark ? "#60a5fa" : "#2563eb",
        dark: dark ? "#3b82f6" : "#1d4ed8",
        light: dark ? "#93c5fd" : "#60a5fa",
        contrastText: "#ffffff",
      },
      secondary: {
        main: dark ? "#94a3b8" : "#0b1f35",
      },
      success: { main: dark ? "#34d399" : "#059669" },
      warning: { main: dark ? "#fbbf24" : "#d97706" },
      error: { main: dark ? "#f87171" : "#dc2626" },
      background: {
        default: dark ? "#0a1120" : "#f8fafc",
        paper: dark ? "#101a2e" : "#ffffff",
      },
      text: {
        primary: dark ? "#f1f5f9" : "#0f172a",
        secondary: dark ? "#94a3b8" : "#64748b",
      },
      divider: dark ? "rgba(148, 163, 184, 0.16)" : "#e2e8f0",
      action: {
        hover: dark ? "rgba(96, 165, 250, 0.08)" : "rgba(37, 99, 235, 0.06)",
        selected: dark
          ? "rgba(96, 165, 250, 0.16)"
          : "rgba(37, 99, 235, 0.10)",
      },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily:
        "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      h1: { fontWeight: 800, letterSpacing: "-0.03em" },
      h2: { fontWeight: 800, letterSpacing: "-0.025em" },
      h3: { fontWeight: 700, letterSpacing: "-0.02em" },
      h4: { fontWeight: 700, letterSpacing: "-0.02em" },
      h5: { fontWeight: 700, letterSpacing: "-0.015em" },
      h6: { fontWeight: 600, letterSpacing: "-0.01em" },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      button: { fontWeight: 600, textTransform: "none" },
    },
    components: {
      // MUI Menu (used by Select dropdowns) locks page scroll by default
      // and compensates with body padding, which shifts the layout.
      // Menus are short-lived overlays, so disabling the scroll lock
      // is safe here.
      MuiMenu: {
        defaultProps: {
          disableScrollLock: true,
        },
      },
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: dark ? "#0a1120" : "#f8fafc" },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { borderRadius: 10, boxShadow: "none" },
          contained: {
            boxShadow: "0 1px 2px rgba(15, 23, 42, 0.12)",
            "&:hover": { boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)" },
          },
          sizeLarge: { padding: "10px 22px", fontSize: "0.95rem" },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            border: `1px solid ${dark ? "rgba(148,163,184,0.16)" : "#e2e8f0"}`,
            boxShadow: dark
              ? "none"
              : "0 1px 3px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(15, 23, 42, 0.08)",
            backgroundImage: "none",
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: "none" },
          rounded: { borderRadius: 12 },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 16 },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: 10 },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600 },
        },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            "& .MuiTableCell-head": {
              backgroundColor: dark ? "rgba(148,163,184,0.08)" : "#f1f5f9",
              color: dark ? "#cbd5e1" : "#475569",
              fontWeight: 600,
              fontSize: "0.78rem",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              borderBottom: `1px solid ${dark ? "rgba(148,163,184,0.16)" : "#e2e8f0"}`,
            },
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            "&:hover": {
              backgroundColor: dark
                ? "rgba(96, 165, 250, 0.05)"
                : "rgba(37, 99, 235, 0.03)",
            },
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: { borderRadius: 10 },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 12 },
        },
      },
    },
  });
};

export default createStockSculptTheme;
