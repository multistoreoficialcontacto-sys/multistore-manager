import { collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import { db } from "../services/firebase";

const publicBrandsRef = collection(db, "publicBrands");

// La landing pública utiliza exclusivamente estos tres campos visuales
// y el indicador de publicación. No se replica información privada.
const toPublicBrand = (brand) => ({
  bannerUrl: typeof brand.bannerUrl === "string" ? brand.bannerUrl : "",
  logoUrl: typeof brand.logoUrl === "string" ? brand.logoUrl : "",
  website: typeof brand.website === "string" ? brand.website : "",
  showInLanding: brand.showInLanding !== false,
});

export const publicBrandRepository = {
  async getAll() {
    const snapshot = await getDocs(publicBrandsRef);
    return snapshot.docs
      .map((item) => ({ id: item.id, ...item.data() }))
      .filter((brand) => brand.showInLanding !== false);
  },
  async upsert(brand) {
    await setDoc(doc(db, "publicBrands", brand.id), toPublicBrand(brand));
  },
  async remove(brandId) {
    await deleteDoc(doc(db, "publicBrands", brandId));
  },
};
