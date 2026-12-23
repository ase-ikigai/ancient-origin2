import "@/App.css";
import { useRef } from "react";
import { Routes, Route, Navigate, useSearchParams } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { AuthProvider, useAuth, storySeen } from "@/context/AuthContext";
import { BrandProvider } from "@/context/BrandContext";
import { CategoriesProvider } from "@/context/CategoriesContext";
import { CartProvider } from "@/context/CartContext";
import { RealProvider } from "@/context/RealContext";
import { WishlistProvider } from "@/context/WishlistContext";
import PreLanding from "@/pages/PreLanding";
import Landing from "@/pages/Landing";
import Store from "@/pages/Store";
import Shop from "@/pages/Shop";
import ProductDetail from "@/pages/ProductDetail";
import Bag from "@/pages/Bag";
import Search from "@/pages/Search";
import Wishlist from "@/pages/Wishlist";
import Checkout from "@/pages/Checkout";
import Login from "@/pages/Login";
import AuthPage from "@/pages/AuthPage";
import Legal from "@/pages/Legal";
import Special from "@/pages/Special";
import SpecialRequests from "@/pages/SpecialRequests";
import QrSticker from "@/pages/QrSticker";
import AdminPortal from "@/pages/AdminPortal";
import { SupportChat } from "@/components/site/SupportChat";
import { CartDrawer } from "@/components/site/CartDrawer";
import { Backdrop } from "@/components/site/Backdrop";
import { Glass } from "@/components/site/Glass";
import { GlideRouter } from "@/components/site/GlideRouter";
import { ModeProvider, useMode } from "@/context/ModeContext";

function Protected({ roles, children }) {
  const { user } = useAuth();
  if (user === null) return <div className="min-h-screen grid place-items-center text-ao-muted">Loading…</div>;
  if (!user || !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

// The front door: the story plays once on each device, then everyone goes to the shop.
function Front() {
  return <Navigate to={storySeen() ? "/store" : "/intro"} replace />;
}

// The sign-in page, unless already signed in on arrival; then straight on to wherever they were
// going. Decided once, so signing in on this page lets the page itself send them onward.
function SignIn({ children }) {
  const { user } = useAuth();
  const [sp] = useSearchParams();
  const skip = useRef(null);
  if (user === null) return <div className="min-h-screen ao-surface" />;
  if (skip.current === null) skip.current = Boolean(user);
  return skip.current ? <Navigate to={sp.get("next") || "/store"} replace /> : children;
}

// Nobody needs an account to order. This only waits to know whether they have one, so that the
// checkout can start with their name and email address filled in.
function OnceKnown({ children }) {
  const { user } = useAuth();
  return user === null ? <div className="min-h-screen ao-surface" /> : children;
}

// Short messages at the top of the screen, in the theme's own colours
function Toasts() {
  const { shade } = useMode();
  return <Toaster theme={shade} position="top-center" toastOptions={{ style: { background: "rgb(var(--ao-raised))", border: "1px solid rgb(var(--ao-line-strong))", color: "rgb(var(--ao-ink))" } }} />;
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
    <BrandProvider>
    <ModeProvider>
    <div className="App grain">
      <Backdrop />
      <Glass />
      <AuthProvider>
        <RealProvider>
        <CartProvider>
        <WishlistProvider>
        <CategoriesProvider>
          <GlideRouter>
            <Routes>
              <Route path="/" element={<Front />} />
              <Route path="/intro" element={<PreLanding />} />
              <Route path="/home" element={<Landing />} />
              <Route path="/store" element={<Store />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/saree/:id" element={<ProductDetail />} />
              <Route path="/bag" element={<Bag />} />
              <Route path="/search" element={<Search />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/checkout" element={<OnceKnown><Checkout /></OnceKnown>} />
              <Route path="/login" element={<Login />} />
              <Route path="/account" element={<SignIn><AuthPage /></SignIn>} />
              <Route path="/reset-password" element={<AuthPage initialMode="reset" />} />
              <Route path="/welcome" element={<Navigate to="/account" replace />} />
              <Route path="/who-we-are" element={<Navigate to="/home" replace />} />
              <Route path="/special" element={<Special />} />
              <Route path="/special-requests" element={<SpecialRequests />} />
              <Route path="/qr" element={<QrSticker />} />
              <Route path="/terms" element={<Legal page="terms" />} />
              <Route path="/privacy" element={<Legal page="privacy" />} />
              <Route path="/exchange" element={<Legal page="exchange" />} />
              <Route path="/help" element={<Legal page="help" />} />
              <Route path="/admin" element={<Protected roles={["admin"]}><AdminPortal /></Protected>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <CartDrawer />
            <SupportChat />
          </GlideRouter>
          <Toasts />
        </CategoriesProvider>
        </WishlistProvider>
        </CartProvider>
        </RealProvider>
      </AuthProvider>
    </div>
    </ModeProvider>
    </BrandProvider>
    </MotionConfig>
  );
}

export default App;
