import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../services/firebase";
const productsRef = (brandId) => collection(db, "brands", brandId, "products");
export const productRepository = {
  async getAll(brandId) {
    const snap = await getDocs(query(productsRef(brandId), orderBy("name", "asc")));
    return snap.docs.map((item) => ({ id: item.id, ...item.data() }));
  },
  async create(brandId, data) {
    const ref = await addDoc(productsRef(brandId), { ...data, brandId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    return ref.id;
  },
  async update(brandId, productId, data) {
    await updateDoc(doc(db, "brands", brandId, "products", productId), { ...data, updatedAt: serverTimestamp() });
  },
  async remove(brandId, productId) {
    await deleteDoc(doc(db, "brands", brandId, "products", productId));
  }
};
