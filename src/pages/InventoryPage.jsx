import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronDown, Menu, Search, Package, Boxes, Truck, Plus, Minus, SlidersHorizontal, AlertTriangle, CheckCircle2, X, Image as ImageIcon, RotateCcw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { brandRepository } from "../repositories/brandRepository";
import { inventoryRepository } from "../repositories/inventoryRepository";
import BrandSidebar from "../components/layout/BrandSidebar";

const money = v => Number(v || 0).toLocaleString("es-AR", { style:"currency", currency:"ARS", maximumFractionDigits:2 });
const stockState = n => n <= 0 ? "out" : n <= 5 ? "low" : "good";
const stateLabel = s => s === "out" ? "Sin stock" : s === "low" ? "Stock bajo" : "Stock saludable";

function AdjustmentModal({ item, onClose, onSave, saving }) {
  const [operation,setOperation] = useState("add");
  const [amount,setAmount] = useState("1");
  const [error,setError] = useState("");
  const submit = async e => {
    e.preventDefault(); setError("");
    try { await onSave(operation, Number(amount)); }
    catch(err) { setError(err.message || "No se pudo actualizar el inventario."); }
  };
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><form className="modal-panel inventory-adjust-modal" onSubmit={submit}>
    <div className="modal-heading"><div><span className="eyebrow">CONTROL DE EXISTENCIAS</span><h2>Ajustar inventario</h2><p>{item.name}</p></div><button type="button" className="icon-button" onClick={onClose}><X size={19}/></button></div>
    <div className="inventory-current-stock"><span>Stock actual</span><strong>{item.stock} <small>unidades</small></strong></div>
    <div className="inventory-operation-tabs"><button type="button" className={operation==="add"?"active":""} onClick={()=>setOperation("add")}><Plus size={15}/> Sumar</button><button type="button" className={operation==="subtract"?"active":""} onClick={()=>setOperation("subtract")}><Minus size={15}/> Descontar</button><button type="button" className={operation==="set"?"active":""} onClick={()=>setOperation("set")}><SlidersHorizontal size={15}/> Establecer</button></div>
    <label className="field"><span>{operation==="set"?"Nuevo stock":"Cantidad de unidades"}</span><input required type="number" min={operation==="set"?"0":"1"} step="1" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    <div className="inventory-adjust-preview"><span>Stock resultante</span><strong>{operation==="set"?Number(amount||0):operation==="add"?item.stock+Number(amount||0):item.stock-Number(amount||0)} unidades</strong></div>
    {error&&<div className="form-error">{error}</div>}
    <div className="modal-actions"><button type="button" className="button button-ghost" onClick={onClose}>Cancelar</button><button className="button button-primary" disabled={saving}>{saving?"Guardando...":"Confirmar ajuste"}</button></div>
  </form></div>;
}

function InventoryCard({ item, onAdjust }) {
  const state=stockState(item.stock);
  return <article className={`inventory-card stock-${state}`}>
    <div className="inventory-card-image">{item.image?<img src={item.image} alt={item.name} onError={e=>{e.currentTarget.style.display="none"}}/>:<ImageIcon size={28}/>}</div>
    <div className="inventory-card-body"><div className="inventory-card-tags"><span className={`stock-indicator ${state}`}><i/>{stateLabel(state)}</span><span className="inventory-type-tag">{item.sourceLabel}</span></div><h3>{item.name}</h3><p>{item.description || "Sin descripción"}</p>{item.type==="supply"&&<small className="inventory-source-price">Compra: {money(item.purchasePrice)}</small>}
      <div className="inventory-stock-row"><div><span>Existencias</span><strong>{item.stock} <small>unidades</small></strong></div><div className={`stock-bar ${state}`}><i style={{width:`${Math.min(100,item.stock/Math.max(10,item.stock)*100)}%`}}/></div></div>
      <button className="button button-secondary inventory-adjust-button" onClick={()=>onAdjust(item)}><SlidersHorizontal size={14}/> Ajustar cantidad</button>
    </div>
  </article>;
}

