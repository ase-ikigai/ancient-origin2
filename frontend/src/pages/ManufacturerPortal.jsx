import { useEffect, useState } from "react";
import { PortalShell, useUnread } from "@/components/portal/PortalShell";
import { ProductsTable } from "@/components/portal/ProductsTable";
import { OrdersPanel } from "@/components/portal/OrdersPanel";
import { LiveActivity } from "@/components/portal/LiveActivity";
import { api } from "@/lib/api";

export default function ManufacturerPortal() {
  const [tab, setTab] = useState("orders");
  const [products, setProducts] = useState([]);
  const [unread, refreshUnread] = useUnread();
  const load = () => api.get("/portal/products").then((r) => setProducts(r.data));

  useEffect(() => {
    load();
  }, []);

  const tabs = [
    { k: "orders", l: "Assigned orders", badge: unread },
    { k: "sarees", l: "My sarees" },
  ];

  return (
    <PortalShell title="Weaver portal" tabs={tabs} active={tab} setActive={setTab} unread={unread}>
      {tab === "orders" && (
        <>
          <p className="text-sm text-[#A89F91] mb-6">Accept orders assigned to you and send progress updates. The admin confirms each update before customers see it.</p>
          <OrdersPanel isAdmin={false} onRead={refreshUnread} />
          <div className="mt-8 max-w-2xl"><LiveActivity /></div>
        </>
      )}
      {tab === "sarees" && (
        <>
          <p className="text-sm text-[#A89F91] mb-6">New sarees go to the admin for approval. Deleting marks a saree out of stock.</p>
          <ProductsTable products={products} isAdmin={false} reload={load} />
        </>
      )}
    </PortalShell>
  );
}
