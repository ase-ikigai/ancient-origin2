import { useBrand } from "@/context/BrandContext";

// Whichever contact details the owner has given
export function ContactLines({ className = "" }) {
  const { brand } = useBrand();
  if (!brand.email && !brand.phone && !brand.address) return null;
  return (
    <div className={className} data-testid="contact-lines">
      {brand.email && <a href={`mailto:${brand.email}`} className="block py-1 break-words hover:text-ao-accent">{brand.email}</a>}
      {brand.phone && <a href={`tel:${brand.phone.replace(/[^\d+]/g, "")}`} className="block py-1 hover:text-ao-accent">{brand.phone}</a>}
      {brand.address && <p className="py-1 whitespace-pre-line">{brand.address}</p>}
    </div>
  );
}
