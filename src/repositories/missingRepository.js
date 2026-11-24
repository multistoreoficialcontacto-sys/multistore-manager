import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../services/firebase";
const ref = (brandId) => collection(db, "brands", brandId, "missingOrders");
export const missingRepository = {
 async getAll(brandId){const snap=await getDocs(query(ref(brandId),orderBy("createdAt","desc")));return snap.docs.map(d=>({id:d.id,...d.data()}));},
 async create(brandId,data){const r=await addDoc(ref(brandId),{...data,brandId,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});return r.id;},
 async update(brandId,id,data){await updateDoc(doc(db,"brands",brandId,"missingOrders",id),{...data,updatedAt:serverTimestamp()});},
 async remove(brandId,id){await deleteDoc(doc(db,"brands",brandId,"missingOrders",id));}
};
