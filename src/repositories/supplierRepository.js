import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../services/firebase";
const suppliers = (brandId) => collection(db, "brands", brandId, "suppliers");
const items = (brandId, supplierId) => collection(db, "brands", brandId, "suppliers", supplierId, "items");
export const supplierRepository = {
 async getAll(brandId) { const snap=await getDocs(query(suppliers(brandId),orderBy("name","asc"))); return Promise.all(snap.docs.map(async s=>{const list=await getDocs(query(items(brandId,s.id),orderBy("name","asc")));return {id:s.id,...s.data(),items:list.docs.map(i=>({id:i.id,...i.data()}))}})); },
 async create(brandId,data){const r=await addDoc(suppliers(brandId),{...data,brandId,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});return r.id;},
 async update(brandId,id,data){return updateDoc(doc(db,"brands",brandId,"suppliers",id),{...data,updatedAt:serverTimestamp()});},
 async remove(brandId,id){const snap=await getDocs(items(brandId,id));await Promise.all(snap.docs.map(i=>deleteDoc(i.ref)));await deleteDoc(doc(db,"brands",brandId,"suppliers",id));},
 async createItem(brandId,supplierId,data){const r=await addDoc(items(brandId,supplierId),{...data,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});return r.id;},
 async updateItem(brandId,supplierId,id,data){return updateDoc(doc(db,"brands",brandId,"suppliers",supplierId,"items",id),{...data,updatedAt:serverTimestamp()});},
 async removeItem(brandId,supplierId,id){return deleteDoc(doc(db,"brands",brandId,"suppliers",supplierId,"items",id));}
};
