import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowRight, ArrowUpRight, Bell, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Clock3, Crown, MapPin, Plus, Search, ShoppingCart, Sparkles, Store, Truck, Users, Wallet, Package, LogOut, Power } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useBrands } from "../hooks/useBrands";
import { brandRepository } from "../repositories/brandRepository";
import { imageRepository } from "../repositories/imageRepository";
import { authRepository } from "../repositories/authRepository";
import { contentRepository } from "../repositories/contentRepository";
import { financeRepository } from "../repositories/financeRepository";
import { productRepository } from "../repositories/productRepository";
import { orderRepository } from "../repositories/orderRepository";
import { missingRepository } from "../repositories/missingRepository";
import { supplierRepository } from "../repositories/supplierRepository";
import BrandForm from "../components/common/BrandForm";
import { ContentForm } from "../components/calendar/ContentCalendar";
import { CheckCircle2, Trash2 } from "lucide-react";

const dateOf = value => value?.toDate ? value.toDate() : value instanceof Date ? value : value?.seconds ? new Date(value.seconds * 1000) : value ? new Date(value) : null;
const dateKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const moneyByCurrency = (groups, limit=Infinity) => {
  const entries = Object.entries(groups || {}).filter(([,v]) => Number.isFinite(v) && v !== 0);
  if (!entries.length) return "$0";
  const fmt = (value,currency) => new Intl.NumberFormat("es-AR",{style:"currency",currency,maximumFractionDigits:0}).format(value);
  const shown = entries.slice(0,limit).map(([currency,value])=>fmt(value,currency));
  return shown.join(" · ") + (entries.length>limit ? " · varias monedas" : "");
};
const sumByCurrency = (brandsData, selector) => brandsData.reduce((acc,b)=>{const currency=b.brand.currency||"ARS";acc[currency]=(acc[currency]||0)+selector(b);return acc;},{});
const monday = d => {const n=new Date(d);n.setHours(0,0,0,0);n.setDate(n.getDate()-((n.getDay()+6)%7));return n;};
const shortDate = d => d ? d.toLocaleDateString("es-AR",{day:"2-digit",month:"2-digit"}) : "Sin fecha";

function BrandTile({brand,onClick,onToggleVisibility,toggling}) {
  const visible = brand.showInLanding !== false;
  return <div className="global-brand-tile" role="button" tabIndex={0} onClick={onClick} onKeyDown={(event)=>{if(event.target===event.currentTarget&&(event.key==="Enter"||event.key===" ")){event.preventDefault();onClick();}}}>
    <div className="global-brand-image" style={brand.bannerUrl?{backgroundImage:`linear-gradient(180deg,transparent 25%,rgba(8,6,16,.88)),url("${brand.bannerUrl}")`}:undefined}>
      {!brand.bannerUrl && (brand.logoUrl ? <img src={brand.logoUrl} alt=""/> : <Store size={38}/>) }
      {brand.logoUrl&&brand.bannerUrl&&<img className="global-brand-overlay-logo" src={brand.logoUrl} alt=""/>}
      <span className="global-brand-open"><ArrowUpRight size={15}/></span>
    </div>
    <div className="global-brand-info"><strong>{brand.name}</strong><small>{brand.category||"Marca"}</small><span className={visible?"is-published":"is-unpublished"}><i/> {visible?"Visible en landing":"Oculta en landing"}</span></div>
    <div className="global-brand-action">Ver detalles <ArrowRight size={13}/></div>
    <button className={`global-brand-visibility ${visible?"is-on":"is-off"}`} type="button" disabled={toggling} onClick={(event)=>{event.stopPropagation();onToggleVisibility(brand);}} title={visible?"Ocultar marca de la landing":"Mostrar marca en la landing"} aria-label={visible?`Ocultar ${brand.name} de la landing`:`Mostrar ${brand.name} en la landing`}>
      <Power size={13}/><span>{toggling?"Guardando...":visible?"En landing":"Oculta"}</span>
    </button>
  </div>;
}

