import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Crown, LayoutDashboard, LogOut, Store, Package, Truck, Boxes, Instagram, Settings, X } from "lucide-react";
import { authRepository } from "../../repositories/authRepository";

export default function BrandSidebar({ brand, active = "Resumen" }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { brandId } = useParams();
  useEffect(() => {
    const toggle = () => setMobileOpen(value => !value);
    window.addEventListener("toggle-mobile-sidebar", toggle);
    return () => window.removeEventListener("toggle-mobile-sidebar", toggle);
  }, []);
  useEffect(() => {
    const defaults = { background:"#090812", surface:"#17131d", surfaceAlt:"#100d17", header:"#100d19", sidebar:"#100d19", text:"#F4EFFA", heading:"#FFFFFF", muted:"#A99EB3", icon:"#BDA0DF", iconActive:"#FFFFFF", accent:"#8B24F5", accentSoft:"#C78BFF", border:"#342A3D", shadow:"#8B24F5", shadowIntensity:28 };
    const theme = { ...defaults, ...(brand.theme || {}) };
    Object.entries(theme).forEach(([key, value]) => {
      const cssKey = key.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`);
      document.documentElement.style.setProperty(`--brand-${cssKey}`, key === "shadowIntensity" ? `${Number(value)}%` : value);
    });
    const colors = Array.isArray(brand.colors) ? brand.colors : [];
    document.documentElement.style.setProperty("--brand-accent", theme.accent || colors[0] || "#8B24F5");
    document.documentElement.style.setProperty("--brand-accent-soft", theme.accentSoft || colors[1] || colors[0] || "#C78BFF");
    return () => Object.keys(theme).forEach(key => {
      const cssKey = key.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`);
      document.documentElement.style.removeProperty(`--brand-${cssKey}`);
    });
  }, [brand]);
  const items = [
    ["Resumen", LayoutDashboard], ["Calendario de Contenido", Store], ["Simulador de Feed", Instagram], ["Finanzas", Store],
    ["Inventario", Boxes], ["Productos", Package], ["Faltantes", Store],
    ["Proveedores", Truck], ["Pedidos", Store], ["Reportes", Store], ["Configuración", Settings]
  ];
  return (
    <>
    {mobileOpen && <button className="sidebar-backdrop" aria-label="Cerrar menú" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar${mobileOpen ? " sidebar-open" : ""}`}>
      <button className="sidebar-mobile-close" aria-label="Cerrar menú" onClick={() => setMobileOpen(false)}><X size={19}/></button>
      <div className="sidebar-brand"><div className="crown-mark"><Crown size={29} /></div><div><strong>MULTI-STORE</strong><small>Panel de administración</small></div></div>
      <button className="current-brand" onClick={() => { setMobileOpen(false); navigate("/brands"); }}>
        <span className="current-brand-logo">{brand.logoUrl ? <img src={brand.logoUrl} alt="" /> : <Store size={19} />}</span>
        <span><strong>{brand.name}</strong><small>{brand.category}</small></span><ArrowLeft className="switch-arrow" size={15} />
      </button>
      <nav className="side-nav">
        {items.map(([label, Icon]) => <button key={label} className={`nav-item ${active === label ? "active" : ""}`} onClick={() => { setMobileOpen(false); return label === "Resumen" ? navigate(`/brand/${brandId}`) : label === "Calendario de Contenido" ? navigate(`/brand/${brandId}/calendar`) : label === "Simulador de Feed" ? navigate(`/brand/${brandId}/feed`) : label === "Finanzas" ? navigate(`/brand/${brandId}/finance`) : label === "Proveedores" ? navigate(`/brand/${brandId}/suppliers`) : label === "Productos" ? navigate(`/brand/${brandId}/products`) : label === "Inventario" ? navigate(`/brand/${brandId}/inventory`) : label === "Faltantes" ? navigate(`/brand/${brandId}/missing`) : label === "Pedidos" ? navigate(`/brand/${brandId}/orders`) : label === "Reportes" ? navigate(`/brand/${brandId}/reports`) : label === "Configuración" ? navigate(`/brand/${brandId}/settings`) : window.alert("Este módulo estará disponible en una próxima etapa."); }}><Icon size={18} /><span>{label}</span></button>)}
      </nav>
      <div className="sidebar-plan"><Crown size={24} /><strong>Tu espacio de trabajo</strong><p>Todas tus marcas, en un solo lugar.</p><button onClick={() => { setMobileOpen(false); navigate("/brands"); }}>Cambiar de marca</button></div>
      <button className="sidebar-logout" onClick={() => { setMobileOpen(false); authRepository.signOut(); }}><LogOut size={16} /> Cerrar sesión</button>
    </aside>
    </>
  );
}
