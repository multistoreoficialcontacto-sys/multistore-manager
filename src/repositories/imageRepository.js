import { auth } from "../services/firebase";

const workerUrl = import.meta.env.VITE_IMAGEKIT_WORKER_URL;
const publicKey = import.meta.env.VITE_IMAGEKIT_PUBLIC_KEY;

async function getFirebaseToken() {
  const user = auth.currentUser;
  if (!user) throw new Error("Tenés que iniciar sesión para gestionar imágenes.");
  return user.getIdToken();
}

async function getUploadAuth() {
  if (!workerUrl || !publicKey) throw new Error("Configurá VITE_IMAGEKIT_WORKER_URL y VITE_IMAGEKIT_PUBLIC_KEY en .env.");
  const idToken = await getFirebaseToken();
  const response = await fetch(`${workerUrl}/auth`, { headers: { Authorization: `Bearer ${idToken}` } });
  if (!response.ok) throw new Error("No se pudo obtener la autorización de ImageKit.");
  return response.json();
}

export const imageRepository = {
  async upload(file, folder = "/multi-store/brands") {
    if (!file) return null;
    if (!file.type.startsWith("image/")) throw new Error("El archivo debe ser una imagen.");
    if (file.size > 8 * 1024 * 1024) throw new Error("La imagen no puede superar los 8 MB.");

    const authData = await getUploadAuth();
    const body = new FormData();
    body.append("file", file);
    body.append("fileName", `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`);
    body.append("publicKey", publicKey);
    body.append("signature", authData.signature);
    body.append("expire", String(authData.expire));
    body.append("token", authData.token);
    body.append("folder", folder);
    body.append("useUniqueFileName", "true");

    const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
      method: "POST",
      body
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "No se pudo subir la imagen.");
    return {
      url: result.url,
      fileId: result.fileId,
      name: result.name,
      thumbnailUrl: result.thumbnailUrl || result.url
    };
  },

  async remove(fileId) {
    if (!fileId) return;
    if (!workerUrl) throw new Error("No está configurado el servicio de imágenes.");
    const idToken = await getFirebaseToken();
    const response = await fetch(`${workerUrl}/delete`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ fileId })
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || "No se pudo eliminar la imagen.");
    }
  }
};
