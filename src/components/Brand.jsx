/* eslint-disable react/prop-types */
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Boxes } from "lucide-react";
import { Link } from "react-router-dom";

// StockSculpt wordmark: gradient logo tile + name. Used in the navbar,
// footer and mobile drawer so the brand is identical everywhere.
const Brand = ({ light = false, size = "md" }) => {
  const tile = size === "sm" ? 30 : 36;
  return (
    <Box
      component={Link}
      to="/"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        textDecoration: "none",
        flexShrink: 0,
      }}
    >
      <Box
        sx={{
          width: tile,
          height: tile,
          borderRadius: "10px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#fff",
          background: "linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)",
          boxShadow: "0 4px 14px rgba(37, 99, 235, 0.35)",
        }}
      >
        <Boxes size={tile * 0.58} strokeWidth={2.2} />
      </Box>
      <Typography
        component="span"
        sx={{
          fontWeight: 800,
          fontSize: size === "sm" ? "1.05rem" : "1.2rem",
          letterSpacing: "-0.02em",
          color: light ? "#fff" : "text.primary",
          lineHeight: 1,
        }}
      >
        Stock
        <Box component="span" sx={{ color: "#2563eb" }}>
          Sculpt
        </Box>
      </Typography>
    </Box>
  );
};

export default Brand;
