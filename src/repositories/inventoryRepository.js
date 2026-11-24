import { collection, doc, getDocs, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../services/firebase";
import { productRepository } from "./productRepository";
import { supplierRepository } from "./supplierRepository";

const inventoryRef = (brandId) => collection(db, "brands", brandId, "inventory");
const inventoryDocId = (supplierId, itemId) => `supplier_${supplierId}_${itemId}`;

export const inventoryRepository = {
  async getAll(brandId) {
    const [products, suppliers, inventorySnap] = await Promise.all([
      productRepository.getAll(brandId),
      supplierRepository.getAll(brandId),
      getDocs(inventoryRef(brandId))
    ]);
    const stockById = new Map(inventorySnap.docs.map(d => [d.id, d.data()]));
    const productRows = products.map(p => ({
      id: `product_${p.id}`, sourceId: p.id, type: "product", name: p.name,
      description: p.description || "", image: p.images?.[0]?.url || "",
      stock: Math.max(0, Number(p.stock || 0)), product: p,
      sourceLabel: "Producto de catálogo"
    }));
    const supplyRows = suppliers.flatMap(s => (s.items || []).map(item => {
      const inventoryId = inventoryDocId(s.id, item.id);
      const saved = stockById.get(inventoryId);
      return {
        id: inventoryId, sourceId: item.id, supplierId: s.id, type: "supply",
        name: item.name, description: `Proveedor: ${s.name}`,
        image: item.imgUrl || "", stock: Math.max(0, Number(saved?.stock ?? 0)),
        purchasePrice: Number(item.purchasePrice || 0), supplier: s,
        sourceLabel: "Artículo de proveedor"
      };
    }));
    return [...productRows, ...supplyRows].sort((a,b) => a.name.localeCompare(b.name, "es"));
  },

  async adjust(brandId, row, operation, amount) {
    const quantity = Number(amount);
    if (!Number.isFinite(quantity) || quantity < 0 || (operation !== "set" && quantity <= 0)) {
      throw new Error("Ingresá una cantidad válida mayor que cero.");
    }
    let next = operation === "set" ? quantity : operation === "add" ? row.stock + quantity : row.stock - quantity;
    if (next < 0) throw new Error("No podés descontar más unidades de las que hay en stock.");
    if (row.type === "product") {
      await updateDoc(doc(db, "brands", brandId, "products", row.sourceId), {
        stock: next, updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(doc(db, "brands", brandId, "inventory", row.id), {
        brandId, type: "supplierItem", supplierId: row.supplierId,
        supplierItemId: row.sourceId, stock: next, updatedAt: serverTimestamp()
      }, { merge: true });
    }
    return next;
  }
};
