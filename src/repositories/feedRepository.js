import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../services/firebase";
const ref = brandId => collection(db, "brands", brandId, "feedPosts");
export const feedRepository = {
  async getAll(brandId) { const snap = await getDocs(ref(brandId)); return snap.docs.map(x => ({ id:x.id, ...x.data() })).sort((a,b) => Number(a.position||0)-Number(b.position||0)); },
  async saveAll(brandId, posts) { await Promise.all(posts.map((post, position) => setDoc(doc(db,"brands",brandId,"feedPosts",post.id), { ...post, position, updatedAt:serverTimestamp() }))); },
  async remove(brandId, id) { await deleteDoc(doc(db,"brands",brandId,"feedPosts",id)); }
};
