import { useContext, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./App.css";
import { Context } from "./context/Context";
import Navbar from "./components/navbar/Navbar";
import Sidebar from "./components/sidebar/Sidebar";
import Dashboard from "./pages/dashboard/Dashboard";
import Productlists from "./pages/products_list/Productlists";
import Orders from "./pages/orders/Orders";
import AddProduct from "./pages/add_product/Addproduct";
import BlogList from "./pages/blogs/BlogList";
import Blog from "./pages/blogs/Blog";
import Queries from "./pages/queries/Queries";
import Customers from "./pages/customers/Customers";
import NotFound from "./pages/NotFound";
import Coupons from "./pages/coupons/Coupons";
import Login from "./pages/login/Login";

function App() {
  const { collapsed, setMobileOpen, adminToken, authChecked } = useContext(Context);
  const { pathname } = useLocation();

  // close the mobile drawer and scroll to top on navigation
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [pathname, setMobileOpen]);

  if (!adminToken || !authChecked) {
    return (
      <>
        <ToastContainer position="top-right" autoClose={4000} theme="dark" />
        {adminToken ? <div className="admin-boot">Checking your session…</div> : <Login />}
      </>
    );
  }

  return (
    <>
      <ToastContainer position="top-right" autoClose={4000} theme="dark" />
      <div className={`admin${collapsed ? " admin--collapsed" : ""}`}>
        <Navbar />
        <Sidebar />
        <main className="admin__main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/productlist" element={<Productlists />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/add-product" element={<AddProduct />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/blog" element={<BlogList />} />
            <Route path="/blog/new" element={<Blog />} />
            <Route path="/blog/edit/:slug" element={<Blog />} />
            <Route path="/coupons" element={<Coupons />} />
            <Route path="/queries" element={<Queries />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </>
  );
}

export default App;
