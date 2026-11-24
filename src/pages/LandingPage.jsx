import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Crown, Home, Menu, ShoppingBag, Send, Sparkles, Store, X } from "lucide-react";
import { publicBrandRepository } from "../repositories/publicBrandRepository";

const CONTACT_EMAIL = "multi.store.oficial.contacto@gmail.com";

const safeUrl = (value) => {
  if (!value || typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
};

function BrandArtwork({ brand, className = "", priority = false }) {
  const image = brand.bannerUrl || brand.logoUrl;
  return <div className={`landing-artwork ${className}`}>
    {image ? <img src={image} alt="" loading={priority ? "eager" : "lazy"} /> : <div className="landing-artwork-fallback"><Store size={42}/></div>}
    <div className="landing-artwork-shade" />
  </div>;
}

function BrandCard({ brand }) {
  const storeUrl = safeUrl(brand.website);
  return <article className="landing-brand-card">
    <BrandArtwork brand={brand}/>
    {brand.logoUrl && <img className="landing-card-logo" src={brand.logoUrl} alt="" loading="lazy"/>}
    <div className="landing-brand-card-content">
      {storeUrl
        ? <a className="landing-store-button" href={storeUrl} target="_blank" rel="noopener noreferrer">Ir a la tienda <ArrowRight size={15}/></a>
        : <span className="landing-store-unavailable">Tienda online próximamente</span>}
    </div>
  </article>;
}

function scrollToSection(event, id) {
  event.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function LandingPage({ onAdminAccess }) {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSlide, setActiveSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoClicks, setLogoClicks] = useState(0);
  const [contact, setContact] = useState({ name: "", email: "", message: "" });

  useEffect(() => {
    let active = true;
    publicBrandRepository.getAll().then((items) => { if (active) setBrands(items); })
      .catch((err) => { if (active) setError("No pudimos cargar las marcas en este momento. Intentá nuevamente en unos instantes."); console.error("Landing catalog:", err); })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (brands.length < 2) return undefined;
    const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % brands.length), 5200);
    return () => window.clearInterval(timer);
  }, [brands.length]);

  useEffect(() => { if (activeSlide >= brands.length) setActiveSlide(0); }, [activeSlide, brands.length]);

  const heroBrands = useMemo(() => brands.length ? Array.from({ length: Math.min(4, brands.length) }, (_, index) => brands[(activeSlide + index) % brands.length]) : [], [brands, activeSlide]);
  const handleLogoClick = () => {
    const next = logoClicks + 1;
    setLogoClicks(next);
    if (next >= 5) { setLogoClicks(0); onAdminAccess?.(); }
    else window.setTimeout(() => setLogoClicks((current) => current === next ? 0 : current), 2200);
  };
  const moveSlide = (direction) => setActiveSlide((current) => (current + direction + brands.length) % brands.length);
  const handleContactSubmit = (event) => {
    event.preventDefault();
    const subject = encodeURIComponent(`Consulta desde Multi-Store - ${contact.name.trim()}`);
    const body = encodeURIComponent(`Nombre: ${contact.name.trim()}\nEmail: ${contact.email.trim()}\n\nMensaje:\n${contact.message.trim()}`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  };

  return <main className="public-landing">
    <header className="landing-header">
      <div className="landing-header-inner">
        <button className="landing-brand-lockup" onClick={handleLogoClick} aria-label="Multi-Store"><Crown/><span>MULTI-STORE</span></button>
        <button className="landing-mobile-menu" onClick={() => setMenuOpen((value) => !value)} aria-label="Abrir menú">{menuOpen ? <X/> : <Menu/>}</button>
        <nav className={menuOpen ? "is-open" : ""}>
          <a className="active" href="#inicio" onClick={(event) => { scrollToSection(event, "inicio"); setMenuOpen(false); }}><Home size={13}/> Inicio</a>
          <a href="#marcas" onClick={(event) => { scrollToSection(event, "marcas"); setMenuOpen(false); }}>Marcas</a>
          <a href="#nosotros" onClick={(event) => { scrollToSection(event, "nosotros"); setMenuOpen(false); }}>Nosotros</a>
          <a href="#contacto" onClick={(event) => { scrollToSection(event, "contacto"); setMenuOpen(false); }}>Contacto</a>
        </nav>
      </div>
    </header>

    <section className="landing-hero" id="inicio">
      <div className="landing-hero-glow"/><div className="landing-hero-copy">
        <span className="landing-eyebrow"><Sparkles size={13}/> Tu ecosistema de marcas</span>
        <h1>Un universo<br/>de marcas, en un<br/><em>solo lugar</em></h1>
        <p>Descubrí todas nuestras marcas y accedé<br className="desktop-break"/> a sus tiendas, gestioná tu negocio y hacé crecer<br className="desktop-break"/> tus emprendimientos desde un único panel.</p>
        <a className="landing-primary-button" href="#marcas" onClick={(event) => scrollToSection(event, "marcas")}>Explorar marcas <ArrowRight size={17}/></a>
      </div>
      <div className="landing-hero-gallery" aria-label="Marcas destacadas">
        {brands.length ? <>
          <div className="landing-hero-crown"><Crown/></div>
          <div className="landing-hero-mosaic">
            {heroBrands.map((brand, index) => <div key={brand.id} className={`landing-hero-panel panel-${index + 1} ${index === 0 ? "is-active" : ""}`}>
              <BrandArtwork brand={brand}/>{brand.logoUrl && <img className="landing-hero-brand-logo" src={brand.logoUrl} alt="" loading="lazy"/>}
            </div>)}
          </div>
          {brands.length > 1 && <div className="landing-hero-controls"><button onClick={() => moveSlide(-1)} aria-label="Anterior"><ChevronLeft/></button><div>{brands.map((brand, index) => <button key={brand.id} className={index === activeSlide ? "active" : ""} onClick={() => setActiveSlide(index)} aria-label={`Ir a marca ${index + 1}`}/>)}</div><button onClick={() => moveSlide(1)} aria-label="Siguiente"><ChevronRight/></button></div>}
        </> : <div className="landing-hero-empty"><Crown/><span>{loading ? "Preparando el universo de marcas..." : "Un universo de posibilidades"}</span></div>}
      </div>
      <div className="landing-hero-bottom-line"/>
    </section>

    <section className="landing-section landing-featured" id="marcas">
      <div className="landing-section-heading"><div><span className="landing-section-marker"/><h2>Nuestras Marcas</h2><p>Elegí tu marca favorita y descubrí todo lo que tenemos para vos.</p></div><span className="landing-results-count">{brands.length} {brands.length === 1 ? "marca" : "marcas"} <ArrowDownRight size={15}/></span></div>
      {error && <div className="landing-error">{error}</div>}
      {loading ? <div className="landing-loading"><span className="loader"/> Cargando marcas...</div> : brands.length ? <div className={`landing-brand-carousel ${brands.length > 4 ? "is-infinite" : ""}`}>
        {brands.length > 4 ? <div className="landing-brand-track">{[...brands, ...brands].map((brand, index) => <div className="landing-brand-slide" key={`${brand.id}-${index}`}><BrandCard brand={brand}/></div>)}</div> : <div className="landing-featured-grid">{brands.map((brand) => <BrandCard key={brand.id} brand={brand}/>)}</div>}
      </div> : <div className="landing-empty"><Store/><strong>Todavía no hay marcas publicadas</strong><span>Pronto vas a poder descubrir nuestras tiendas.</span></div>}
    </section>

    <section className="landing-about" id="nosotros">
      <div className="landing-about-copy"><span className="landing-section-marker"/><h2>¿Qué es<br/>Multi-Store?</h2><p>Somos un ecosistema de marcas que te ofrece una experiencia única para descubrir, comprar y gestionar tus emprendimientos favoritos.</p><ul><li><Check/> Múltiples marcas en un solo lugar</li><li><Check/> Gestión centralizada y eficiente</li><li><Check/> Todo el poder de tenerlo en un único panel</li></ul><a href="#marcas" onClick={(event) => scrollToSection(event, "marcas")} className="landing-primary-button">Conocé más <ArrowRight size={16}/></a></div>
      <div className="landing-about-visual"><div className="landing-orbit orbit-a"/><div className="landing-orbit orbit-b"/><div className="landing-crown-stage"><Crown/></div><span className="landing-stage-glow"/></div>
      <div className="landing-stats"><article><ShoppingBag/><div><strong>+200</strong><span>Productos</span></div></article><article><Store/><div><strong>+100</strong><span>Ventas</span></div></article><article><Sparkles/><div><strong>+25</strong><span>Marcas</span></div></article><article><ArrowUpRight/><div><strong>∞</strong><span>Posibilidades</span></div></article></div>
    </section>

    <section className="landing-contact" id="contacto">
      <div className="landing-contact-intro"><span className="landing-section-marker"/><span className="landing-eyebrow"><Send size={13}/> Estamos para ayudarte</span><h2>Hablemos de tu<br/><em>próximo proyecto</em></h2><p>¿Tenés una consulta, una propuesta o querés conocer más sobre Multi-Store? Escribinos.</p><a href={`mailto:${CONTACT_EMAIL}`} className="landing-contact-email">{CONTACT_EMAIL} <ArrowUpRight size={16}/></a></div>
      <form className="landing-contact-form" onSubmit={handleContactSubmit}>
        <label>Nombre<input required maxLength={80} value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} placeholder="Tu nombre"/></label>
        <label>Correo electrónico<input required type="email" maxLength={120} value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} placeholder="tu@email.com"/></label>
        <label>Mensaje<textarea required rows={4} maxLength={2000} value={contact.message} onChange={(event) => setContact({ ...contact, message: event.target.value })} placeholder="Contanos en qué podemos ayudarte..."/></label>
        <button type="submit" className="landing-primary-button">Enviar mensaje <ArrowRight size={16}/></button>
        <small>Se abrirá tu aplicación de correo para enviar el mensaje.</small>
      </form>
    </section>

    <footer className="landing-footer"><div className="landing-footer-main"><div className="landing-footer-brand"><Crown/><div><strong>MULTI-STORE</strong><span>Gestioná. Crecé. Todo en un solo lugar.</span></div></div><nav><a href="#inicio" onClick={(event) => scrollToSection(event, "inicio")}>Inicio</a><a href="#marcas" onClick={(event) => scrollToSection(event, "marcas")}>Marcas</a><a href="#nosotros" onClick={(event) => scrollToSection(event, "nosotros")}>Nosotros</a><a href="#contacto" onClick={(event) => scrollToSection(event, "contacto")}>Contacto</a></nav><div className="landing-socials"/></div><div className="landing-footer-bottom">© {new Date().getFullYear()} Multi-Store. Todos los derechos reservados.</div></footer>
  </main>;
}
