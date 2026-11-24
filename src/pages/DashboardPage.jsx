import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, ChartNoAxesColumnIncreasing, ChevronDown, CircleAlert, Cuboid, Crown, ExternalLink, Menu, Package, ShoppingCart, Shirt, Truck, Users, Wallet, Zap, MapPin, Clock3, Store, Route, Boxes, ClipboardList } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { brandRepository } from "../repositories/brandRepository";
import { productRepository } from "../repositories/productRepository";
import { inventoryRepository } from "../repositories/inventoryRepository";
import { supplierRepository } from "../repositories/supplierRepository";
import { missingRepository } from "../repositories/missingRepository";
import { orderRepository } from "../repositories/orderRepository";
import { financeRepository } from "../repositories/financeRepository";
import BrandSidebar from "../components/layout/BrandSidebar";
import { WeekCalendar } from "../components/calendar/ContentCalendar";

const money = value => Number(value || 0).toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const dateOf = value => value?.toDate ? value.toDate() : value instanceof Date ? value : value?.seconds ? new Date(value.seconds * 1000) : value ? new Date(value) : null;
const validUrl = value => { if (!value) return ""; try { return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`).href; } catch { return ""; } };
const themeVars = theme => Object.fromEntries(Object.entries(theme || {}).map(([key,value]) => [`--brand-${key.replace(/[A-Z]/g,m=>`-${m.toLowerCase()}`)}`, key === "shadowIntensity" ? `${value}%` : value]));

function Metric({ label, value, hint, tone = "purple" }) {
  return <div className="metric"><span>{label}</span><strong className={tone}>{value}</strong><small className="metric-hint">{hint}</small></div>;
}
function FinanceChart({ entries }) {
  const months = useMemo(() => {
    const now = new Date();
    const values = Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(now.getDate()-6+i);d.setHours(0,0,0,0);return {key:`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,label:d.toLocaleDateString("es-AR",{weekday:"short"}).replace(".",""),income:0,profit:0};});
    entries.forEach(entry => { const d=dateOf(entry.createdAt); if(!d)return; const m=values.find(x=>x.key===`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`); if(!m)return; if(entry.type==="expense")m.profit-=Number(entry.amount||0);else {m.income+=Number(entry.amount||0);m.profit+=Number(entry.amount||0);} });
    return values;
  }, [entries]);
  const max=Math.max(1,...months.flatMap(m=>[m.income,m.profit]));
  const points=(key)=>months.map((m,i)=>`${22+i*53},${104-(Math.max(0,m[key])/max)*83}`).join(" ");
  const area=(key)=>`M ${points(key).replaceAll(" "," L ")} L 340,112 L 22,112 Z`;
  return <div className="dashboard-chart">
    <div className="chart-legend"><span><i/>Ingresos</span><span><i/>Ganancias</span></div>
    <div className="finance-line-chart">
      <div className="chart-y-labels"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0</span></div>
      <svg viewBox="0 0 360 124" preserveAspectRatio="none" role="img" aria-label="Evolución de ingresos y ganancias">
        {[20,42,64,86,108].map(y=><line key={y} x1="20" x2="350" y1={y} y2={y} className="chart-grid-line"/>)}
        <defs><linearGradient id="incomeFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a52cff" stopOpacity=".42"/><stop offset="1" stopColor="#a52cff" stopOpacity="0"/></linearGradient><linearGradient id="profitFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#c58aff" stopOpacity=".28"/><stop offset="1" stopColor="#c58aff" stopOpacity="0"/></linearGradient></defs>
        <path d={area("income")} fill="url(#incomeFill)"/><path d={area("profit")} fill="url(#profitFill)"/>
        <polyline points={points("income")} className="chart-line income-line"/><polyline points={points("profit")} className="chart-line expense-line"/>
        {months.map((m,i)=><g key={m.key}><circle cx={22+i*53} cy={104-(m.income/max)*83} r="3.5" className="chart-point income-point"/><circle cx={22+i*53} cy={104-(m.expenses/max)*83} r="3.5" className="chart-point expense-point"/></g>)}
      </svg>
      <div className="chart-x-labels">{months.map(m=><span key={m.key}>{m.label}</span>)}</div>
    </div>
  </div>;
}

