import { collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../services/firebase";
const ref = (brandId) => collection(db, "brands", brandId, "content");
export const contentRepository = {
  async getAll(brandId) { const snap = await getDocs(query(ref(brandId), orderBy("date", "asc"))); return snap.docs.map(x => ({ id:x.id, ...x.data() })); },
  async create(brandId, data) { const result = doc(ref(brandId)); await setDoc(result, { ...data, id:result.id, brandId, DeQueMarcaEs:brandId, createdAt:serverTimestamp(), updatedAt:serverTimestamp() }); return result.id; },
  async update(brandId, id, data) { await updateDoc(doc(db,"brands",brandId,"content",id), { ...data, updatedAt:serverTimestamp() }); },
  async remove(brandId, id) { await deleteDoc(doc(db,"brands",brandId,"content",id)); }
};
