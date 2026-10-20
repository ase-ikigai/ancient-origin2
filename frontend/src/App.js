import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth, isReturning } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import PreLanding from "@/pages/PreLanding";
import Landing from "@/pages/Landing";
import Store from "@/pages/Store";
import ProductDetail from "@/pages/ProductDetail";
import Checkout from "@/pages/Checkout";
import Login from "@/pages/Login";
import Welcome from "@/pages/Welcome";
import AdminPortal from "@/pages/AdminPortal";
import ManufacturerPortal from "@/pages/ManufacturerPortal";
import { CartDrawer } from "@/components/site/CartDrawer";

function Protected({ roles, children }) {
  const { user } = useAuth();
  if (user === null) return <div className="min-h-screen grid place-items-center text-[#A89F91]">Loading…</div>;
  if (!user || !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

// signedInOnly: guests may still open the sign-in page; only accounts skip it
function Entry({ children, signedInOnly }) {
  const { user } = useAuth();
  if (user === null) return <div className="min-h-screen bg-[#0B0907]" />;
  const skip = signedInOnly ? Boolean(user) : isReturning(user);
  return skip ? <Navigate to="/store" replace /> : children;
}

function App() {
  return (
    <div className="App grain">
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Entry><PreLanding /></Entry>} />
              <Route path="/home" element={<Landing />} />
              <Route path="/store" element={<Store />} />
              <Route path="/saree/:id" element={<ProductDetail />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/login" element={<Login />} />
              <Route path="/welcome" element={<Entry signedInOnly><Welcome /></Entry>} />
              <Route path="/admin" element={<Protected roles={["admin"]}><AdminPortal /></Protected>} />
              <Route path="/manufacturer" element={<Protected roles={["manufacturer", "admin"]}><ManufacturerPortal /></Protected>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <CartDrawer />
          </BrowserRouter>
          <Toaster theme="dark" position="top-center" toastOptions={{ style: { background: "#14110E", border: "1px solid rgba(212,175,55,0.3)", color: "#F5EFE6" } }} />
        </CartProvider>
      </AuthProvider>
    </div>
  );
}

export default App;
