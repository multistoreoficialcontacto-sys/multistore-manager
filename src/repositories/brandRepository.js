import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs,
  query, serverTimestamp, updateDoc, where, writeBatch
} from "firebase/firestore";
import { db } from "../services/firebase";
import { imageRepository } from "./imageRepository";
import { publicBrandRepository } from "./publicBrandRepository";

const brandsRef = collection(db, "brands");

export const brandRepository = {
  async getAllByOwner(ownerId) {
    const q = query(brandsRef, where("ownerId", "==", ownerId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  },

  async getById(brandId, ownerId) {
    const snapshot = await getDoc(doc(db, "brands", brandId));
    if (!snapshot.exists() || snapshot.data().ownerId !== ownerId) return null;
    return { id: snapshot.id, ...snapshot.data() };
  },

  async create(data, ownerId) {
    const ref = await addDoc(brandsRef, {
      ...data,
      ownerId,
      // Cada marca inicia con sus módulos independientes y métricas en cero.
      inventory: { stock: 0, products: 0, suppliers: 0, missing: 0 },
      finance: { income: 0, profit: 0, expenses: 0 },
      route: { stops: 0 },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    await publicBrandRepository.upsert({ id: ref.id, ...data, createdAt: new Date() }).catch((error) => console.error("No se pudo publicar la marca en el catálogo:", error));
    return ref.id;
  },

  async update(brandId, data, ownerId) {
    const current = await this.getById(brandId, ownerId);
    if (!current) throw new Error("No tenés permiso para modificar esta marca.");
    const updated = { ...current, ...data, updatedAt: new Date() };
    await updateDoc(doc(db, "brands", brandId), {
      ...data,
      updatedAt: serverTimestamp()
    });
    await publicBrandRepository.upsert({ ...updated, id: brandId }).catch((error) => console.error("No se pudo actualizar el catálogo público:", error));
  },

  async syncPublicCatalog(ownerId) {
    const ownedBrands = await this.getAllByOwner(ownerId);
    await Promise.all(ownedBrands.map((brand) => publicBrandRepository.upsert(brand)));
    return ownedBrands.length;
  },

  async remove(brandId, ownerId) {
    const current = await this.getById(brandId, ownerId);
    if (!current) throw new Error("No tenés permiso para eliminar esta marca.");

    // Reunimos todas las subcolecciones conocidas y los archivos ImageKit asociados.
    const root = doc(db, "brands", brandId);
    const collectionNames = ["content", "feedPosts", "finance", "products", "suppliers", "inventory", "missingOrders", "orders"];
    const refsToDelete = [];
    const fileIds = new Set();
    const collectFileIds = value => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) { value.forEach(collectFileIds); return; }
      Object.entries(value).forEach(([key, child]) => {
        if (/fileid$/i.test(key) && typeof child === "string" && child.trim()) fileIds.add(child.trim());
        else collectFileIds(child);
      });
    };
    collectFileIds(current);

    for (const name of collectionNames) {
      const snapshot = await getDocs(collection(db, "brands", brandId, name));
      snapshot.docs.forEach(item => {
        refsToDelete.push(item.ref);
        collectFileIds(item.data());
      });
      if (name === "suppliers") {
        for (const supplier of snapshot.docs) {
          const itemSnapshot = await getDocs(collection(db, "brands", brandId, "suppliers", supplier.id, "items"));
          itemSnapshot.docs.forEach(item => {
            refsToDelete.push(item.ref);
            collectFileIds(item.data());
          });
        }
      }
    }

    // Primero eliminamos archivos. Si ImageKit falla, no borramos los documentos
    // para que se pueda reintentar sin perder las referencias a los archivos pendientes.
    const imageResults = await Promise.allSettled([...fileIds].map(fileId => imageRepository.remove(fileId)));
    const failedImages = imageResults.filter(result => result.status === "rejected");
    if (failedImages.length) {
      throw new Error(`No se pudo eliminar ${failedImages.length} imagen(es) de ImageKit. La marca y sus datos siguen guardados; revisá la conexión del servicio de imágenes e intentá nuevamente.`);
    }

    // Firestore limita cada batch a 500 operaciones; usamos lotes conservadores.
    for (let index = 0; index < refsToDelete.length; index += 400) {
      const batch = writeBatch(db);
      refsToDelete.slice(index, index + 400).forEach(ref => batch.delete(ref));
      await batch.commit();
    }
    await publicBrandRepository.remove(brandId).catch(() => {});
    await deleteDoc(root);
    return { ...current, deletedDocuments: refsToDelete.length, deletedImages: fileIds.size };
  }
};