export default function DashboardPage() {
  const { brandId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [brand,setBrand]=useState(null),[products,setProducts]=useState([]),[inventory,setInventory]=useState([]),[suppliers,setSuppliers]=useState([]),[missing,setMissing]=useState([]),[orders,setOrders]=useState([]),[entries,setEntries]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
  const refresh=useCallback(async()=>{
    const [b,p,i,s,m,o,f]=await Promise.all([brandRepository.getById(brandId,user.uid),productRepository.getAll(brandId),inventoryRepository.getAll(brandId),supplierRepository.getAll(brandId),missingRepository.getAll(brandId),orderRepository.getAll(brandId),financeRepository.getAll(brandId)]);
    if(!b){navigate("/brands",{replace:true});return;}
    setBrand(b);setProducts(p);setInventory(i);setSuppliers(s);setMissing(m);setOrders(o);setEntries(f);
  },[brandId,user.uid,navigate]);
  useEffect(()=>{let live=true;refresh().catch(e=>setError(e.message||"No se pudieron cargar los datos del panel.")).finally(()=>live&&setLoading(false));return()=>{live=false}},[refresh]);

  const stats=useMemo(()=>{
    const totalStock=inventory.reduce((n,r)=>n+Number(r.stock||0),0);
    const noStock=inventory.filter(r=>Number(r.stock||0)<=0).length;
    const lowStock=inventory.filter(r=>Number(r.stock||0)>0&&Number(r.stock||0)<=3).length;
    const activeMissing=missing.filter(m=>(m.lines||[]).some(l=>Math.max(0,Number(l.quantity||0)-Number(l.received||0))>0));
    const missingUnits=activeMissing.reduce((n,m)=>n+(m.lines||[]).reduce((a,l)=>a+Math.max(0,Number(l.quantity||0)-Number(l.received||0)),0),0);
    const income=entries.filter(e=>e.type!=="expense").reduce((n,e)=>n+Number(e.amount||0),0);
    const expenses=entries.filter(e=>e.type==="expense").reduce((n,e)=>n+Number(e.amount||0),0);
    const monthStart=new Date();monthStart.setDate(1);monthStart.setHours(0,0,0,0);
    const monthEntries=entries.filter(e=>{const d=dateOf(e.createdAt);return d&&d>=monthStart;});
    const monthIncome=monthEntries.filter(e=>e.type!=="expense").reduce((n,e)=>n+Number(e.amount||0),0);
    const monthExpenses=monthEntries.filter(e=>e.type==="expense").reduce((n,e)=>n+Number(e.amount||0),0);
    const orderLines=orders.flatMap(o=>(o.lines||[]).map(l=>({...l,order:o})));
    const pendingLines=orderLines.filter(l=>!l.inStock||!l.stamped||!l.paid);
    const expected=orderLines.reduce((n,l)=>n+Number(l.quantity||0)*Number(l.salePrice||0),0);
    const paid=orderLines.filter(l=>l.paid).reduce((n,l)=>n+Number(l.quantity||0)*Number(l.salePrice||0),0);
    return {productCount:products.length,totalStock,noStock,lowStock,supplierCount:suppliers.length,missingCount:activeMissing.length,missingUnits,orderCount:orders.length,orderLines:orderLines.length,pendingLines:pendingLines.length,income,expenses,profit:income-expenses,monthIncome,monthExpenses,monthProfit:monthIncome-monthExpenses,expected,paid};
  },[inventory,missing,entries,orders,products,suppliers]);

  const routeStops=useMemo(()=>{
    const grouped=new Map();
    missing.filter(order=>(order.lines||[]).some(line=>Number(line.received||0)<Number(line.quantity||0)))
      .forEach(order=>(order.lines||[]).forEach(line=>{
        const remaining=Math.max(0,Number(line.quantity||0)-Number(line.received||0));
        if(!remaining)return;
        const supplier=suppliers.find(item=>item.id===line.supplierId);
        const id=line.supplierId||`unknown-${line.supplierName||"supplier"}`;
        if(!grouped.has(id))grouped.set(id,{id,name:line.supplierName||supplier?.name||"Proveedor",location:supplier?.location||"",lines:[]});
        const stop=grouped.get(id);
        const existing=stop.lines.find(item=>item.itemId===line.itemId&&item.size===line.size&&item.color===line.color);
        if(existing)existing.quantity+=remaining;
        else stop.lines.push({...line,quantity:remaining});
      }));
    return [...grouped.values()];
  },[missing,suppliers]);
  const missingMapUrl=useMemo(()=>{
    const locations=routeStops.map(stop=>stop.location).filter(Boolean);
    if(!locations.length)return "";
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(locations[locations.length-1])}${locations.length>1?`&waypoints=${encodeURIComponent(locations.slice(0,-1).join("|"))}`:""}&travelmode=walking`;
  },[routeStops]);
  const storeUrl=validUrl(brand?.storeUrl);
  const imagePlaceholder="https://marketplace.canva.com/ezsVo/MAE-guezsVo/1/tl/canva-icono-de-foto.-icono-de-imagen.-MAE-guezsVo.png";
  const dashboardImages={inventory:brand?.dashboardImages?.inventory||imagePlaceholder,missing:brand?.dashboardImages?.missing||imagePlaceholder,suppliers:brand?.dashboardImages?.suppliers||imagePlaceholder,products:brand?.dashboardImages?.products||imagePlaceholder};
  const quickActions=[["Agregar producto",Package,"/products?new=1"],["Actualizar inventario",ShoppingCart,"/inventory"],["Agregar gasto",Wallet,"/finance?new=expense"],["Crear encargo",ClipboardList,"/orders?new=1"],["Ver reportes",ChartNoAxesColumnIncreasing,"/reports"],["Configurar marca",Crown,"/settings"]];
  if(loading)return <div className="app-loader"><span className="loader"/> Cargando panel...</div>;
  if(!brand)return <div className="app-loader">{error||"No se pudo cargar la marca."} <button className="button button-secondary" onClick={()=>navigate("/brands")}>Volver a marcas</button></div>;
  return <div className="dashboard-shell brand-themed" style={themeVars(brand.theme)}>
    <BrandSidebar brand={brand}/><main className="dashboard-main">
      <header className="dashboard-topbar"><button className="mobile-menu" aria-label="Abrir menú" onClick={() => window.dispatchEvent(new Event("toggle-mobile-sidebar"))}><Menu size={20}/></button><div className="top-search"><span>⌕</span><input placeholder={`Buscar en ${brand.name}...`} onKeyDown={e=>{if(e.key==="Enter")navigate(`/brand/${brandId}/products?search=${encodeURIComponent(e.currentTarget.value)}`)}}/></div><div className="top-user"><div className="avatar">{(user.displayName||user.email||"A").slice(0,1).toUpperCase()}</div><div><strong>{user.displayName||user.email?.split("@")[0]}</strong><small>Administrador</small></div><ChevronDown size={15}/></div></header>
      <section className="brand-hero" style={brand.bannerUrl?{backgroundImage:`linear-gradient(90deg,rgba(12,9,22,.94) 0%,rgba(12,9,22,.68) 55%,rgba(12,9,22,.18) 100%),url("${brand.bannerUrl}")`}:{}}><div className="hero-logo">{brand.logoUrl?<img src={brand.logoUrl} alt={`Logo ${brand.name}`}/>:<Crown size={48}/>}</div><div className="hero-divider"/><div className="hero-copy"><h1>Panel de {brand.name}</h1><p>{brand.description||`Gestioná el contenido, stock, pedidos y finanzas de ${brand.name}.`}</p><span>{brand.category}</span></div>{storeUrl?<a className="button button-primary hero-store" href={storeUrl} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Ver tienda <ArrowRight size={15}/></a>:<button className="button button-secondary hero-store" onClick={()=>navigate(`/brand/${brandId}/settings`)}><Store size={15}/> Configurar tienda</button>}</section>
      {error&&<div className="form-error global-error">{error} <button onClick={()=>{setError("");setLoading(true);refresh().catch(e=>setError(e.message)).finally(()=>setLoading(false))}}>Reintentar</button></div>}
      <div className="dashboard-row primary-row"><WeekCalendar brandId={brandId} onOpenCalendar={()=>navigate(`/brand/${brandId}/calendar`)}/>
        <section className="panel finance-panel"><div className="panel-heading"><div className="panel-title"><ChartNoAxesColumnIncreasing/><div><h2>Finanzas de la marca</h2><p>Resumen del mes actual</p></div></div><button className="select-dark" onClick={()=>navigate(`/brand/${brandId}/finance`)}>Ver finanzas <ArrowRight size={13}/></button></div><div className="metrics"><Metric label="Ingresos" value={money(stats.monthIncome)} hint="Este mes" tone="purple"/><Metric label="Ganancias" value={money(stats.monthProfit)} hint="Ingresos − gastos" tone="white"/><Metric label="Gastos" value={money(stats.monthExpenses)} hint="Este mes" tone="white"/></div><FinanceChart entries={entries}/><div className="finance-panel-footer"><span>Acumulado histórico: {money(stats.income)} ingresos · {money(stats.expenses)} gastos</span><button onClick={()=>navigate(`/brand/${brandId}/finance`)}>Abrir módulo <ArrowRight size={13}/></button></div></section>
      </div>
      <div className="dashboard-row stats-row">
        <section className="panel inventory-card"><div className="panel-title"><Cuboid/><h2>Inventario</h2><button onClick={()=>navigate(`/brand/${brandId}/inventory`)}>Ver todo <ArrowRight size={13}/></button></div><div className="inventory-content"><div className="donut" style={{background:`conic-gradient(#30d68b 0 ${inventory.length?((inventory.length-stats.noStock)/inventory.length)*100:0}%,#f4a72d 0 ${inventory.length?((inventory.length-stats.noStock-stats.lowStock)/inventory.length)*100:0}%,#e64b65 0 100%)`}}><div><strong>{inventory.length?Math.round((inventory.length-stats.noStock)/inventory.length*100):0}%</strong></div></div></div><small className="inventory-total">{stats.totalStock.toLocaleString("es-AR")} unidades · {inventory.length} artículos</small><img className="dashboard-card-image inventory-photo" src={dashboardImages.inventory} alt="Imagen de inventario"/></section>
        <section className="panel stat-card"><div className="panel-title"><Shirt/><h2>Productos</h2><button onClick={()=>navigate(`/brand/${brandId}/products`)}>Ver todos <ArrowRight size={13}/></button></div><div className="stat-card-body"><div><strong>{stats.productCount}</strong><span>Productos activos</span><small>{products.filter(p=>Number(p.stock||0)>0).length} con stock disponible</small></div><img className="dashboard-card-image" src={dashboardImages.products} alt="Imagen de productos"/></div></section>
        <section className="panel stat-card"><div className="panel-title"><Truck/><h2>Proveedores</h2><button onClick={()=>navigate(`/brand/${brandId}/suppliers`)}>Ver todos <ArrowRight size={13}/></button></div><div className="stat-card-body"><div><strong>{stats.supplierCount}</strong><span>Proveedores activos</span><small>{suppliers.reduce((n,s)=>n+(s.items?.length||0),0)} artículos asociados</small></div><img className="dashboard-card-image" src={dashboardImages.suppliers} alt="Imagen de proveedores"/></div></section>
        <section className="panel stat-card"><div className="panel-title"><CircleAlert/><h2>Faltantes</h2><button onClick={()=>navigate(`/brand/${brandId}/missing`)}>Ver todos <ArrowRight size={13}/></button></div><div className="stat-card-body"><div><strong>{stats.missingUnits}</strong><span>Productos pendientes</span><small>{stats.missingCount} pedidos de faltantes</small><button className="button button-primary button-small" onClick={()=>navigate(`/brand/${brandId}/missing`)}>Ver detalles</button></div><img className="dashboard-card-image" src={dashboardImages.missing} alt="Imagen de faltantes"/></div></section>
      </div>
      <div className="dashboard-row bottom-row">
        <section className="panel route-panel"><div className="panel-heading"><div className="panel-title"><MapPin/><div><h2>Recorrido de compras</h2><p>Proveedores con artículos pendientes en Faltantes</p></div></div>{missingMapUrl&&<a className="button button-secondary button-small" href={missingMapUrl} target="_blank" rel="noreferrer"><Route size={14}/> Abrir mapa</a>}</div><div className="route-content missing-summary-route"><div className="route-map-visual" aria-label="Vista ilustrativa del recorrido de compras"><svg viewBox="0 0 520 210" preserveAspectRatio="none"><g className="map-roads"><path d="M-20 35 L540 175 M-10 165 L500 12 M80 -10 L210 220 M310 -10 L450 220 M-10 95 L530 95 M180 -10 L80 220" /><path d="M-20 35 L540 175 M-10 165 L500 12" /></g><polyline className="map-route-line" points="90,150 170,108 260,122 350,48 440,100"/>{routeStops.slice(0,5).map((stop,index)=><g key={stop.id} transform={`translate(${[90,170,260,350,440][index]},${[150,108,122,48,100][index]})`}><circle r="16" className="map-pin-halo"/><circle r="11" className="map-pin"/><text y="4" textAnchor="middle">{index+1}</text></g>)}</svg><span>RECORRIDO DE COMPRAS</span></div>{routeStops.length?<><div className="route-stops"><div className="route-route-summary"><strong>{routeStops.length} paradas</strong><span>{routeStops.reduce((n,stop)=>n+stop.lines.length,0)} artículos pendientes · Agrupados por proveedor</span></div>{routeStops.map((stop,index)=><div className="route-stop" key={stop.id}><span className="route-stop-number">{index+1}</span><div><strong>{stop.name}</strong><small>{stop.lines.reduce((n,line)=>n+Number(line.quantity||0),0)} unidades pendientes</small><p>{stop.location||"Ubicación sin cargar"}</p></div>{stop.location&&<a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.location)}`} target="_blank" rel="noreferrer" aria-label={`Ver ${stop.location} en Maps`}><MapPin size={16}/></a>}</div>)}</div></>:<div className="route-empty-state"><MapPin size={30}/><strong>No hay compras pendientes</strong><p>Cuando tengas faltantes con proveedores y ubicaciones cargadas, aparecerán acá las paradas para organizar tus compras.</p><button className="button button-secondary button-small" onClick={()=>navigate(`/brand/${brandId}/missing`)}>Ir a faltantes <ArrowRight size={13}/></button></div>}</div></section>
        <section className="panel actions-panel"><div className="panel-heading"><div className="panel-title"><Zap/><div><h2>Acciones rápidas</h2><p>Accedé directamente a tus módulos</p></div></div></div><div className="quick-grid">{quickActions.map(([label,Icon,path])=><button key={label} onClick={()=>navigate(`/brand/${brandId}${path}`)}><Icon size={23}/><span>{label}</span></button>)}</div><div className="dashboard-action-footer"><span><Boxes size={14}/> {stats.productCount} productos · {stats.orderCount} pedidos</span><button onClick={()=>navigate(`/brand/${brandId}/orders`)}>Gestionar pedidos <ArrowRight size={13}/></button></div></section>
      </div>
      <footer className="dashboard-footer">MULTI-STORE <span>·</span> PANEL DE ADMINISTRACIÓN <span>·</span> {brand.name.toUpperCase()}</footer>
    </main>
  </div>;
}
