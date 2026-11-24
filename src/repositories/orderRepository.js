import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../services/firebase";
const ordersRef = (brandId) => collection(db, "brands", brandId, "orders");
export const orderRepository = {
  async getAll(brandId) {
    const snap = await getDocs(query(ordersRef(brandId), orderBy("createdAt", "desc")));
    return snap.docs.map((item) => ({ id: item.id, ...item.data() }));
  },
  async create(brandId, data) {
    const ref = await addDoc(ordersRef(brandId), { ...data, brandId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    return ref.id;
  },
  async update(brandId, id, data) {
    await updateDoc(doc(db, "brands", brandId, "orders", id), { ...data, updatedAt: serverTimestamp() });
  },
  async remove(brandId, id) { await deleteDoc(doc(db, "brands", brandId, "orders", id)); }
};
