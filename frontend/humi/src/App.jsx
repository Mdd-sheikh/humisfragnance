import { useContext, useState } from 'react'

import './App.css'
import Footer from './components/footer/Footer'
import Navbar from './components/navbar/Navbar'
import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/home/Home'
import Auth from './features/Auth/Auth'
import Shoppage from './pages/shop/Shoppage'
import { Context } from './context/Context'
import Cartpage from './pages/cart/Cartpage'
import ContactPage from './pages/contact/ContactPage'
import Giftpage from './pages/gift/Giftpage'
import { PrivacyPolicy, TermsOfService, ShippingReturns } from './pages/legal/LegalPages'
import NotFound from './pages/NotFound'
import ProductDetail from './sections/products/productdetailpage/ProductDetail'
import Aboutpage from './pages/about/Aboutpage'
import Settingspage from './pages/settings/Settingspage'
import PrivateRoute from './routes/PrivateRoute'
import PublicRoute from './routes/PublicRoute'
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import './styles/toast.css'
import OrderPage from './pages/settings/orders/OrderPage'
import OrderConfirmation from './pages/order-confirmation-page/OrderConfirmation'
import ScrollToTop from './components/ScrollToTop/ScrollToTop'
import SeasonEffect from './components/seasoneffect/SeasonEffect'
import Blog from './pages/blog/Blog'
import BlogDetail from './pages/blog/blogdetail/Blogdetail'




function App() {

  const [IsAuthOpen, setIsAuthOpen] = useState(false)


  return (
    <>
      {IsAuthOpen ? <Auth setIsAuthOpen={setIsAuthOpen} /> : <></>}
      <ToastContainer position="top-right" autoClose={3000} />
      <div className="app">
        <Navbar isAuthopen={IsAuthOpen} setIsAuthOpen={setIsAuthOpen} />
        <ScrollToTop/>
        <SeasonEffect/>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route element={<PrivateRoute isAuthopen={IsAuthOpen} setIsAuthOpen={setIsAuthOpen} />}>
            <Route path='/cart' element={<Cartpage />} />
            <Route path='/settings' element={<Settingspage />} />
            <Route path='/orders' element={<OrderPage />} />
            <Route path='/order-confirmation/ordered' element={<OrderConfirmation/>} />
          </Route>

          {/* browsing the catalogue is public; only cart / orders / account need a login */}
          <Route path='/shop' element={<Shoppage />} />
          <Route path='/product/:id' element={<ProductDetail />} />
          <Route path='/contact' element={<ContactPage />} />
          <Route path='/gift' element={<Giftpage />} />
          {/* the old sample collections page was removed; send old links to the real catalogue */}
          <Route path='/collections' element={<Navigate to='/shop' replace />} />
          <Route path='/privacy' element={<PrivacyPolicy />} />
          <Route path='/terms' element={<TermsOfService />} />
          <Route path='/shipping-returns' element={<ShippingReturns />} />
          <Route path='/about' element={<Aboutpage />} />
          <Route path='/blog' element={<Blog/>} />
          <Route path='/blog/:slug' element={<BlogDetail/>}/>
          <Route path='*' element={<NotFound />} />

        </Routes>
        <Footer />
      </div>
    </>
  )
}

export default App
