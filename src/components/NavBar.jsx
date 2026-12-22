import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import Brand from "@/components/Brand";
import useAuth from "@/hooks/useAuth";
import useShop from "@/hooks/useShop";
import useThemeMode from "@/hooks/useThemeMode";
import { ArrowRight, Menu, Moon, Sun } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, NavLink, useNavigate } from "react-router-dom";

// Professional glass navbar (Dec 2026 redesign): translucent surface
// with backdrop blur, StockSculpt brand mark, slate links with a blue
// active state, and a clear primary CTA. Same routes and conditions
// as before — only the presentation changed.
const navLinkSx = {
  color: "text.secondary",
  fontSize: "0.95rem",
  fontWeight: 500,
  px: 1.75,
  py: 0.75,
  borderRadius: "10px",
  "&:hover": { color: "text.primary", backgroundColor: "action.hover" },
  "&.active": { color: "primary.main", fontWeight: 600 },
};

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { logOut, user, role } = useAuth();
  const { shop } = useShop();
  const { mode, toggleMode } = useThemeMode();
  const navigate = useNavigate();
  const dark = mode === "dark";

  const handleLogout = async () => {
    try {
      await logOut();
      toast.success("Logged out successfully");
      navigate("/");
    } catch (error) {
      console.error("Logout failed:", error.message);
    }
  };

  const links = [
    { to: "/", label: "Home" },
    { to: "/about", label: "About" },
    { to: "/services", label: "Services" },
    { to: "/subscription", label: "Pricing" },
  ];
  if (user && shop) links.push({ to: "/dashboard", label: "My Shop" });
  if (user && !shop)
    links.push({ to: "/create-store-account", label: "Create Store" });
  // Admins need a way into the admin panel from the UI — without this
  // link /admin was only reachable by typing the URL.
  if (user && role === "admin")
    links.push({ to: "/admin", label: "Admin Panel" });

  const themeToggle = (
    <IconButton
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleMode}
      sx={{
        color: "text.secondary",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: "10px",
        width: 40,
        height: 40,
        "&:hover": { color: "text.primary", backgroundColor: "action.hover" },
      }}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </IconButton>
  );

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: dark
          ? "rgba(10, 17, 32, 0.82)"
          : "rgba(255, 255, 255, 0.85)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        borderBottom: "1px solid",
        borderColor: "divider",
        color: "text.primary",
        px: { xs: 2, md: 3 },
      }}
    >
      <Toolbar
        disableGutters
        sx={{ width: "100%", maxWidth: "1280px", mx: "auto", minHeight: 68 }}
      >
        <Brand />

        {/* Desktop menu */}
        <Box
          sx={{
            display: { xs: "none", lg: "flex" },
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: 0.5,
          }}
        >
          {links.map((link) => (
            <Button
              key={link.to}
              component={NavLink}
              to={link.to}
              end={link.to === "/"}
              sx={navLinkSx}
            >
              {link.label}
            </Button>
          ))}
        </Box>

        {/* Desktop actions */}
        <Box
          sx={{
            display: { xs: "none", lg: "flex" },
            alignItems: "center",
            gap: 1.25,
            ml: "auto",
          }}
        >
          {themeToggle}
          {user?.email ? (
            <Button variant="outlined" onClick={handleLogout}>
              Logout
            </Button>
          ) : (
            <>
              <Button
                onClick={() => navigate("/login")}
                sx={{ color: "text.primary", fontWeight: 600 }}
              >
                Log in
              </Button>
              <Button
                variant="contained"
                endIcon={<ArrowRight size={16} />}
                onClick={() => navigate("/register")}
              >
                Get started
              </Button>
            </>
          )}
        </Box>

        {/* Mobile actions */}
        <Box
          sx={{
            display: { xs: "flex", lg: "none" },
            ml: "auto",
            alignItems: "center",
            gap: 1.25,
          }}
        >
          {themeToggle}
          <IconButton
            aria-label="Open menu"
            onClick={() => setIsOpen(true)}
            sx={{
              color: "text.primary",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: "10px",
              width: 40,
              height: 40,
            }}
          >
            <Menu size={20} />
          </IconButton>
          <Drawer
            anchor="left"
            open={isOpen}
            onClose={() => setIsOpen(false)}
            PaperProps={{
              sx: {
                width: 288,
                backgroundColor: "background.paper",
                color: "text.primary",
              },
            }}
          >
            <Box sx={{ px: 2.5, py: 2 }}>
              <Brand size="sm" />
            </Box>
            <Divider />
            <List
              sx={{ px: 2, py: 2, display: "flex", flexDirection: "column", gap: 0.5 }}
            >
              {links.map((link) => (
                <ListItem key={link.to} disablePadding>
                  <ListItemButton
                    component={NavLink}
                    to={link.to}
                    end={link.to === "/"}
                    onClick={() => setIsOpen(false)}
                    sx={{
                      color: "text.primary",
                      fontWeight: 500,
                      "&.active": {
                        color: "primary.main",
                        backgroundColor: "action.selected",
                        fontWeight: 600,
                      },
                    }}
                  >
                    <ListItemText primary={link.label} />
                  </ListItemButton>
                </ListItem>
              ))}
              {user && shop && (
                <>
                  <ListItem disablePadding>
                    <ListItemButton
                      component={Link}
                      to="/dashboard/products"
                      onClick={() => setIsOpen(false)}
                      sx={{ color: "text.primary", fontWeight: 500 }}
                    >
                      <ListItemText primary="Products" />
                    </ListItemButton>
                  </ListItem>
                  <ListItem disablePadding>
                    <ListItemButton
                      component={Link}
                      to="/dashboard/orders"
                      onClick={() => setIsOpen(false)}
                      sx={{ color: "text.primary", fontWeight: 500 }}
                    >
                      <ListItemText primary="Orders" />
                    </ListItemButton>
                  </ListItem>
                </>
              )}
              <ListItem disablePadding sx={{ mt: 2 }}>
                {user?.email ? (
                  <Button
                    variant="outlined"
                    fullWidth
                    size="large"
                    onClick={() => {
                      setIsOpen(false);
                      handleLogout();
                    }}
                  >
                    Log out
                  </Button>
                ) : (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 1, width: "100%" }}>
                    <Button
                      variant="contained"
                      fullWidth
                      size="large"
                      endIcon={<ArrowRight size={16} />}
                      onClick={() => {
                        setIsOpen(false);
                        navigate("/register");
                      }}
                    >
                      Get started free
                    </Button>
                    <Button
                      variant="outlined"
                      fullWidth
                      size="large"
                      onClick={() => {
                        setIsOpen(false);
                        navigate("/login");
                      }}
                    >
                      Log in
                    </Button>
                  </Box>
                )}
              </ListItem>
            </List>
          </Drawer>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
