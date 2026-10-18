import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import AuthPage from "@/pages/AuthPage";
import Landing from "@/pages/Landing";
import Store from "@/pages/Store";
import ProductDetail from "@/pages/ProductDetail";
import Checkout from "@/pages/Checkout";
import Login from "@/pages/Login";
import AdminPortal from "@/pages/AdminPortal";
import ManufacturerPortal from "@/pages/ManufacturerPortal";
import { CartDrawer } from "@/components/site/CartDrawer";
import { StylistChat } from "@/components/site/StylistChat";

function Protected({ roles, children }) {
  const { user } = useAuth();
  if (user === null) return <div className="min-h-screen grid place-items-center text-[#A89F91]">Loading…</div>;
  if (!user || !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

function AuthGate() {
  const { user } = useAuth();
  if (user === null) return <div className="min-h-screen grid place-items-center text-[#A89F91]">Loading…</div>;
  if (user && user.role === "customer") return <Navigate to="/store" replace />;
  return <AuthPage />;
}

function HomeRoute() {
  const { user } = useAuth();
  if (user === null) return <div className="min-h-screen grid place-items-center text-[#A89F91]">Loading…</div>;
  if (user && user.role === "customer") return <Navigate to="/store" replace />;
  return <Landing />;
}

function App() {
  return (
    <div className="App grain">
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomeRoute />} />
              <Route path="/welcome" element={<AuthGate />} />
              <Route path="/store" element={<Store />} />
              <Route path="/saree/:id" element={<ProductDetail />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/login" element={<Login />} />
              <Route path="/admin" element={<Protected roles={["admin"]}><AdminPortal /></Protected>} />
              <Route path="/manufacturer" element={<Protected roles={["manufacturer", "admin"]}><ManufacturerPortal /></Protected>} />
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
