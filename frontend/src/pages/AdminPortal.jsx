import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useUnread } from "@/components/portal/PortalShell";
import { AdminShell, VIEWS } from "@/components/admin/AdminShell";
import { OrderDetail, OrderQueue, nextStep, useOrders } from "@/components/admin/Orders";
import { Inventory, ItemForm } from "@/components/admin/Inventory";
import { Approvals, Reports, UserAccess } from "@/components/admin/Workspace";
import { CategoryEditor } from "@/components/admin/CategoryEditor";
import { PaymentsEditor } from "@/components/admin/PaymentsEditor";
import { StatesEditor } from "@/components/admin/StatesEditor";
import { Support, useChats } from "@/components/admin/Support";
import { CompanyEditor } from "@/components/admin/CompanyEditor";
import { api } from "@/lib/api";

// The owner's workspace. Where you are lives in the address (?view=orders&order=…), so a
// refresh or the back button keeps your place.
export default function AdminPortal() {
  const [sp, setSp] = useSearchParams();
  const view = VIEWS.some((v) => v.k === sp.get("view")) ? sp.get("view") : "orders";
  const orderId = sp.get("order");
  const itemId = sp.get("item");
  // Opened from a category: the new item is filed there, and saving goes back to the categories
  const from = sp.get("category");
  // …and the same from a state
  const fromState = sp.get("state");
  const [products, setProducts] = useState([]);
  const [mfrs, setMfrs] = useState([]);
  const [, refreshUnread] = useUnread();
  const { orders, replace, markRead } = useOrders(refreshUnread);

  const support = useChats();

  const loadProducts = () => api.get("/portal/products").then((r) => setProducts(r.data)).catch(() => {});
  const loadMfrs = () => api.get("/admin/manufacturers").then((r) => setMfrs(r.data)).catch(() => {});
  useEffect(() => {
    loadProducts();
    loadMfrs();
  }, []);

  const go = (v, extra = {}) => {
    setSp({ view: v, ...extra });
    window.scrollTo(0, 0);
  };
  const order = orders?.find((o) => o.id === orderId);
  useEffect(() => {
    if (order) markRead(order);
  }, [order?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const item = itemId && itemId !== "new" ? products.find((p) => p.id === itemId) : null;
  const counts = {
    orders: orders ? orders.filter((o) => nextStep(o).urgent).length : 0,
    support: support.chats.filter((c) => c.waiting).length,
    approvals: products.filter((p) => p.status === "pending").length,
  };
  const crumb = view === "orders" && order ? order.order_number : view === "inventory" && itemId ? (item ? item.name : "Add an item") : null;

  return (
    <AdminShell view={view} go={go} counts={counts} crumb={crumb}>
      {view === "orders" && (orders === null ? <p className="text-ao-muted">Loading orders…</p> :
        order ? <OrderDetail order={order} manufacturers={mfrs} onChange={replace} /> :
        <OrderQueue orders={orders} open={(o) => go("orders", { order: o.id })} />)}
      {view === "inventory" && (itemId && (itemId === "new" || item) ?
        <ItemForm key={itemId} initial={item} category={from || ""} stateId={fromState || ""} done={(saved) => { if (saved) loadProducts(); from ? go("categories", { cat: from }) : fromState ? go("states", { state: fromState }) : go("inventory"); }} /> :
        <Inventory products={products} reload={loadProducts} edit={(id) => go("inventory", { item: id })} />)}
      {view === "categories" && <CategoryEditor products={products} reloadProducts={loadProducts} go={go} selected={sp.get("cat")} />}
      {view === "states" && <StatesEditor products={products} reloadProducts={loadProducts} go={go} selected={sp.get("state")} />}
      {view === "approvals" && <Approvals products={products} reload={loadProducts} />}
      {view === "reports" && <Reports />}
      {view === "users" && <UserAccess list={mfrs} reload={loadMfrs} />}
      {view === "support" && <Support {...support} tab={sp.get("tab")} selected={sp.get("chat")} go={go} />}
      {view === "payments" && <PaymentsEditor />}
      {view === "company" && <CompanyEditor />}
    </AdminShell>
  );
}
