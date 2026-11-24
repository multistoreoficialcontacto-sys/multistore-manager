import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronDown, Menu } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { brandRepository } from "../repositories/brandRepository";
import BrandSidebar from "../components/layout/BrandSidebar";
import ContentCalendar from "../components/calendar/ContentCalendar";
export default function ContentCalendarPage(){
 const {brandId}=useParams(),{user}=useAuth(),navigate=useNavigate();const [brand,setBrand]=useState(null),[loading,setLoading]=useState(true);
 useEffect(()=>{let alive=true;brandRepository.getById(brandId,user.uid).then(x=>{if(!alive)return;if(!x)navigate("/brands",{replace:true});else setBrand(x)}).catch(()=>navigate("/brands",{replace:true})).finally(()=>alive&&setLoading(false));return()=>{alive=false}},[brandId,user.uid,navigate]);
 if(loading||!brand)return <div className="app-loader"><span className="loader"/> Cargando calendario...</div>;
 return <div className="dashboard-shell"><BrandSidebar brand={brand} active="Calendario de Contenido"/><main className="dashboard-main"><header className="dashboard-topbar"><button className="mobile-menu" aria-label="Abrir menú" onClick={() => window.dispatchEvent(new Event("toggle-mobile-sidebar"))}><Menu size={20}/></button><div className="top-search"><span>⌕</span><input placeholder={`Buscar en ${brand.name}...`}/></div><div className="top-user"><div className="avatar">{(user.displayName||user.email||"A").slice(0,1).toUpperCase()}</div><div><strong>{user.displayName||user.email?.split("@")[0]}</strong><small>Administrador</small></div><ChevronDown size={15}/></div></header><ContentCalendar brandId={brandId}/><footer className="dashboard-footer">MULTI-STORE <span>·</span> CALENDARIO DE CONTENIDO <span>·</span> {brand.name.toUpperCase()}</footer></main></div>;
}
