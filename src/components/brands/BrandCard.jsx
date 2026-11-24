import { ArrowUpRight, Store } from "lucide-react";

export default function BrandCard({ brand, onClick }) {
  return (
    <button className="brand-card" onClick={onClick}>
      <div className="brand-card-banner" style={brand.bannerUrl ? { backgroundImage: `linear-gradient(180deg, transparent, rgba(9,8,18,.78)), url("${brand.bannerUrl}")` } : {}}>
        <span className="brand-open"><ArrowUpRight size={15} /></span>
      </div>
      <div className="brand-card-body">
        <div className="brand-card-logo">{brand.logoUrl ? <img src={brand.logoUrl} alt="" /> : <Store size={24} />}</div>
        <div className="brand-card-copy"><h3>{brand.name}</h3><p>{brand.category}</p></div>
      </div>
      <p className="brand-card-description">{brand.description || "Todavía no agregaste una descripción para esta marca."}</p>
      <div className="brand-card-footer"><div className="swatches">{(brand.colors || []).slice(0, 5).map((color, i) => <i key={i} style={{ background: color }} />)}</div><span>Ingresar al panel <ArrowUpRight size={13} /></span></div>
    </button>
  );
}
