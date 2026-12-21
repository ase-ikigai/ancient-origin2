import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { CartDrawer } from "@/components/site/CartDrawer";
import { server } from "@/test-utils/mockApi";

function Where() {
  const l = useLocation();
  return <output data-testid="location">{l.pathname + l.search + l.hash}</output>;
}

export const USERS = {
  admin: { id: "owner", role: "admin", name: "Owner", email: "owner@example.com" },
  maker: { id: "studio", role: "manufacturer", name: "Sample Studio", email: "studio@example.com" },
  customer: { id: "asha", role: "customer", name: "Asha", email: "asha@example.com" },
};

// Signs a user in the way the app does on load: a stored token answered by /auth/me
export function signIn(role) {
  localStorage.setItem("ao_token", `token-${role}`);
  server.routes["GET /auth/me"] = USERS[role];
}

// Renders `ui` inside the app's providers at `route`. Give `path` to mount it on a pattern
// (for useParams); every other address renders nothing, so navigations show in `location`.
export function renderAt(ui, { route = "/", path } = {}) {
  return render(
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <MemoryRouter initialEntries={[route]}>
            {path ? <Routes><Route path={path} element={ui} /><Route path="*" element={null} /></Routes> : ui}
            <CartDrawer />
            <Where />
          </MemoryRouter>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>,
  );
}

export const product = (over = {}) => ({
  id: "p1", name: "Neel Floral Vase", category: "pottery", origin: "Jaipur", price: 1850, sale_price: null,
  description: "Cobalt petals.", image_url: "/demo/neel-floral-vase.jpg", in_stock: true, is_new: false, status: "approved", ...over,
});

// Mounts children only once /auth/me has answered, as the app's Protected route does
export function AfterSignIn({ children }) {
  const { user } = useAuth();
  return user ? children : null;
}
