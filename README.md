# Multi-Store Manager

Aplicación web para administrar varias marcas desde un único panel. Primera etapa: login privado, selector/alta de marcas y dashboard visual por marca.

## Stack
- React + Vite + JavaScript
- Firebase Authentication (Email/Password)
- Cloud Firestore
- ImageKit (subida de imágenes)
- Cloudflare Worker (firma de subida y eliminación segura)
- GitHub Pages (hosting estático)

## Requisitos
- Node.js 20.19+ o 22.12+
- Cuenta Firebase
- Cuenta ImageKit
- Cuenta Cloudflare (para desplegar el Worker)
- Git y cuenta GitHub

## 1. Instalar el proyecto
```bash
npm install
cp .env.example .env
npm run dev
```
En Windows PowerShell, en lugar de `cp`, usá:
```powershell
Copy-Item .env.example .env
```

## 2. Configurar Firebase
1. Entrá a https://console.firebase.google.com/ y creá un proyecto.
2. En Project settings > General > Your apps, agregá una aplicación Web.
3. Copiá los valores de configuración al `.env` local, usando los nombres `VITE_FIREBASE_*`.
4. En Build > Authentication > Sign-in method, habilitá **Email/Password**.
5. En Authentication > Users, elegí **Add user** y creá manualmente tu usuario administrador. No existe registro público en esta aplicación.
6. En Build > Firestore Database, creá una base de datos.
7. Abrí Rules, pegá el contenido de `firestore.rules` y publicalo.
8. Reiniciá Vite después de editar `.env`.

Las credenciales Firebase que empiezan por `VITE_` son configuración pública del cliente, no contraseñas. La seguridad real está en Authentication y las reglas de Firestore.

## 3. Configurar ImageKit
1. Creá una cuenta en https://imagekit.io/.
2. En el Dashboard de ImageKit buscá Developer options / API keys.
3. Copiá la **Public Key**. La Private Key nunca debe ir en React ni en `.env` con prefijo `VITE_`.
4. El proyecto usa el endpoint de subida `https://upload.imagekit.io/api/v1/files/upload`.
5. La autorización de subida se genera en el Cloudflare Worker del paso siguiente.

## 4. Desplegar el Cloudflare Worker
El Worker genera una firma temporal para subir imágenes y elimina imágenes usando la Private Key sin exponerla al navegador.

1. Instalá Wrangler:
```bash
npm install -g wrangler
```
2. Iniciá sesión:
```bash
wrangler login
```
3. Entrá en la carpeta:
```bash
cd cloudflare-worker
```
4. Configurá el secreto privado:
```bash
wrangler secret put IMAGEKIT_PRIVATE_KEY
```
Pegá la **Private Key** de ImageKit cuando Wrangler la solicite.
5. Configurá el dominio de GitHub Pages permitido. Reemplazá el valor por tu URL real:
```bash
wrangler secret put ALLOWED_ORIGIN
```
Para este valor, Wrangler Secret funciona, pero como el Worker lee `env.ALLOWED_ORIGIN`, también podés establecerlo como variable de texto desde Workers & Pages > Settings > Variables and Secrets. Ejemplo: `https://TU-USUARIO.github.io`.
6. Desplegá:
```bash
wrangler deploy
```
7. Copiá la URL que informa Wrangler, por ejemplo `https://multi-store-imagekit.TU-SUBDOMINIO.workers.dev`.

**Seguridad:** el Worker valida el Firebase ID token del usuario antes de firmar una subida o eliminar un archivo. CORS no reemplaza la autenticación; por eso se valida el token en el propio Worker. Para producción también conviene configurar rate limiting en Cloudflare.

## 5. Completar el .env
```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

VITE_IMAGEKIT_WORKER_URL=https://tu-worker.tu-subdominio.workers.dev
VITE_IMAGEKIT_PUBLIC_KEY=public_...
```
No agregues la Private Key de ImageKit al frontend.

## 6. Probar localmente
```bash
npm run dev
```
Abrí la URL local que muestra Vite. Iniciá sesión con el usuario creado manualmente en Firebase. Creá una marca, cargá logo y banner y verificá que:
- Los archivos aparezcan en ImageKit.
- El documento aparezca en Firestore > brands.
- El documento tenga `ownerId`, `logoUrl`, `logoFileId`, `bannerUrl` y `bannerFileId`.

## 7. Publicar en GitHub Pages
1. Creá un repositorio GitHub y subí el proyecto.
2. Editá `vite.config.js` si querés usar una URL de proyecto `https://usuario.github.io/nombre-repo/`. En ese caso cambiá `base: "./"` por `base: "/nombre-repo/"`. Si publicás en `usuario.github.io` (repositorio raíz), podés dejar `base: "/"`.
3. En `package.json`, agregá el campo `homepage` si tu configuración de despliegue lo requiere (opcional para Vite).
4. Ejecutá:
```bash
npm run build
```
5. Para publicar usando el script incluido:
```bash
npm run deploy
```
6. En GitHub > Settings > Pages, seleccioná la rama `gh-pages` y carpeta `/ (root)` si no se configuró automáticamente.

