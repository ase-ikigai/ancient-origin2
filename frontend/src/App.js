import "@/App.css";
import { useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth, isReturning } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import PreLanding from "@/pages/PreLanding";
import Landing from "@/pages/Landing";
import Store from "@/pages/Store";
import ProductDetail from "@/pages/ProductDetail";
import Checkout from "@/pages/Checkout";
import Login from "@/pages/Login";
import AuthPage from "@/pages/AuthPage";
import Legal from "@/pages/Legal";
import AdminPortal from "@/pages/AdminPortal";
import CraftPage from "@/pages/CraftPage";
import { CartDrawer } from "@/components/site/CartDrawer";

// Old /saree/:id links keep working.
function LegacyProduct() {
  const { id } = useParams();
  return <Navigate to={`/product/${id}`} replace />;
}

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
  return skip.current ? <Navigate to="/store" replace /> : children;
}

function App() {
  return (
    <div className="App grain">
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Entry><AuthPage entry /></Entry>} />
              <Route path="/intro" element={<PreLanding />} />
              <Route path="/home" element={<Landing />} />
              <Route path="/store" element={<Store />} />
              <Route path="/crafts/:slug" element={<CraftPage />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/saree/:id" element={<LegacyProduct />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/login" element={<Login />} />
              <Route path="/account" element={<Entry signedInOnly><AuthPage /></Entry>} />
              <Route path="/reset-password" element={<AuthPage initialMode="reset" />} />
              <Route path="/welcome" element={<Navigate to="/account" replace />} />
              <Route path="/terms" element={<Legal page="terms" />} />
              <Route path="/privacy" element={<Legal page="privacy" />} />
              <Route path="/help" element={<Legal page="help" />} />
              <Route path="/admin" element={<Protected roles={["admin"]}><AdminPortal /></Protected>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <CartDrawer />
          </BrowserRouter>
          <Toaster theme="dark" position="top-center" toastOptions={{ style: { background: "#181614", border: "1px solid rgba(196,165,116,0.3)", color: "#F2EDE4" } }} />
        </CartProvider>
      </AuthProvider>
    </div>
  );
}

export default App;