function GlobalCalendar({items,brands,onAdd,onDelete}) {
  const [week,setWeek]=useState(()=>monday(new Date()));
  const days=Array.from({length:7},(_,i)=>{const d=new Date(week);d.setDate(d.getDate()+i);return d;});
  const today=dateKey(new Date());
  const monthLabel=week.toLocaleDateString("es-AR",{month:"long",year:"numeric"});
  return <section className="global-panel global-calendar">
    <div className="global-panel-head"><div className="global-panel-title"><CalendarDays/><div><h2>Calendario de Publicaciones</h2><p>Contenido programado de todas tus marcas</p></div></div><div className="global-calendar-head-actions"><button className="global-link" onClick={()=>setWeek(monday(new Date()))}>Hoy <ArrowRight size={13}/></button><button className="button button-primary button-small" onClick={()=>onAdd(today)}><Plus size={13}/> Agregar</button></div></div>
    <div className="global-calendar-controls"><div className="global-calendar-month"><button aria-label="Semana anterior" onClick={()=>setWeek(d=>{const n=new Date(d);n.setDate(n.getDate()-7);return n;})}><ChevronLeft size={16}/></button><button aria-label="Semana siguiente" onClick={()=>setWeek(d=>{const n=new Date(d);n.setDate(n.getDate()+7);return n;})}><ChevronRight size={16}/></button><strong>{monthLabel}</strong></div><span className="global-view-pill">Semana global</span></div>
    <div className="global-week-grid">{days.map((day,i)=>{const key=dateKey(day);const events=items.filter(x=>x.date===key).sort((a,b)=>(a.time||"").localeCompare(b.time||""));return <div className={`global-day ${key===today?"is-today":""}`} key={key}><div className="global-day-label"><span>{["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"][i]}</span><strong>{day.getDate()}</strong></div><div className="global-day-events">{events.map(event=><div className="global-event" key={`${event.brandId}-${event.id}`} title={`${event.brandName}: ${event.title}`}><div className="global-event-image">{event.images?.[0]?.url?<img src={event.images[0].url} alt=""/>:event.brandLogo?<img src={event.brandLogo} alt=""/>:<CalendarDays size={18}/>}</div><b style={{background:event.brandColor||"#7026d9"}}>{event.brandName}</b><small>{event.format||"Post"} · {event.time||"Sin hora"}</small><button className="global-event-delete" onClick={()=>onDelete(event)} title="Eliminar publicación" aria-label={`Eliminar ${event.title}`}><Trash2 size={11}/></button></div>)}<button className="global-day-add" onClick={()=>onAdd(key)}><Plus size={15}/><small>{events.length?"Agregar":"Agregar contenido"}</small></button></div></div>;})}</div>
    <div className="global-calendar-legend">{brands.slice(0,6).map(b=><span key={b.id}><i style={{background:b.colors?.[0]||"#8b24f5"}}/>{b.name}</span>)}</div>
  </section>;
}

function GlobalRoute({stops,onComplete,completingId}) {
  const locations=stops.map(s=>s.location).filter(Boolean).slice(0,10);
  const mapsUrl=locations.length?`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(locations[locations.length-1])}${locations.length>1?`&waypoints=${encodeURIComponent(locations.slice(0,-1).join("|"))}`:""}&travelmode=driving`:"";
  return <section className="global-panel global-route"><div className="global-panel-head"><div className="global-panel-title"><MapPin/><div><h2>Ruta de Compras</h2><p>Una superruta con proveedores de todas tus marcas</p></div></div>{mapsUrl&&<a className="global-link" href={mapsUrl} target="_blank" rel="noreferrer">Ver detalles <ArrowRight size={13}/></a>}</div>
    <div className="global-route-body"><div className="global-route-stops">{stops.length?stops.slice(0,8).map((stop,i)=><div className="global-route-stop" key={stop.id}><span>{i+1}</span><div><strong>{stop.name}</strong><small>{stop.brandName} · {stop.location||"Ubicación sin cargar"}</small><em>{stop.lines.reduce((n,l)=>n+l.quantity,0)} unidades pendientes</em><button className="global-route-complete" disabled={completingId===stop.id} onClick={()=>onComplete(stop)}><CheckCircle2 size={13}/>{completingId===stop.id?"Actualizando...":"Marcar compra completa"}</button></div></div>):<div className="global-empty-inline"><Truck size={24}/><strong>No hay compras pendientes</strong><small>Los proveedores aparecerán cuando haya faltantes en alguna marca.</small></div>}</div>
      <div className="global-route-map"><div className="global-map-grid"/><svg viewBox="0 0 420 250" preserveAspectRatio="none" aria-hidden="true"><path d="M15 195 L95 130 L165 155 L240 65 L315 100 L400 28"/><path d="M15 195 L165 155 L240 65 L315 100"/></svg>{stops.slice(0,4).map((s,i)=><span className={`global-map-pin pin-${i}`} key={s.id}><i>{i+1}</i></span>)}<div className="global-map-caption"><MapPin size={14}/>{stops.length} paradas · {new Set(stops.map(s=>s.brandId)).size} marcas · vista esquemática</div></div>
    </div>
  </section>;
}

