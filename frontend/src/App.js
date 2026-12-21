import "@/App.css";
import { useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth, isReturning, storySeen } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import PreLanding from "@/pages/PreLanding";
import Landing from "@/pages/Landing";
import Store from "@/pages/Store";
import ProductDetail from "@/pages/ProductDetail";
import Bag from "@/pages/Bag";
import Search from "@/pages/Search";
import Wishlist from "@/pages/Wishlist";
import Checkout from "@/pages/Checkout";
import Login from "@/pages/Login";
import AuthPage from "@/pages/AuthPage";
import Legal from "@/pages/Legal";
import Special from "@/pages/Special";
import QrSticker from "@/pages/QrSticker";
import AdminPortal from "@/pages/AdminPortal";
import ManufacturerPortal from "@/pages/ManufacturerPortal";
import { CartDrawer } from "@/components/site/CartDrawer";

function Protected({ roles, children }) {
  const { user } = useAuth();
  if (user === null) return <div className="min-h-screen grid place-items-center text-[#A8A196]">Loading…</div>;
  if (!user || !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

// signedInOnly: guests may still open the sign-in page; only accounts skip it.
// Decided once on arrival, so signing up on this page can still send the new customer to the intro.
function Entry({ children, signedInOnly }) {
  const { user } = useAuth();
  const skip = useRef(null);
  if (user === null) return <div className="min-h-screen bg-[#100F0D]" />;
  if (skip.current === null) skip.current = signedInOnly ? Boolean(user) : isReturning(user);
  // Someone already signed in still sees the story once on this device before the store
  return skip.current ? <Navigate to={storySeen() ? "/store" : "/intro"} replace /> : children;
}

function App() {
  return (
    <div className="App grain">
      <AuthProvider>
        <CartProvider>
        <WishlistProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Entry><AuthPage entry /></Entry>} />
              <Route path="/intro" element={<PreLanding />} />
              <Route path="/home" element={<Landing />} />
              <Route path="/store" element={<Store />} />
              <Route path="/saree/:id" element={<ProductDetail />} />
              <Route path="/bag" element={<Bag />} />
              <Route path="/search" element={<Search />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/login" element={<Login />} />
              <Route path="/account" element={<Entry signedInOnly><AuthPage /></Entry>} />
              <Route path="/reset-password" element={<AuthPage initialMode="reset" />} />
              <Route path="/welcome" element={<Navigate to="/account" replace />} />
              <Route path="/special" element={<Special />} />
              <Route path="/qr" element={<QrSticker />} />
              <Route path="/terms" element={<Legal page="terms" />} />
              <Route path="/privacy" element={<Legal page="privacy" />} />
              <Route path="/help" element={<Legal page="help" />} />
              <Route path="/admin" element={<Protected roles={["admin"]}><AdminPortal /></Protected>} />
              <Route path="/manufacturer" element={<Protected roles={["manufacturer", "admin"]}><ManufacturerPortal /></Protected>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <CartDrawer />
          </BrowserRouter>
          <Toaster theme="dark" position="top-center" toastOptions={{ style: { background: "#181614", border: "1px solid rgba(196,165,116,0.3)", color: "#F2EDE4" } }} />
        </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </div>
  );
}

export default App;
