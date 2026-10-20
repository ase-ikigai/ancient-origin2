import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { useCart } from "@/context/CartContext";
import { api, img, inr } from "@/lib/api";

export default function ProductDetail() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [missing, setMissing] = useState(false);
  const { add } = useCart();

  useEffect(() => {
    api.get(`/products/${id}`).then((r) => setP(r.data)).catch(() => setMissing(true));
  }, [id]);

  return (
    <div className="min-h-screen" data-testid="product-detail-page">
      <Header />
      <div className="mx-auto max-w-[1300px] px-4 sm:px-8 pt-36 sm:pt-40">
        <Link to="/store" className="inline-flex items-center gap-2 text-sm text-[#A8A196] hover:text-[#F2EDE4]" data-testid="back-to-store"><ArrowLeft className="h-4 w-4" /> Back to the collection</Link>
        {missing && <p className="font-display text-3xl mt-10 text-[#A8A196]">This saree could not be found.</p>}
        {p && (
          <div className="grid md:grid-cols-2 gap-12 lg:gap-20 mt-10 fade-up">
            <div className="rounded-t-full border border-[#C4A574]/70 p-[10px] bg-[radial-gradient(ellipse_at_30%_20%,#33261C,#141210_80%)]">
              <div className="relative overflow-hidden rounded-t-full">
                <img src={img(p.image_url)} alt={p.name} className={`w-full aspect-[4/5] object-cover ${p.in_stock ? "" : "grayscale"}`} />
                <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/40 to-transparent" />
              </div>
            </div>
            <div className="md:pt-8">
              <p className="eyebrow">{p.origin || "Heritage apparel"}</p>
              <h1 className="font-display text-5xl lg:text-6xl mt-4 leading-[1.05] text-[#F2EDE4]" data-testid="product-name">{p.name}</h1>
              <div className="flex items-baseline gap-4 mt-6">
                <span className="font-display text-3xl text-[#E8D5AE]" data-testid="product-price">{inr(p.sale_price || p.price)}</span>
                {p.sale_price && <span className="text-[#6F685E] line-through">{inr(p.price)}</span>}
                {p.sale_price && <span className="text-[10px] uppercase tracking-[0.12em] bg-[#8B1E1E] px-2.5 py-1 rounded-sm">Clearance</span>}
              </div>
              <div className="h-px bg-[#35312B] my-8" />
              <p className="text-[17px] text-[#BDB5A8] leading-relaxed whitespace-pre-line" data-testid="product-description">{p.description}</p>
              {p.in_stock ? (
                <button onClick={() => add(p)} className="btn-primary mt-10 w-full sm:min-w-[320px] sm:w-auto" data-testid="add-to-cart-button">
                  Add to cart <ArrowRight className="h-5 w-5" strokeWidth={1.6} />
                </button>
              ) : (
                <p className="mt-10 font-display text-2xl text-[#6F685E]" data-testid="out-of-stock-label">Out of stock</p>
              )}
              <p className="mt-6 text-[13px] text-[#A8A196]">Handwoven - slight irregularities are the signature of the loom.</p>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