export default function BrandsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { brands, loading, error, refresh } = useBrands(user.uid);
  useEffect(() => { brandRepository.syncPublicCatalog(user.uid).catch((err) => console.error("No se pudo sincronizar el catálogo público:", err)); }, [user.uid]);
  const [showForm,setShowForm]=useState(false),[showAllBrands,setShowAllBrands]=useState(false),[saving,setSaving]=useState(false),[search,setSearch]=useState(""),[formError,setFormError]=useState(""),[globalData,setGlobalData]=useState([]),[globalLoading,setGlobalLoading]=useState(true),[globalError,setGlobalError]=useState(""),[period,setPeriod]=useState("30d"),[contentDraft,setContentDraft]=useState(null),[contentSaving,setContentSaving]=useState(false),[completingId,setCompletingId]=useState(""),[togglingBrandId,setTogglingBrandId]=useState("");

  useEffect(()=>{let live=true;setGlobalLoading(true);setGlobalError("");Promise.all(brands.map(async brand=>{
    const [content,finance,products,orders,missing,suppliers]=await Promise.all([
      contentRepository.getAll(brand.id),financeRepository.getAll(brand.id),productRepository.getAll(brand.id),orderRepository.getAll(brand.id),missingRepository.getAll(brand.id),supplierRepository.getAll(brand.id)
    ]);
    return {brand,content,finance,products,orders,missing,suppliers};
  })).then(data=>{if(live)setGlobalData(data);}).catch(e=>{if(live)setGlobalError(e.message||"No se pudieron cargar las estadísticas globales.");}).finally(()=>live&&setGlobalLoading(false));return()=>{live=false};},[brands]);

  const toggleLandingVisibility = async (brand) => {
    const nextValue = brand.showInLanding === false;
    setTogglingBrandId(brand.id);
    setGlobalError("");
    try {
      await brandRepository.update(brand.id, { showInLanding: nextValue }, user.uid);
      await refresh();
    } catch (err) {
      setGlobalError(err.message || "No se pudo actualizar la visibilidad de la marca.");
    } finally {
      setTogglingBrandId("");
    }
  };

  const allContent=useMemo(()=>globalData.flatMap(({brand,content})=>content.map(item=>({...item,brandId:brand.id,brandName:brand.name,brandLogo:brand.logoUrl,brandColor:brand.colors?.[0]})).filter(item=>item.date)),[globalData]);
  const totals=useMemo(()=>{
    const currencyGroups={};let salesCount=0,productCount=0,orderCount=0;const customers=new Set();let pendingOrders=[];
    const now=new Date();const periodStart=new Date(now);if(period==="today")periodStart.setHours(0,0,0,0);else{periodStart.setDate(periodStart.getDate()-(period==="7d"?6:29));periodStart.setHours(0,0,0,0);}
    globalData.forEach(({brand,finance,products,orders})=>{
      const currency=brand.currency||"ARS";if(!currencyGroups[currency])currencyGroups[currency]={sales:0,income:0,expenses:0};
      finance.forEach(e=>{const created=dateOf(e.createdAt);if(!created||created<periodStart)return;const amount=Number(e.amount||0);if(e.type==="expense")currencyGroups[currency].expenses+=amount;else currencyGroups[currency].income+=amount;if(e.type==="sale"){currencyGroups[currency].sales+=amount;salesCount++;}});
      productCount+=products.length;
      orders.forEach(order=>{const created=dateOf(order.createdAt);if(created&&created>=periodStart)orderCount++;const names=order.type==="group"?(order.lines||[]).map(l=>l.customerName).filter(Boolean):[order.customerName].filter(Boolean);names.forEach(name=>customers.add(`${brand.id}:${name.trim().toLowerCase()}`));const pending=(order.lines||[]).filter(l=>!l.paid||!l.inStock||!l.stamped);if(pending.length&&!order.dismissedFromGlobalTasks)pendingOrders.push({id:order.id,brandId:brand.id,brandName:brand.name,title:order.title||order.customerName||"Pedido",pending:pending.length,quantity:pending.reduce((n,l)=>n+Number(l.quantity||0),0),purchased:(order.lines||[]).length>0&&(order.lines||[]).every(l=>!!l.inStock),createdAt:created});});
    });
    const sales=Object.fromEntries(Object.entries(currencyGroups).map(([c,v])=>[c,v.sales]));
    const profits=Object.fromEntries(Object.entries(currencyGroups).map(([c,v])=>[c,v.income-v.expenses]));
    return {sales,profits,productCount,orderCount,customerCount:customers.size,salesCount,pendingOrders:pendingOrders.sort((a,b)=>(b.createdAt?.getTime()||0)-(a.createdAt?.getTime()||0))};
  },[globalData,period]);
  const routeStops=useMemo(()=>globalData.flatMap(({brand,missing,suppliers})=>{
    const grouped=new Map();missing.forEach(order=>(order.lines||[]).forEach(line=>{const quantity=Math.max(0,Number(line.quantity||0)-Number(line.received||0));if(!quantity)return;const supplier=suppliers.find(s=>s.id===line.supplierId);const id=`${brand.id}:${line.supplierId||line.supplierName||"unknown"}`;if(!grouped.has(id))grouped.set(id,{id,brandId:brand.id,brandName:brand.name,name:line.supplierName||supplier?.name||"Proveedor",location:supplier?.location||"",lines:[],sourceOrders:[]});const stop=grouped.get(id);if(!stop.sourceOrders.includes(order.id))stop.sourceOrders.push(order.id);const existing=stop.lines.find(x=>x.itemId===line.itemId&&x.size===line.size&&x.color===line.color);if(existing)existing.quantity+=quantity;else stop.lines.push({...line,quantity});}));return [...grouped.values()];}).sort((a,b)=>a.name.localeCompare(b.name,"es")),[globalData]);
  const filtered=brands.filter(brand=>`${brand.name} ${brand.category}`.toLowerCase().includes(search.toLowerCase()));

  const createBrand=async data=>{setSaving(true);setFormError("");let uploadedLogo=null,uploadedBanner=null;try{if(data.logo)uploadedLogo=await imageRepository.upload(data.logo,"/multi-store/logos");if(data.banner)uploadedBanner=await imageRepository.upload(data.banner,"/multi-store/banners");await brandRepository.create({name:data.name.trim(),category:data.category.trim(),description:data.description.trim(),colors:data.colors,logoUrl:uploadedLogo?.url||"",logoFileId:uploadedLogo?.fileId||"",bannerUrl:uploadedBanner?.url||"",bannerFileId:uploadedBanner?.fileId||""},user.uid);setShowForm(false);await refresh();}catch(err){setFormError(err.message||"No se pudo crear la marca.");if(uploadedLogo?.fileId)await imageRepository.remove(uploadedLogo.fileId).catch(()=>{});if(uploadedBanner?.fileId)await imageRepository.remove(uploadedBanner.fileId).catch(()=>{});}finally{setSaving(false);}};

  const pending=totals.pendingOrders.slice(0,3);
  return <main className="brands-screen global-dashboard-screen">
    <header className="brands-topbar global-topbar"><div className="global-search"><Search size={20}/><input placeholder="Buscar en el panel..." value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="global-user"><button className="global-notification" aria-label="Ver encargos pendientes" onClick={()=>document.querySelector(".global-orders-panel")?.scrollIntoView({behavior:"smooth",block:"center"})}><Bell size={21}/>{totals.pendingOrders.length>0&&<i>{Math.min(totals.pendingOrders.length,9)}</i>}</button><div className="global-avatar">{(user.displayName||user.email||"A").slice(0,2).toUpperCase()}</div><div><strong>{user.displayName||user.email?.split("@")[0]}</strong><small>Administrador</small></div><button className="global-user-menu" onClick={()=>authRepository.signOut()} title="Cerrar sesión"><ChevronDown size={16}/></button></div></header>
    <section className="global-welcome"><div><span className="global-wave">👋</span><div><h1>¡Bienvenido, <b>{(user.displayName||user.email?.split("@")[0]||"Administrador").split(" ")[0]}!</b></h1><p>Acá tenés un resumen general de tus marcas y actividades.</p></div></div><label className="global-period"><CalendarDays size={16}/><select aria-label="Período de estadísticas" value={period} onChange={e=>setPeriod(e.target.value)}><option value="today">Hoy</option><option value="7d">Últimos 7 días</option><option value="30d">Últimos 30 días</option></select><ChevronDown size={14}/></label><Crown className="global-crown-watermark"/></section>
    {(error||globalError)&&<div className="form-error global-error">{error||globalError}</div>}
    <section className="global-kpis">
      <article><span className="kpi-icon violet"><Wallet/></span><div><small>Ventas Totales</small><strong>{moneyByCurrency(totals.sales)}</strong><em>↑ {totals.salesCount} ventas registradas</em></div><i className="kpi-sparkline"/></article>
      <article><span className="kpi-icon violet"><Activity/></span><div><small>Ganancias</small><strong>{moneyByCurrency(totals.profits)}</strong><em>Ingresos − gastos</em></div><i className="kpi-sparkline"/></article>
      <article><span className="kpi-icon blue"><Package/></span><div><small>Productos Activos</small><strong>{totals.productCount.toLocaleString("es-AR")}</strong><em>En todas las marcas</em></div><i className="kpi-sparkline"/></article>
      <article><span className="kpi-icon violet"><ShoppingCart/></span><div><small>Pedidos</small><strong>{totals.orderCount.toLocaleString("es-AR")}</strong><em>{pending.length} con tareas pendientes</em></div><i className="kpi-sparkline"/></article>
      <article><span className="kpi-icon violet"><Users/></span><div><small>Clientes</small><strong>{totals.customerCount.toLocaleString("es-AR")}</strong><em>Clientes registrados</em></div><i className="kpi-sparkline"/></article>
    </section>
    <section className="global-middle-grid">
      <section className="global-panel global-brands-panel"><div className="global-panel-head"><div className="global-panel-title"><Sparkles/><div><h2>Tus Marcas</h2><p>{brands.length} marcas en tu espacio de trabajo</p></div></div><div className="global-brand-actions">{brands.length>5&&<button className="global-link" onClick={()=>setShowAllBrands(v=>!v)}>{showAllBrands?"Ver menos":"Ver todas"} <ArrowRight size={13}/></button>}<button className="global-link" onClick={()=>setShowForm(true)}>Crear marca <Plus size={14}/></button></div></div>
        {loading?<div className="global-loading">Cargando marcas...</div>:filtered.length?<div className="global-brand-grid">{filtered.slice(0,showAllBrands?filtered.length:5).map(brand=><BrandTile key={brand.id} brand={brand} onClick={()=>navigate(`/brand/${brand.id}`)} onToggleVisibility={toggleLandingVisibility} toggling={togglingBrandId===brand.id}/>)}</div>:<div className="global-empty-inline"><Store size={25}/><strong>{search?"No encontramos marcas":"Todavía no tenés marcas"}</strong><button className="button button-primary button-small" onClick={()=>setShowForm(true)}><Plus size={14}/> Crear marca</button></div>}
      </section>
      <GlobalCalendar items={allContent} brands={brands} onAdd={date=>setContentDraft({date})} onDelete={async event=>{if(!confirm(`¿Eliminar \"${event.title}\" de ${event.brandName}?`))return;try{await contentRepository.remove(event.brandId,event.id);setGlobalData(data=>data.map(entry=>entry.brand.id===event.brandId?{...entry,content:entry.content.filter(item=>item.id!==event.id)}:entry));}catch(error){setGlobalError(error.message||"No se pudo eliminar la publicación.");}}}/>
    </section>
    <section className="global-bottom-grid">
      <section className="global-panel global-orders-panel"><div className="global-panel-head"><div className="global-panel-title"><ClipboardList/><div><h2>Lista de Encargos</h2><p>Pedidos que requieren atención en cualquier marca</p></div></div><span className="global-count-pill">{totals.pendingOrders.length} pendientes</span></div>
        <div className="global-task-tabs"><span className="active">Pendientes ({totals.pendingOrders.length})</span><span>En todas las marcas</span></div>
        <div className="global-task-list">{globalLoading?<div className="global-loading">Calculando encargos...</div>:pending.length?pending.map(task=><div className="global-task" key={`${task.brandName}-${task.id}`}><span className={`global-task-check ${task.purchased?"is-complete":""}`}>{task.purchased?<CheckCircle2 size={15}/>:null}</span><div><strong>{task.title}</strong><small>{task.brandName} · {task.pending} tarea(s) · {task.quantity} unidades</small><em className={`global-task-purchase-status ${task.purchased?"is-complete":""}`}>{task.purchased?"Compra realizada":"Compra pendiente"}</em></div><span className="global-task-date">{shortDate(task.createdAt)}</span>{task.purchased&&<button className="global-task-dismiss" title="Quitar encargo de la lista" aria-label={`Quitar ${task.title} de la lista`} onClick={async()=>{if(!confirm(`¿Quitar el encargo "${task.title}" de la Lista de Encargos? El pedido y su historial se conservarán.`))return;try{await orderRepository.update(task.brandId,task.id,{dismissedFromGlobalTasks:true});setGlobalData(data=>data.map(entry=>entry.brand.id===task.brandId?{...entry,orders:entry.orders.map(order=>order.id===task.id?{...order,dismissedFromGlobalTasks:true}:order)}:entry));}catch(error){setGlobalError(error.message||"No se pudo quitar el encargo de la lista.");}}}><Trash2 size={14}/></button>}</div>):<div className="global-empty-inline"><ClipboardList size={22}/><strong>No hay encargos pendientes</strong></div>}</div>
        <button className="global-add-task" onClick={()=>navigate("/brands")}>Ver todas las marcas <ArrowRight size={14}/></button>
      </section>
      <GlobalRoute stops={routeStops} completingId={completingId} onComplete={async stop=>{
        if(!confirm(`¿Marcar como compradas y recibidas todas las compras pendientes de ${stop.name} para ${stop.brandName}?`))return;
        setCompletingId(stop.id);
        try{
          const brandData=globalData.find(x=>x.brand.id===stop.brandId);
          if(!brandData)throw new Error("No se encontró la información de la marca.");
          const updatedMissing=(brandData.missing||[]).map(order=>{
            if(!stop.sourceOrders.includes(order.id))return order;
            let sourceOrderId=order.sourceOrderId||"";
            let sourceOrder=null;
            // Compatibilidad con faltantes generados antes de guardar la relación explícita:
            // se vinculan solo si el nombre del pedido identifica una única orden y el detalle coincide.
            if(!sourceOrderId){
              const candidates=(brandData.orders||[]).filter(candidate=>`Pedido: ${candidate.title||candidate.customerName||"Cliente"}`===order.productName);
              if(candidates.length===1){sourceOrder=candidates[0];sourceOrderId=sourceOrder.id;}
            }else sourceOrder=(brandData.orders||[]).find(candidate=>candidate.id===sourceOrderId);
            const lines=(order.lines||[]).map(line=>{
              let sourceOrderLineIndex=line.sourceOrderLineIndex;
              if(sourceOrder&&sourceOrderLineIndex===undefined){
                const detailMatches=(sourceOrder.lines||[]).map((sourceLine,index)=>({sourceLine,index})).filter(({sourceLine})=>line.detail===`Para ${sourceLine.customerName||sourceOrder.customerName||sourceOrder.title||"pedido"} · ${sourceLine.productName}`);
                if(detailMatches.length===1)sourceOrderLineIndex=detailMatches[0].index;
              }
              const matches=stop.lines.some(item=>item.itemId===line.itemId&&item.size===line.size&&item.color===line.color&&item.supplierId===line.supplierId);
              return {...line,...(sourceOrderId?{sourceOrderId}:{}),...(sourceOrderLineIndex!==undefined?{sourceOrderLineIndex}:{}),...(matches?{received:Number(line.quantity||0)}:{})};
            });
            return {...order,...(sourceOrderId?{sourceOrderId}:{}),lines};
          });
          const changedMissing=updatedMissing.filter(order=>stop.sourceOrders.includes(order.id));
          for(const order of changedMissing)await missingRepository.update(stop.brandId,order.id,{...(order.sourceOrderId?{sourceOrderId:order.sourceOrderId}:{}),lines:order.lines});

          // Vinculación explícita: los faltantes creados desde Pedidos guardan
          // el ID del pedido y el índice de la línea que originó cada componente.
          const linkedOrderIds=[...new Set(changedMissing.map(order=>order.sourceOrderId).filter(Boolean))];
          const updatedOrders=new Map();
          for(const orderId of linkedOrderIds){
            const sourceOrder=(brandData.orders||[]).find(order=>order.id===orderId);
            if(!sourceOrder)continue;
            const nextLines=(sourceOrder.lines||[]).map((line,lineIndex)=>{
              const linkedComponents=updatedMissing.flatMap(missingOrder=>(missingOrder.lines||[]).filter(missingLine=>missingLine.sourceOrderId===orderId&&Number(missingLine.sourceOrderLineIndex)===lineIndex));
              const allPurchased=linkedComponents.length>0&&linkedComponents.every(component=>Number(component.received||0)>=Number(component.quantity||0));
              return allPurchased?{...line,inStock:true}:line;
            });
            if(nextLines.some((line,index)=>!!line.inStock!==!!sourceOrder.lines?.[index]?.inStock)){
              await orderRepository.update(stop.brandId,orderId,{lines:nextLines});
              updatedOrders.set(orderId,{...sourceOrder,lines:nextLines});
            }
          }
          setGlobalData(data=>data.map(entry=>entry.brand.id===stop.brandId?{...entry,missing:updatedMissing,orders:entry.orders.map(order=>updatedOrders.get(order.id)||order)}:entry));
        }catch(error){setGlobalError(error.message||"No se pudo completar la compra y sincronizar los encargos.");}
        finally{setCompletingId("");}
      }}/>
    </section>
    <footer className="brands-footer">MULTI-STORE <span>·</span> GESTIÓN GLOBAL DE MARCAS</footer>
    {showForm&&<BrandForm onClose={()=>setShowForm(false)} onSubmit={createBrand} saving={saving}/>}
    {contentDraft&&<ContentForm initial={{title:"",date:contentDraft.date,time:"18:00",format:"Feed",status:"Pendiente",social:["Instagram"],description:"",images:[],notes:""}} brands={brands} onClose={()=>setContentDraft(null)} saving={contentSaving} onSave={async data=>{setContentSaving(true);try{const target=data.brandId;const {brandId:ignored,...contentData}=data;await contentRepository.create(target,contentData);const brand=brands.find(b=>b.id===target);const refreshed=await contentRepository.getAll(target);setGlobalData(prev=>{const exists=prev.some(x=>x.brand.id===target);return exists?prev.map(x=>x.brand.id===target?{...x,content:refreshed}:x):[...prev,{brand,content:refreshed,finance:[],products:[],orders:[],missing:[],suppliers:[]}];});setContentDraft(null);}finally{setContentSaving(false);}}}/> }
  </main>;
}
