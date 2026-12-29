import { Box, Button, Card, CardContent, Container, Typography } from "@mui/material";
import { Barcode, ClipboardList, MonitorSmartphone, ReceiptText, Tags, Users } from "lucide-react";
import { Link } from "react-router-dom";

const services = [
  { icon: MonitorSmartphone, title: "Web + desktop POS", text: "Sell from the browser or the lightweight Windows counter app, with barcode scanning, loyalty lookup and thermal receipts." },
  { icon: ClipboardList, title: "Stock & batch control", text: "Per-carton batches with expiry dates, FEFO selling, restock alerts, CSV import/export and printable barcode labels." },
  { icon: ReceiptText, title: "Orders & invoices", text: "Manual orders and counter sales with PDF invoices, customer records and a complete activity history." },
  { icon: Users, title: "Customers & loyalty", text: "Phone-based customer records, points earning and redemption, and balances visible right at the counter." },
  { icon: Barcode, title: "Barcode tools", text: "Unique barcode per product, scan-to-sell, scan-to-find, and label printing for your shelves." },
  { icon: Tags, title: "Plans that grow with you", text: "Start free, upgrade when you need POS, reports, suppliers and staff roles. Your data is never deleted on downgrade." },
];

const Services = () => (
  <Box>
    <Box sx={{ background: "linear-gradient(135deg,#0b1f35,#123a63)", color: "#fff", py: { xs: 6, md: 9 } }}>
      <Container maxWidth="md" sx={{ textAlign: "center" }}>
        <Typography variant="h3" fontWeight={800}>Our Services</Typography>
        <Typography variant="h6" sx={{ mt: 2, opacity: 0.85, fontWeight: 400 }}>
          Everything a shop needs to sell, stock and grow — in one place.
        </Typography>
        <Button component={Link} to="/subscription" variant="contained" size="large" sx={{ mt: 4 }}>
          See plans
        </Button>
      </Container>
    </Box>
    <Container maxWidth="lg" sx={{ py: { xs: 5, md: 8 } }}>
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" } }}>
        {services.map(({ icon: Icon, title, text }) => (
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

export default Services;
