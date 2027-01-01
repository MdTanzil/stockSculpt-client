/* eslint-disable react/prop-types */
import MuiBox from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Drawer from "@mui/material/Drawer";
import Typography from "@mui/material/Typography";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import {
  BarChart3,
  Box,
  ClipboardList,
  ContactRound,
  CreditCard,
  File,
  History,
  Home,
  Lock,
  ReceiptText,
  Wallet,
  ScanBarcode,
  Settings,
  ShoppingCart,
  Store,
  Truck,
  Users,
} from "lucide-react";
import useShop from "@/hooks/useShop";
import { isPremium } from "@/utils/subscriptionDates";
import { Link, useLocation } from "react-router-dom";

const DRAWER_WIDTH = 252;

const AppSidebar = ({ mobileOpen, onMobileClose }) => {
  const { pathname } = useLocation();
  const { shop, isShopOwner, canEdit } = useShop();
  const premium = isPremium(shop);

  // Menu items. ownerOnly items (staff management, checkout, settings)
  // only show for the shop owner; hideForViewer items (point of sale)
  // show for everyone who can sell (owner, manager, staff). premium
  // items are paid features — free shops see them with a lock and land
  // on an upgrade wall (PremiumRouter) when they open one.
  const items = [
    {
      title: "Home",
      url: "/dashboard",
      icon: Home,
    },
    {
      title: "Product",
      url: "/dashboard/products",
      icon: Box,
    },
    {
      title: "Order",
      url: "/dashboard/orders",
      icon: File,
    },
    {
      title: "Activity",
      url: "/dashboard/activity",
      icon: History,
    },
    {
      title: "Customers",
      url: "/dashboard/customers",
      icon: ContactRound,
    },
    {
      title: "Suppliers",
      url: "/dashboard/suppliers",
      icon: Truck,
      premium: true,
    },
    {
      title: "Purchase Orders",
      url: "/dashboard/purchase-orders",
      icon: ClipboardList,
      premium: true,
    },
    {
      title: "Reports",
      url: "/dashboard/reports",
      icon: BarChart3,
      premium: true,
    },
    {
      title: "Expenses",
      url: "/dashboard/expenses",
      icon: Wallet,
      premium: true,
    },
    {
      title: "Point of Sale",
      url: "/dashboard/pos",
      icon: ShoppingCart,
      hideForViewer: true,
      premium: true,
    },
    {
      title: "Scan",
      url: "/dashboard/scan",
      icon: ScanBarcode,
      premium: true,
    },
    {
      title: "Staff",
      url: "/dashboard/staff",
      icon: Users,
      ownerOnly: true,
      premium: true,
    },
    {
      title: "Checkout",
      url: "/dashboard/checkout",
      icon: ReceiptText,
      ownerOnly: true,
    },
    {
      title: "Settings",
      url: "/dashboard/settings",
      icon: Settings,
      ownerOnly: true,
    },
    {
      title: "Subscription",
      url: "/subscription",
      icon: CreditCard,
      ownerOnly: true,
    },
  ];

  const visibleItems = items.filter(
    (item) =>
      (!item.ownerOnly || isShopOwner) &&
      (!item.hideForViewer || canEdit)
  );

  const navList = (
    <MuiBox sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Shop identity card */}
      <MuiBox sx={{ px: 2, pt: 2.5, pb: 1.5 }}>
        <MuiBox
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            p: 1.5,
            borderRadius: "14px",
            border: "1px solid",
            borderColor: "divider",
            backgroundColor: "action.hover",
          }}
        >
          <MuiBox
            sx={{
              width: 38,
              height: 38,
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              flexShrink: 0,
              background: "linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)",
            }}
          >
            <Store size={19} />
          </MuiBox>
          <MuiBox sx={{ minWidth: 0 }}>
            <Typography
              variant="subtitle2"
              noWrap
              sx={{ fontWeight: 700, lineHeight: 1.25 }}
            >
              {shop?.name || "My Shop"}
            </Typography>
            {shop?.planName && (
              <Chip
                label={`${shop.planName} plan`}
                size="small"
                color={premium ? "primary" : "default"}
                variant={premium ? "filled" : "outlined"}
                sx={{ height: 20, fontSize: "0.68rem", mt: 0.25 }}
              />
            )}
          </MuiBox>
        </MuiBox>
      </MuiBox>

      <List
        subheader={
          <ListSubheader
            sx={{
              backgroundColor: "transparent",
              color: "text.secondary",
              fontSize: "0.72rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              lineHeight: 2.4,
              px: 2,
            }}
          >
            Application
          </ListSubheader>
        }
        sx={{ px: 1.5, pb: 2 }}
      >
        {visibleItems.map((item) => (
          <ListItem key={item.title} disablePadding sx={{ my: 0.25 }}>
            <ListItemButton
              component={Link}
              to={item.url}
              selected={pathname === item.url}
              onClick={onMobileClose}
              sx={{
                color: "text.secondary",
                gap: 1.5,
                px: 1.5,
                py: 1,
                borderRadius: "10px",
                "&:hover": {
                  backgroundColor: "action.hover",
                  color: "text.primary",
                },
                "&.Mui-selected": {
                  backgroundColor: "action.selected",
                  color: "primary.main",
                  "& .MuiListItemText-primary": { fontWeight: 600 },
                },
                "&.Mui-selected:hover": {
                  backgroundColor: "action.selected",
                },
              }}
            >
              <ListItemIcon sx={{ color: "inherit", minWidth: 0 }}>
                <item.icon size={19} />
              </ListItemIcon>
              <ListItemText
                primary={item.title}
                primaryTypographyProps={{ fontSize: "0.95rem", fontWeight: 500 }}
              />
              {item.premium && !premium && (
                <Lock size={15} style={{ flexShrink: 0, opacity: 0.55 }} />
              )}
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </MuiBox>
  );

  return (
    <>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,
            backgroundColor: "background.paper",
            color: "text.primary",
          },
        }}
      >
        {navList}
      </Drawer>
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: DRAWER_WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,
            boxSizing: "border-box",
            backgroundColor: "background.paper",
            color: "text.primary",
            borderRight: "1px solid",
            borderColor: "divider",
            // The dashboard is an app shell (see DashBoard.jsx): the
            // sidebar fills the row height, so on a short viewport the
            // menu scrolls inside the drawer instead of clipping.
            overflowY: "auto",
            // In-flow sidebar (like the old shadcn sidebar): MUI's drawer
            // paper is position: fixed by default, which would overlay the
            // navbar and the main content. Relative keeps it inside the
            // flex row, below the navbar, next to the content.
            position: "relative",
          },
        }}
      >
        {navList}
      </Drawer>
    </>
  );
};

export default AppSidebar;