export default function InventoryPage() {
  const {brandId}=useParams(),{user}=useAuth(),navigate=useNavigate();
  const [brand,setBrand]=useState(null),[items,setItems]=useState([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[search,setSearch]=useState(""),[filter,setFilter]=useState("all"),[stockFilter,setStockFilter]=useState("all"),[adjusting,setAdjusting]=useState(null);
  const refresh=useCallback(async()=>setItems(await inventoryRepository.getAll(brandId)),[brandId]);
  useEffect(()=>{let alive=true;Promise.all([brandRepository.getById(brandId,user.uid),inventoryRepository.getAll(brandId)]).then(([b,list])=>{if(!alive)return;if(!b){navigate("/brands",{replace:true});return}setBrand(b);setItems(list)}).catch(e=>setError(e.message)).finally(()=>alive&&setLoading(false));return()=>{alive=false}},[brandId,user.uid,navigate]);
  const shown=useMemo(()=>items.filter(item=>{
    const matchesType=filter==="all"||item.type===filter;
    const matchesStock=stockFilter==="all"||stockState(item.stock)===stockFilter;
    const matchesSearch=`${item.name} ${item.description} ${item.supplier?.name||""}`.toLowerCase().includes(search.toLowerCase());
    return matchesType&&matchesStock&&matchesSearch;
  }),[items,filter,stockFilter,search]);
  const totals=useMemo(()=>({products:items.filter(x=>x.type==="product").length,supplies:items.filter(x=>x.type==="supply").length,units:items.reduce((n,x)=>n+x.stock,0),low:items.filter(x=>stockState(x.stock)==="low").length,out:items.filter(x=>stockState(x.stock)==="out").length}),[items]);
  const saveAdjustment=async(operation,amount)=>{setSaving(true);setError("");try{await inventoryRepository.adjust(brandId,adjusting,operation,amount);setAdjusting(null);await refresh()}catch(e){setError(e.message);throw e}finally{setSaving(false)}};
  if(loading||!brand)return <div className="app-loader"><span className="loader"/> Cargando inventario...</div>;
  return <div className="dashboard-shell"><BrandSidebar brand={brand} active="Inventario"/><main className="dashboard-main"><header className="dashboard-topbar"><button className="mobile-menu" aria-label="Abrir menú" onClick={() => window.dispatchEvent(new Event("toggle-mobile-sidebar"))}><Menu size={20}/></button><div className="top-search"><span>⌕</span><input placeholder={`Buscar en ${brand.name}...`}/></div><div className="top-user"><div className="avatar">{(user.displayName||user.email||"A").slice(0,1).toUpperCase()}</div><div><strong>{user.displayName||user.email?.split("@")[0]}</strong><small>Administrador</small></div><ChevronDown size={15}/></div></header>
    <div className="inventory-page"><div className="inventory-heading"><div><span className="eyebrow">GESTIÓN DE MARCA / EXISTENCIAS</span><h1>Inventario</h1><p>Controlá los productos que vendés y los artículos que utilizás para fabricarlos.</p></div><button className="button button-secondary" onClick={()=>refresh().catch(e=>setError(e.message))}><RotateCcw size={15}/> Actualizar</button></div>
      <div className="inventory-summary"><div><span className="summary-icon purple"><Package/></span><div><small>Productos de catálogo</small><strong>{totals.products}</strong></div></div><div><span className="summary-icon blue"><Truck/></span><div><small>Artículos de proveedores</small><strong>{totals.supplies}</strong></div></div><div><span className="summary-icon green"><Boxes/></span><div><small>Unidades totales</small><strong>{totals.units}</strong></div></div><div><span className="summary-icon yellow"><AlertTriangle/></span><div><small>Stock bajo</small><strong>{totals.low}</strong></div></div><div><span className="summary-icon red"><AlertTriangle/></span><div><small>Sin stock</small><strong>{totals.out}</strong></div></div></div>
      <div className="inventory-toolbar"><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar producto, insumo o proveedor..."/></div><div className="inventory-filters"><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todos los artículos</option><option value="product">Productos de catálogo</option><option value="supply">Artículos de proveedores</option></select><select value={stockFilter} onChange={e=>setStockFilter(e.target.value)}><option value="all">Todos los estados</option><option value="good">Stock saludable</option><option value="low">Stock bajo</option><option value="out">Sin stock</option></select></div></div>
      {error&&<div className="form-error global-error">{error}</div>}
      {shown.length===0?<div className="supplier-empty"><Package size={36}/><strong>{items.length===0?"Todavía no hay artículos para inventariar":"No encontramos resultados"}</strong><p>{items.length===0?"Cuando cargues productos o artículos en tus proveedores, aparecerán automáticamente acá.":"Probá cambiar los filtros o la búsqueda."}</p>{items.length===0&&<button className="button button-primary" onClick={()=>navigate(`/brand/${brandId}/products`)}>Ir a productos</button>}</div>:<div className="inventory-grid">{shown.map(item=><InventoryCard key={item.id} item={item} onAdjust={setAdjusting}/>)}</div>}
      <div className="inventory-legend"><span><i className="good"/> Más de 5 unidades · Saludable</span><span><i className="low"/> De 1 a 5 unidades · Stock bajo</span><span><i className="out"/> 0 unidades · Sin stock</span></div>
    </div><footer className="dashboard-footer">MULTI-STORE <span>·</span> INVENTARIO <span>·</span> {brand.name.toUpperCase()}</footer></main>{adjusting&&<AdjustmentModal item={adjusting} onClose={()=>setAdjusting(null)} onSave={saveAdjustment} saving={saving}/>}</div>;
}
