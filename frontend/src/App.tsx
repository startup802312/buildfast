import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { LocationProvider } from './context/LocationContext';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AIChatBot } from './components/AIChatBot';
import { Home } from './pages/Home';
import { Materials } from './pages/Materials';
import { Shops } from './pages/Shops';
import { Packages } from './pages/Packages';
import { Wishlist } from './pages/Wishlist';
import { Cart } from './pages/Cart';
import { Orders } from './pages/Orders';
import { Admin } from './pages/Admin';
import { Agent } from './pages/Agent';
import { Partner } from './pages/Partner';

function App() {
  return (
    <LocationProvider>
      <AuthProvider>
        <WishlistProvider>
          <CartProvider>
            <BrowserRouter>
              <div className="flex min-h-screen flex-col bg-[#fffdf9]">
                <Navbar />
                <div className="flex-1">
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/shops" element={<Shops />} />
                    <Route path="/materials" element={<Materials />} />
                    <Route path="/packages" element={<Packages />} />
                    <Route path="/wishlist" element={<Wishlist />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/orders" element={<Orders />} />
                    <Route path="/admin" element={<Admin />} />
                    <Route path="/partner" element={<Partner />} />
                    <Route path="/register-shop" element={<Partner />} />
                    <Route path="/agent" element={<Agent />} />
                  </Routes>
                </div>
                <Footer />
                <AIChatBot />
                <Toaster position="top-right" />
              </div>
            </BrowserRouter>
          </CartProvider>
        </WishlistProvider>
      </AuthProvider>
    </LocationProvider>
  );
}

export default App;
