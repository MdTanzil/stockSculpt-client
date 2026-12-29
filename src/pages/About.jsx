import { Box, Button, Card, CardContent, Container, Typography } from "@mui/material";
import { BarChart3, Box as BoxIcon, CalendarClock, ShieldCheck, ShoppingCart, Star } from "lucide-react";
import { Link } from "react-router-dom";

const highlights = [
  { icon: BoxIcon, title: "Inventory that stays true", text: "Products, batches and expiry dates with FEFO stock movement, low-stock warnings and one-click expired write-off." },
  { icon: ShoppingCart, title: "Counter POS", text: "Barcode sales with cash-change math, bill discount, VAT, held sales, receipts and an end-of-day summary — on web and a lightweight Windows app." },
  { icon: Star, title: "Loyalty built in", text: "Customers earn points on every purchase and redeem them at the counter, with a full points ledger and expiry tracking." },
  { icon: BarChart3, title: "Reports you can trust", text: "Sales by product, category and month, inventory valuation and an expiry report — priced at what customers actually paid." },
  { icon: CalendarClock, title: "Suppliers & purchase orders", text: "Order stock, receive it into dated batches, and keep every movement in an audit log." },
  { icon: ShieldCheck, title: "Team roles", text: "Owner, manager, staff and viewer roles, staff invitations by email, and verified sign-in for every account." },
];

const About = () => (
  <Box>
    <Box sx={{ background: "linear-gradient(135deg,#0b1f35,#123a63)", color: "#fff", py: { xs: 6, md: 9 } }}>
      <Container maxWidth="md" sx={{ textAlign: "center" }}>
        <Typography variant="h3" fontWeight={800}>About StockSculpt</Typography>
        <Typography variant="h6" sx={{ mt: 2, opacity: 0.85, fontWeight: 400 }}>
          One system for your shop’s stock, counter sales, customers and reports —
          built for small shops and supershops alike.
        </Typography>
        <Button component={Link} to="/register" variant="contained" size="large" sx={{ mt: 4 }}>
          Start free
        </Button>
      </Container>
    </Box>
    <Container maxWidth="lg" sx={{ py: { xs: 5, md: 8 } }}>
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" } }}>
        {highlights.map(({ icon: Icon, title, text }) => (
          <Card key={title} variant="outlined" sx={{ height: "100%" }}>
            <CardContent>
              <Box sx={{ color: "primary.main", mb: 1.5 }}><Icon className="h-7 w-7" /></Box>
              <Typography variant="h6" fontWeight={700}>{title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{text}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Container>
  </Box>
);

export default About;
