import { createBrowserRouter } from "react-router-dom";
import AdminDashBoard from "../layouts/AdminDashBoard";
import DashBoard from "../layouts/DashBoard";
import Main from "../layouts/Main";
import AdminHome from "../pages/Admin/AdminHome";
import ManageUsers from "../pages/Admin/ManageUsers";
import ManagePlans from "../pages/Admin/ManagePlans";
import MenageShop from "../pages/Admin/MenageShop";
import About from "../pages/About";
import Services from "../pages/Services";
import CreateShop from "../pages/createShop/CreateShop";
import Activity from "../pages/deshboard/Activity";
import Customers from "../pages/deshboard/Customers";
import CheckOut from "../pages/deshboard/CheckOut";
import DashboardHome from "../pages/deshboard/DashBoardHome";
import ManageOrder from "../pages/deshboard/ManageOrder";
import ManageProduct from "../pages/deshboard/ManageProduct";
import ManagePurchaseOrders from "../pages/deshboard/ManagePurchaseOrders";
import Reports from "../pages/deshboard/Reports";
import Expenses from "../pages/deshboard/Expenses";
import ManageStaff from "../pages/deshboard/ManageStaff";
import POS from "../pages/deshboard/POS";
import Scan from "../pages/deshboard/Scan";
import ManageSuppliers from "../pages/deshboard/ManageSuppliers";
import Settings from "../pages/deshboard/Settings";
import UpdateProduct from "../pages/deshboard/UpdateProduct";
import Error from "../pages/Error";
import Home from "../pages/Home";
import Login from "../pages/login/Login";
import Payment from "../pages/Payment";
import Register from "../pages/register/Register";
import Subscription from "../pages/Subscription";
import Watch from "../pages/Watch";
import AdminRouter from "./AdminRouter";
import PremiumRouter from "./PremiumRouter";
import PrivateRouter from "./PrivateRouter";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Main></Main>,
    errorElement: <Error></Error>,
    children: [
      {
        index: true,
        element: <Home></Home>,
      },
      {
        path: "/about",
        element: <About></About>,
      },
      {
        path: "/services",
        element: <Services></Services>,
      },
      {
        path: "/create-store-account",
        element: (
          <PrivateRouter>
            <CreateShop />
          </PrivateRouter>
        ),
      },
      {
        path: "/subscription",
        // Public: anyone can view the plans. Signing in is only forced
        // when buying — /payment stays behind PrivateRouter, which
        // sends logged-out buyers to /login and back afterwards.
        element: <Subscription></Subscription>,
      },
      {
        path: "/payment",
        element: (
          <PrivateRouter>
            <Payment></Payment>
          </PrivateRouter>
        ),
      },
      {
        path: "/watch",
        element: <Watch></Watch>,
      },
    ],
  },
  {
    path: "/dashboard",
    element: <DashBoard></DashBoard>,
    errorElement: <Error></Error>,
    children: [
      {
        index: true,
        element: (
          <PrivateRouter>
            <DashboardHome />
          </PrivateRouter>
        ),
      },
      {
        path: "products",
        element: (
          <PrivateRouter>
            <ManageProduct></ManageProduct>
          </PrivateRouter>
        ),
      },
      {
        path: "orders",
        element: (
          <PrivateRouter>
            <ManageOrder />
          </PrivateRouter>
        ),
      },
      {
        path: "activity",
        // The audit log is open to every shop (free included) and every
        // team member — it is read-only, and the server enforces
        // viewer+ access per shop.
        element: (
          <PrivateRouter>
            <Activity />
          </PrivateRouter>
        ),
      },
      {
        path: "customers",
        // Like the audit log, the customers list is open to every shop
        // (free included) and every team member — it is a read-only
        // view of the shop's own orders.
        element: (
          <PrivateRouter>
            <Customers />
          </PrivateRouter>
        ),
      },
      {
        path: "suppliers",
        element: (
          <PrivateRouter>
            <PremiumRouter feature="Suppliers">
              <ManageSuppliers />
            </PremiumRouter>
          </PrivateRouter>
        ),
      },
      {
        path: "purchase-orders",
        element: (
          <PrivateRouter>
            <PremiumRouter feature="Purchase orders">
              <ManagePurchaseOrders />
            </PremiumRouter>
          </PrivateRouter>
        ),
      },
      {
        path: "reports",
        element: (
          <PrivateRouter>
            <PremiumRouter feature="Reports">
              <Reports />
            </PremiumRouter>
          </PrivateRouter>
        ),
      },
      {
        path: "expenses",
        element: (
          <PrivateRouter>
            <PremiumRouter feature="Expenses">
              <Expenses />
            </PremiumRouter>
          </PrivateRouter>
        ),
      },
      {
        path: "staff",
        element: (
          <PrivateRouter>
            <PremiumRouter feature="Staff roles">
              <ManageStaff />
            </PremiumRouter>
          </PrivateRouter>
        ),
      },
      {
        path: "pos",
        element: (
          <PrivateRouter>
            <PremiumRouter feature="Point of Sale">
              <POS />
            </PremiumRouter>
          </PrivateRouter>
        ),
      },
      {
        path: "scan",
        element: (
          <PrivateRouter>
            <PremiumRouter feature="Barcode scanning">
              <Scan />
            </PremiumRouter>
          </PrivateRouter>
        ),
      },
      {
        path: "update-product/:id",
        element: (
          <PrivateRouter>
            <UpdateProduct></UpdateProduct>
          </PrivateRouter>
        ),
      },
      {
        path: "checkout",
        element: (
          <PrivateRouter>
            <CheckOut></CheckOut>
          </PrivateRouter>
        ),
      },
      {
        path: "settings",
        element: (
          <PrivateRouter>
            <Settings></Settings>
          </PrivateRouter>
        ),
      },
    ],
  },
  {
    path: "/admin",
    element: (
      <AdminRouter>
        <AdminDashBoard></AdminDashBoard>
      </AdminRouter>
    ),
    errorElement: <Error></Error>,
    children: [
      {
        path: "",
        element: <AdminHome></AdminHome>,
      },
      {
        path: "manageProduct",
        element: <MenageShop></MenageShop>,
      },

      {
        path: "users",
        element: <ManageUsers></ManageUsers>,
      },
      {
        path: "plans",
        element: <ManagePlans></ManagePlans>,
      },
    ],
  },
  {
    path: "/login",
    element: <Login></Login>,
  },
  {
    path: "/register",
    element: <Register></Register>,
  },
  {
    path: "*",
    element: <Error></Error>,
  },
]);

export default router;
