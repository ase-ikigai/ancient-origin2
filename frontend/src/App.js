import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import Landing from "@/pages/Landing";
import Store from "@/pages/Store";
import ProductDetail from "@/pages/ProductDetail";
import Checkout from "@/pages/Checkout";
import Login from "@/pages/Login";
import Special from "@/pages/Special";
import QrSticker from "@/pages/QrSticker";
import AdminPortal from "@/pages/AdminPortal";
import CraftPage from "@/pages/CraftPage";
import { CartDrawer } from "@/components/site/CartDrawer";
import { StylistChat } from "@/components/site/StylistChat";

// Old /saree/:id links keep working.
function LegacyProduct() {
  const { id } = useParams();
  return <Navigate to={`/product/${id}`} replace />;
}

function Protected({ roles, children }) {
  const { user } = useAuth();
  if (user === null) return <div className="min-h-screen grid place-items-center text-[#A89F91]">Loading…</div>;
  if (!user || !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  return (
    <div className="App grain">
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/store" element={<Store />} />
              <Route path="/crafts/:slug" element={<CraftPage />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/saree/:id" element={<LegacyProduct />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/login" element={<Login />} />
              <Route path="/special" element={<Special />} />
              <Route path="/qr" element={<QrSticker />} />
              <Route path="/admin" element={<Protected roles={["admin"]}><AdminPortal /></Protected>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <CartDrawer />
            <StylistChat />
          </BrowserRouter>
          <Toaster theme="dark" position="top-center" toastOptions={{ style: { background: "#14110E", border: "1px solid rgba(212,175,55,0.3)", color: "#F5EFE6" } }} />
        </CartProvider>
      </AuthProvider>
    </div>
  );
}

export default App;
