import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "../services/firebase";
const entriesRef = brandId => collection(db, "brands", brandId, "finance");
export const financeRepository = {
  async getAll(brandId) {
    const snap = await getDocs(query(entriesRef(brandId), orderBy("createdAt", "desc")));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },
  async createMovement(brandId, data) {
    const ref = doc(entriesRef(brandId));
    await runTransaction(db, async tx => {
      let productRef = null;
      let productSnap = null;
      if (data.type === "sale") {
        productRef = doc(db, "brands", brandId, "products", data.productId);
        productSnap = await tx.get(productRef);
        if (!productSnap.exists()) throw new Error("El producto ya no existe en el catálogo.");
        const stock = Number(productSnap.data().stock || 0);
        if (stock < Number(data.quantity)) throw new Error(`Stock insuficiente. Disponibles: ${stock}.`);
      }
      tx.set(ref, { ...data, brandId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      if (productRef && productSnap) tx.update(productRef, { stock: Number(productSnap.data().stock || 0) - Number(data.quantity), updatedAt: serverTimestamp() });
    });
    return ref.id;
  },
  async remove(brandId, entry) {
    await runTransaction(db, async tx => {
      const entryRef = doc(db, "brands", brandId, "finance", entry.id);
      if (entry.type === "sale" && entry.productId) {
        const productRef = doc(db, "brands", brandId, "products", entry.productId);
        const productSnap = await tx.get(productRef);
        if (productSnap.exists()) tx.update(productRef, { stock: Number(productSnap.data().stock || 0) + Number(entry.quantity || 0), updatedAt: serverTimestamp() });
      }
      tx.delete(entryRef);
    });
  }
};