`HashRouter` está usado para que las rutas funcionen en hosting estático sin configurar rewrites.

### Variables de entorno en GitHub Actions
Si compilás mediante GitHub Actions, Vite necesita las variables `VITE_*` durante el build. Guardalas en Settings > Secrets and variables > Actions y exponelas como `env` en el workflow. Nunca guardes la Private Key de ImageKit en los secretos que se envían al build del frontend.

## Modelo de datos Firestore
Colección `brands`, un documento por marca:
```js
{
  ownerId: "firebase-auth-uid",
  name: "SIRIO",
  category: "Indumentaria masculina",
  description: "Indumentaria urbana",
  colors: ["#7C2CFF", "#C78BFF"],
  logoUrl: "https://ik.imagekit.io/...",
  logoFileId: "imagekit-file-id",
  bannerUrl: "https://ik.imagekit.io/...",
  bannerFileId: "imagekit-file-id",
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```
El ID de marca es el ID automático del documento de Firestore.

## Notas y límites de esta primera entrega
- El dashboard reproduce la estética y distribución general de la referencia con datos demostrativos. Calendario, finanzas, inventario, proveedores, mapa y acciones rápidas todavía no guardan datos ni ejecutan operaciones reales.
- El formulario permite crear marcas. La edición y eliminación de marcas se implementarán en una siguiente etapa; los repositorios ya incluyen actualización y eliminación de documentos.
- La eliminación de documentos no borra automáticamente las imágenes; antes de borrar una marca, eliminá sus `logoFileId` y `bannerFileId` mediante `imageRepository.remove`.
- La aplicación no incluye Firebase Storage.
- No subas `.env` a GitHub.

## Calendario de contenido por marca

El calendario vive en `brands/{brandId}/content/{contentId}`. Cada documento guarda `id`, `brandId` / `DeQueMarcaEs`, `title`, `date` (formato `YYYY-MM-DD`), `time`, `format`, `status`, `social` (Instagram, Facebook, Web y/o WhatsApp), `description`, `images` y `notes`. La vista semanal del resumen permite navegar semanas, marcar el día actual y crear varias publicaciones por día. La pantalla de calendario permite navegar meses y alternar entre mes y lista.

Las marcas nuevas inicializan sus contadores en cero en los campos `inventory`, `finance` y `route` del documento principal. Las reglas de Firestore incluyen acceso a las subcolecciones de contenido, finanzas, productos, proveedores e inventario, siempre validando que la marca pertenezca al usuario autenticado.

**Importante:** después de actualizar, publicá el archivo `firestore.rules` en Firebase Console (Firestore Database → Rules). La carga de imágenes utiliza la configuración ImageKit ya contemplada en `.env.example` (`VITE_IMAGEKIT_WORKER_URL` y `VITE_IMAGEKIT_PUBLIC_KEY`).

## Landing pública y catálogo de tiendas

La ruta `/` es la landing pública de Multi-Store. No requiere iniciar sesión y obtiene las marcas desde la colección `publicBrands` de Firestore. El catálogo público contiene únicamente los campos de presentación necesarios: nombre, rubro, descripción, logo, banner, enlace de tienda, web, Instagram y colores. No se publican los datos internos de gestión, inventario, finanzas, pedidos ni proveedores.

- Las tarjetas utilizan `bannerUrl` y `logoUrl` guardados en cada marca.
- El botón **Ir a la tienda** abre `storeUrl`; si no está cargado, utiliza `website`. Si ninguno existe, muestra que la tienda todavía no está disponible.
- El carrusel se construye con las marcas reales y avanza automáticamente.
- El acceso al login está oculto: se desbloquea al hacer cinco clics consecutivos sobre el logo Multi-Store del encabezado. La ruta `/login` redirige a la landing si no se desbloqueó desde esa interacción.
- Al entrar al panel de marcas con una sesión de administrador, `syncPublicCatalog` publica/actualiza los documentos de las marcas existentes. Las altas, ediciones y bajas también sincronizan el catálogo.

### Publicar las reglas de Firestore

Es obligatorio desplegar el archivo `firestore.rules` actualizado. Las reglas permiten lectura pública exclusivamente sobre `publicBrands`; las escrituras de ese catálogo requieren autenticación y verifican que el usuario sea propietario del documento original `brands/{brandId}`. La colección original `brands` y sus subcolecciones mantienen las reglas privadas existentes.

Después de desplegar las reglas, iniciar sesión como administrador (cinco clics en el logo), entrar al panel **Marcas** y esperar la sincronización inicial. A partir de entonces, la landing mostrará las marcas existentes.
