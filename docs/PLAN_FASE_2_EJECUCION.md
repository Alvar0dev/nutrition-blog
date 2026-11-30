# Plan de Ejecución Detallado — Fase 2 (Postproducción y Evolución)

Documento operativo que establece la hoja de ruta paso por paso para la ejecución de la **Fase 2** en **Nutricional Coach** (`nutrition-blog`). Cada paso está diseñado como una unidad de trabajo independiente, verificable y con criterios de aceptación claros.

---

## 1. Resumen de Etapas y Secuencia de Ejecución

| Paso | Módulo | Estado | Objetivo principal | Archivos afectados | Verificación técnica |
|---|---|---|---|---|---|
| **Paso 1** | **Identidad & Redes** | **Completado (`v1.3.2`)** | Eliminar enlaces placeholder de redes no publicadas y mantener coherencia exacta entre pie de página y Schema.org (`WhatsApp`). | `Footer.astro`, `BaseHead.astro` | `dist/index.html` sin enlaces placeholder y JSON-LD `sameAs` sincronizado. |
| **Paso 2** | **Blog Interno (Content Collections)** | **Completado (`v1.2.0`)** | Migrar artículos a Markdown local con Content Layer API (`src/content.config.ts`) y generar rutas dinámicas `/blog/[slug]`. | `src/content.config.ts`, `src/content/blog/`, `src/lib/posts.js`, `src/pages/blog/`, `sitemap.xml.js` | `npm run build` genera páginas estáticas + `/sitemap.xml` con 19 URLs. |
| **QA & Estabilidad** | **Control de Calidad Integral (`v1.2.2`)** | **Completado** | Auditoría visual, geométrica y funcional en las 21 rutas (escritorio `1280×800` y móvil `375×812`), corrección de layout del logotipo, navegación, responsive hero, página 404, WCAG y semántica. | `Layout.astro`, `Footer.astro`, `Navbar.jsx`, `ContactForm.jsx`, `404.astro`, `index.astro`, `servicios/*.astro`, `blog/index.astro`, `docs/QA_AUDIT.md` | `npm run build` genera 21 páginas estáticas (incluyendo `/404.html`) y `npm run lint` pasa con 0 errores. |
| **Paso 3** | **Portal Clientes (Firebase Auth)** | **Completado y validado en vivo (`v1.3.1`)** | Conectar SDK de Firebase Authentication en `/login` para permitir acceso seguro de clientes sin afectar las rutas públicas. | `src/lib/firebase.js`, `src/lib/authHelpers.js`, `AuthIsland.jsx`, `login.astro`, `.env.example`, `.gitignore`, `tests/auth.test.js` | `npm test` (4/4), `npm run lint`, `npm run build`, aislamiento 0 KB en rutas públicas y flujo real `/login` verificados. |
| **Paso 4** | **Despliegue a Producción (CDN)** | **Completado (`v1.4.0`)** | Publicar sitio estático en Cloudflare Workers Static Assets (`cf deploy ./dist`), validar cabeceras de caché (`public/_headers`, `cloudflare.config.ts`), runtime (`.node-version`) y Lighthouse en vivo. | `cloudflare.config.ts`, `public/_headers`, `vercel.json`, `.node-version`, `package.json`, `README.md` | Despliegue en vivo en `https://nutrition-blog.adevdam.workers.dev` con HTTP/3, `Cache-Control`, `CF-Cache-Status: HIT` y Lighthouse 100/100 Performance/BP/SEO verificados. |

---

## 2. Desglose Paso a Paso

### Paso 1: Configuración de Perfiles Sociales Oficiales y Marcado Schema.org — Completado (`v1.3.2`)

#### 1.1. Contexto y Justificación
En la plantilla inicial, los botones de Instagram y LinkedIn en `src/components/Footer.astro` apuntaban a las raíces genéricas `https://www.instagram.com/` y `https://www.linkedin.com/`, mientras que el grafo Schema.org en `src/components/BaseHead.astro` (`sameAs`) declaraba únicamente el canal oficial de WhatsApp. Por decisión de producto no se publicarán perfiles de Instagram ni LinkedIn por el momento, por lo que se eliminaron ambos enlaces placeholder para evitar destinos vacíos y mantener paridad exacta entre el pie de página y los datos estructurados.

#### 1.2. Implementación realizada
1. **Canales oficiales activos:**
   - WhatsApp: `https://wa.me/34655397061` (activo en `Footer.astro` y en `sameAs` de `BaseHead.astro`).
   - Instagram y LinkedIn: pospuestos de forma opcional hasta disponer de perfiles oficiales activos.
2. **Actualización de `src/components/Footer.astro`:**
   - Eliminados los enlaces placeholder de Instagram y LinkedIn, conservando exclusivamente el enlace oficial de WhatsApp con `aria-label="Contactar por WhatsApp"` y `target="_blank" rel="noopener noreferrer"`.
3. **Verificación en `src/components/BaseHead.astro` y `dist/`:**
   - Confirmada paridad exacta con `sameAs: ['https://wa.me/34655397061']` en el objeto `HealthAndBeautyBusiness` del JSON-LD y ausencia total de enlaces `instagram.com` / `linkedin.com` en el HTML compilado.

---

### Paso 2: Migración del Blog a Astro Content Collections (SEO Orgánico Propio) — Completado (`v1.2.0`)

#### 2.1. Contexto y Justificación
Originalmente, las 9 tarjetas en `src/pages/blog.astro` enlazaban externamente a artículos de Fitness Revolucionario. Para captar tráfico orgánico cualificado mediante palabras clave de nutrición y rendimiento deportivo, los artículos se migraron para alojarse dentro del propio dominio `nutricionalcoach.com` utilizando **Astro Content Layer API** (`src/content.config.ts`) con validación por esquemas Zod.

#### 2.2. Implementación realizada
1. **Definición de la colección (`src/content.config.ts`):**
   - Configurado en la raíz de `src/` con el cargador `glob` de Astro 7 y validación estricta de frontmatter (`zod`).
2. **Redacción de 9 artículos técnicos (`src/content/blog/*.md`):**
   - Artículos divulgativos completos en Markdown con metadatos estructurados (`title`, `description`, `pubDate`, `category`, `image`, `imageAlt`, `tags`).
3. **Plantilla dinámica (`src/pages/blog/[slug].astro`):**
   - Generación estática vía `getCollection('blog')`, renderizado con `<Content />`, imagen WebP optimizada, migas de pan y datos Schema.org `BlogPosting`.
4. **Catálogo (`src/pages/blog/index.astro`) y utilidades (`src/lib/posts.js`):**
   - Listado cronológico con cálculo de tiempo de lectura y enlaces internos `/blog/[slug]`.
5. **Sitemap automático (`src/pages/sitemap.xml.js`):**
   - Generación en 2ms de 19 URLs canónicas con `lastmod` dinámico.

---

### Paso 3: Arquitectura y Conexión de Firebase Auth en el Área de Clientes — Completado (`v1.3.1`)

#### 3.1. Contexto y Justificación
`src/pages/login.astro` y `src/components/AuthPlaceholder.jsx` están preparados como puntos de extensión estáticos (0 KB de JavaScript). Cuando se decida habilitar el área privada de seguimiento, se conectará el SDK de **Firebase Authentication** únicamente en esa ruta, manteniendo el resto del portal libre de sobrecarga.

#### 3.2. Tareas de Implementación
1. **Instalación y variables de entorno:**
   - Instalar el paquete oficial de Firebase:
     ```bash
     npm install firebase
     ```
   - Configurar variables de entorno públicas en `.env` (y documentarlas en `.env.example`):
     ```env
     PUBLIC_FIREBASE_API_KEY=tu_api_key
     PUBLIC_FIREBASE_AUTH_DOMAIN=nutricional-coach.firebaseapp.com
     PUBLIC_FIREBASE_PROJECT_ID=nutricional-coach
     PUBLIC_FIREBASE_STORAGE_BUCKET=nutricional-coach.firebasestorage.app
     PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
     PUBLIC_FIREBASE_APP_ID=tu_app_id
     ```
2. **Crear cliente de Firebase (`src/lib/firebase.js`):**
   - Inicializar la app y exportar el servicio de autenticación (`getAuth`) asegurando que solo se ejecute en el entorno del navegador.
3. **Construir el componente interactivo de Login (`src/components/AuthIsland.jsx`):**
   - Reemplazar el placeholder por un formulario de acceso completo con:
     - Campos: Email y Contraseña con validación visual.
     - Botón de acceso por correo y botón alternativo con Google (`GoogleAuthProvider` + `signInWithPopup`).
     - Manejo de estados: `loading`, `error` (mensajes traducidos al español para códigos como `auth/user-not-found`, `auth/wrong-password`) y `authenticated`.
     - Panel de usuario autenticado con botón de cerrar sesión (`signOut`).
4. **Hidratación en `src/pages/login.astro`:**
   - Montar el componente con hidratación diferida al cliente:
     ```astro
     <AuthIsland client:load />
     ```
5. **Verificación:**
   - Probar inicio de sesión, errores de credenciales inválidas y cierre de sesión.
   - Confirmar que las páginas públicas (`/`, `/blog`, `/servicios`, `/contacto`) siguen sin cargar ningún script de Firebase.

---

### Paso 4: Pipeline de Despliegue a Producción (Hosting, CDN y Caché) — Completado (`v1.4.0`)

#### 4.1. Contexto y Justificación
Para garantizar que el sitio mantenga sus puntuaciones de 100/100 en un entorno de producción real, se configuró la publicación sobre **Cloudflare Workers Static Assets** (plan gratuito) mediante la CLI oficial `cf`, con compresión automática, protocolo HTTP/3 (`alt-svc: h3`), enrutamiento limpio sin redirecciones innecesarias y políticas de caché inmutables para los activos estáticos, manteniendo `vercel.json` como respaldo portable.

#### 4.2. Implementación y Verificación Realizada
1. **Plataforma y despliegue estático puro (`cloudflare.config.ts` + `cf@1.0.0-rc.6`):**
   - Publicado en **`https://nutrition-blog.adevdam.workers.dev`** como *assets-only Worker* (`0.00 KiB` de código Worker, `94` activos subidos) ejecutando `npm run deploy` (`npm run build && cf deploy ./dist`).
   - `cloudflare.config.ts` declara `name: 'nutrition-blog'`, `compatibilityDate: '2026-11-30'` y `assets: { htmlHandling: 'drop-trailing-slash', notFoundHandling: '404-page' }`, evitando instalar `@astrojs/cloudflare` ni runtime SSR.
2. **Configuración de cabeceras de caché (`public/_headers` y `vercel.json`) y versión de Node (`.node-version`):**
   - Pinning de runtime en `.node-version` (`22.23.4`) para cumplir `node >=22.23.4` exigido por Astro `7.4.5`.
   - En `public/_headers`, revalidación global en rutas limpias (`/*`) y desacoplamiento explícito (`! Cache-Control`) antes de fijar caché específica para `/_astro/*` y `/sitemap.xml`:
     ```text
     /*
       Cache-Control: public, max-age=0, must-revalidate

     /_astro/*
       ! Cache-Control
       Cache-Control: public, max-age=31536000, immutable

     /sitemap.xml
       ! Cache-Control
       Cache-Control: public, max-age=3600, must-revalidate
     ```
3. **Verificación en vivo sobre `https://nutrition-blog.adevdam.workers.dev`:**
   - Rutas limpias (`/`, `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios`, `/contacto`, `/login`) → HTTP `200`, `Cache-Control: public, max-age=0, must-revalidate` y `alt-svc: h3=":443"; ma=86400`; `/blog/` → HTTP `307` canónico hacia `/blog`.
   - Activos con hash (`/_astro/Layout.*.css`, `/_astro/Navbar.*.js`) → HTTP `200`, cabecera única `Cache-Control: public, max-age=31536000, immutable` y `CF-Cache-Status: HIT`.
   - `/sitemap.xml` → HTTP `200`, `Cache-Control: public, max-age=3600, must-revalidate` con `19` URLs; `/robots.txt` → HTTP `200`; `/_headers` → HTTP `404` (no expuesto); `/ruta-inexistente` → HTTP `404` con plantilla corporativa `404.html`.
   - Lighthouse en vivo: **100/100** en Performance, Best Practices y SEO en `/`, `/blog`, `/servicios` y `/contacto` (`TBT 0 ms`, `TTFB 40–50 ms`).
   - Portal `/login`: `0` errores de consola, `0` referencias a Firebase en `/`, intercambio real Email/Contraseña verificado (`auth/invalid-credential` mapeado al español) y Google OAuth mapeando `auth/unauthorized-domain` hasta registrar `nutrition-blog.adevdam.workers.dev` en Firebase Console.
4. **Pendiente operativo externo (cuando se configure en consolas):**
   - Añadir `nutrition-blog.adevdam.workers.dev` en **Firebase Console → Authentication → Settings → Authorized domains** para habilitar el popup de Google OAuth en el subdominio `workers.dev`.
   - Enlazar `nutricionalcoach.com` y `www.nutricionalcoach.com` como *Custom Domains* del Worker en Cloudflare (y en *Authorized domains* de Firebase) cuando el DNS esté disponible.

---

## 3. Checklist de Ejecución y Estado Actual

- [x] **Paso 1:** Eliminados los enlaces placeholder de Instagram y LinkedIn en `Footer.astro` (por decisión de producto de no publicarlos por el momento), manteniendo paridad 1:1 con WhatsApp en el JSON-LD (`sameAs`) de `BaseHead.astro` (`v1.3.2`).
- [x] **Paso 2.1:** Configurar `src/content.config.ts` (Content Layer API de Astro 7 con `glob` loader) y crear los 9 artículos Markdown en `src/content/blog/*.md`.
- [x] **Paso 2.2:** Crear plantilla `src/pages/blog/[slug].astro` con JSON-LD `BlogPosting` y enlazar catálogo en `src/pages/blog/index.astro`.
- [x] **Paso 2.3:** Integrar rutas dinámicas del blog en `src/pages/sitemap.xml.js`.
- [x] **Control de Calidad (QA — `v1.2.2`):** Auditoría visual y funcional sobre las 21 rutas estáticas (escritorio y móvil), resolución de 7 anomalías críticas/medias y creación de `src/pages/404.astro` (`dist/404.html`). Ver [`docs/QA_AUDIT.md`](QA_AUDIT.md).
- [x] **Paso 3.1:** Instalar `firebase@^13.4.0`, proteger `.env` en `.gitignore` y crear `src/lib/firebase.js`, `src/lib/authHelpers.js` y `tests/auth.test.js` con variables documentadas en `.env.example`.
- [x] **Paso 3.2:** Construir UI de login con Google / Email, manejo de errores en español y cierre de sesión en isla React `AuthIsland.jsx` e integrarla exclusivamente en `src/pages/login.astro`. *(Cierre operativo verificado en vivo en `v1.3.1`: validación local, `auth/invalid-credential` y `auth/configuration-not-found`, login Email/Password, persistencia tras recarga, `CERRAR SESIÓN`, popup/proveedor Google habilitado en Firebase Console y 0 cargas de Firebase en `/` y `/blog`).*
- [x] **Paso 4.1:** Crear y ajustar cabeceras de caché inmutable multi-CDN (`public/_headers` con `/*` y `! Cache-Control`, junto a `vercel.json`) y fijar `.node-version` (`22.23.4`) para compatibilidad con Astro `7.4.5`.
- [x] **Paso 4.2 (`v1.4.0`):** Desplegado en producción real sobre **Cloudflare Workers Static Assets** (`https://nutrition-blog.adevdam.workers.dev`) mediante `cloudflare.config.ts` y `cf deploy ./dist`, con cabeceras edge, HTTP/3, `/404`, `/sitemap.xml`, `/robots.txt`, `/login` y auditorías **Lighthouse** verificados en vivo.

---

## 4. Dificultades Técnicas Encontradas y Justificación Arquitectónica

1. **Gestión de Identidad y Eliminación de Enlaces Placeholder (Paso 1 — Completado en `v1.3.2`):**
   - *Dificultad:* En la plantilla inicial los botones de redes sociales apuntaban a las raíces genéricas de `instagram.com` y `linkedin.com`. Mantener esos enlaces sin perfiles oficiales publicados enviaba a los visitantes a portadas genéricas y creaba una inconsistencia con el grafo de autoridad Schema.org (`sameAs`).
   - *Por qué se construyó así:* Al decidir no publicar Instagram ni LinkedIn por el momento, se eliminaron ambos enlaces placeholder de `src/components/Footer.astro` dejando únicamente WhatsApp (`https://wa.me/34655397061`) en paridad exacta con `sameAs` en `src/components/BaseHead.astro`. Cuando existan perfiles oficiales en el futuro, bastará con reincorporarlos en ambos archivos.

2. **Migración a la nueva Content Layer API en lugar del API heredado (Paso 2):**
   - *Dificultad:* Astro 5/6/7 reemplazó el antiguo `src/content/config.ts` por `src/content.config.ts` utilizando la API Content Layer con cargadores (`glob`). La documentación heredada sugería la estructura antigua que no aprovecha la sincronización incremental de contenidos ni la tipificación automática de TypeScript en compilación.
   - *Por qué se construyó así:* La Content Layer API compila los contenidos en milisegundos y desacopla la carga de datos del renderizado, permitiendo que la compilación de 21 páginas y 41 imágenes WebP tarde menos de 3 segundos en total.

3. **Aislamiento del SDK de Firebase, Seguridad SSR y Testabilidad (Paso 3 — Completado en `v1.3.0`):**
   - *Dificultad 1 (Contaminación de bundle):* La librería cliente de Firebase (`~113.15 KB` compilados) degradaría el 100/100 de Lighthouse y el TBT de `0 ms` si alcanzara el layout global o rutas públicas.
   - *Dificultad 2 (Pre-renderizado SSR de islas `client:load` y ausencia de `.env`):* Astro pre-renderiza los componentes React en Node.js durante `npm run build` e incrusta variables `PUBLIC_*` estáticamente en compilación. Ejecutar `initializeApp()`/`getAuth()` al cargar el módulo o romper el árbol React si faltan credenciales causaría errores de build o desincronización de hidratación (*hydration mismatch*).
   - *Dificultad 3 (Testabilidad y seguridad):* No existía framework de pruebas (`jsdom`/`vitest`) para validar entradas, placeholders y errores Firebase; `.gitignore` no excluía `.env`; `photoURL` requería validación de esquema; npm 12 bloqueó scripts `postinstall` de subdependencias (`@firebase/util`, `protobufjs`); y las pruebas en navegador automatizado desde terminal elevada quedaron bloqueadas por política de integridad.
   - *Dificultad 4 (Aprovisionamiento sin coste en Spark, cuotas ocultas y variables embebidas en build):* Al revisar la puesta en marcha operativa se confirmó que la cuenta gratuita (**Plan Spark**, sin tarjeta) cubre hasta **50.000 MAU/mes** para Email/Contraseña y Google, pero impone un límite estricto de **5 correos/día** en el método secundario de acceso sin contraseña (*Email link*), bloquea el acceso por **SMS/teléfono** (plan Blaze) y exige registrar cada dominio de producción en *Authorized domains* para evitar `auth/unauthorized-domain`. Asimismo, al ser Astro un sitio estático, Vite incrusta las variables `PUBLIC_FIREBASE_*` en tiempo de compilación, lo que obliga a reiniciar `npm run dev` o relanzar un nuevo despliegue tras crear o editar las variables de entorno.
   - *Dificultad 5 (Configuración local de `.env`, `measurementId` opcional, formato moderno de `storageBucket` y verificación UTF-8 en Windows):* Al conectar las credenciales del proyecto Firebase aparecieron cuatro detalles operativos concretos: (a) disponer solo del `appId` es insuficiente porque `isFirebaseConfigComplete()` exige el bloque completo (`apiKey`, `authDomain`, `projectId`, `appId`); (b) los proyectos creados actualmente en Firebase Console generan `storageBucket` con sufijo `*.firebasestorage.app` en lugar del antiguo `*.appspot.com` que figuraba en `.env.example`; (c) el snippet incluye el campo opcional `measurementId` si Google Analytics está activado en el proyecto; y (d) al validar `dist/login/index.html` desde Windows PowerShell 5.1, `Get-Content` interpreta archivos UTF-8 sin BOM como Windows-1252, generando falsos negativos al buscar cadenas con tilde (`Comprobando sesión...`).
   - *Dificultad 6 (Mapeo `auth/configuration-not-found`, bloqueo de puerto `4321` en Windows, automatización de pruebas y verificación de proveedor Google en vivo):* Durante las pruebas interactivas previas y posteriores a activar Authentication en Firebase Console surgieron cuatro hallazgos reales: (a) cuando el proyecto web ya tiene `firebaseConfig` pero aún no se ha pulsado *Authentication → Comenzar*, la API Identity Toolkit devuelve `CONFIGURATION_NOT_FOUND`, código que no figura en el `SERVER_ERROR_MAP` de `@firebase/auth` y que el SDK normaliza a `auth/configuration-not-found` cayendo en el mensaje genérico de respaldo; (b) en Windows, las exclusiones efímeras de puertos TCP de Hyper-V/WinNAT pueden reservar el rango `4210–4809` y provocar `listen EACCES: permission denied ::1:4321` al lanzar `npm run dev`; (c) en pruebas automatizadas sobre PowerShell 5.1, las tuberías nativas añaden `\r\n` (`CRLF`) al texto enviado por entrada estándar (dejando un carácter `\r` residual en la contraseña) y la barra flotante `<astro-dev-toolbar>` puede cubrir el botón inferior en modo desarrollo si no se desplaza el viewport; y (d) el endpoint heredado `v3/getProjectConfig` omite `idpConfig`, por lo que la comprobación determinista de proveedor Google activo requiere validar el popup OAuth (`/__/auth/handler` con `providerId=google.com`) o la respuesta de `v1/accounts:signInWithIdp`.
   - *Por qué se construyó así:*
     1. Se confinó `AuthIsland.jsx` (`client:load`) exclusivamente en `src/pages/login.astro` (`noindex`), manteniendo `AuthPlaceholder.jsx` estático (0 KB JS) en `/contacto` y verificando tanto en los 21 HTML de `dist/` como en la carga en vivo de `/` y `/blog` que las rutas públicas tienen **0 KB** de Firebase.
     2. `src/lib/firebase.js` bloquea la ejecución en servidor (`typeof window === 'undefined'`), detecta configuraciones incompletas o valores de plantilla (`isFirebaseConfigComplete`) y protege `initializeApp`/`getAuth` con `try/catch`, mientras `AuthIsland.jsx` conserva paridad exacta SSR/cliente mostrando aviso de configuración pendiente sin `.env` y transitando limpiamente a `Comprobando sesión...` y `SESIÓN ACTIVA` una vez activado el proyecto.
     3. Se extrajeron reglas puras a `src/lib/authHelpers.js` (usando `Object.hasOwn` para evitar colisiones con el prototipo en el mapa de errores, incluyendo ahora `'auth/configuration-not-found'`) para cubrirlas con `node --test` en `tests/auth.test.js` (4/4 tests en verde sin dependencias extra), se protegió `.env`/`.env.*` en `.gitignore` (verificado con `git check-ignore -v .env`) y se validó `photoURL` con `https://` y `referrerPolicy="no-referrer"`.
     4. Se documentó la guía operativa completa en [`docs/FIREBASE_TUTORIAL.md`](FIREBASE_TUTORIAL.md) manteniendo desactivado *Email link*, utilizando exclusivamente Email/Contraseña + Google en el plan Spark gratuito (0 €/mes), actualizando `.env.example` al sufijo `*.firebasestorage.app`, omitiendo deliberadamente `measurementId` para evitar tracking innecesario e incorporando la solución a `CONFIGURATION_NOT_FOUND` y al puerto alternativo `--port 5173`.

4. **Políticas de Caché en Hosting Estático, Despliegue con `cf` CLI y Portabilidad Multi-CDN (Paso 4 — Completado en `v1.4.0`):**
   - *Dificultad 1 (Desincronización tras despliegues):* Los despliegues continuos en CDNs globales pueden sufrir desincronización de activos (*stale HTML / broken chunks*) si el navegador almacena en caché archivos HTML que referencian fragmentos CSS/JS/WebP de un build anterior cuyos hashes ya fueron reemplazados.
   - *Dificultad 2 (Divergencia de sintaxis entre proveedores, rutas limpias y versión de Node para Astro 7):* Cloudflare lee `_headers` en `dist/_headers` evaluando las reglas sobre la **URL entrante** en orden secuencial, no sobre archivos internos: usar `/*.html` no coincide con las URLs limpias de Astro (`/`, `/blog`, `/servicios`), mientras que añadir `/*` sin `! Cache-Control` concatenaría múltiples `Cache-Control` en `/_astro/*` y `/sitemap.xml`. Además, Astro `7.4.5` exige `node >=22.23.4`.
   - *Dificultad 3 (Resolución de versión `cf@0.15.0` vs `cf@1.0.0-rc.6`, scripts `postinstall` y trampa de auto-configuración SSR en `cf deploy --dry-run`):* Al instalar `cf` sin versión explícita bajo Node `24.21.0`, `npm` resolvió `0.15.0` (que no soporta `cf deploy ./dist` ni el formato 1.0 de `cloudflare.config.ts`) frente a `1.0.0-rc.6` (`latest`, cuyo campo `engines` declara `^22.23.0 || ^24.22.0 || ^26.12.0`). Asimismo, `npm 12` bloqueó el script `postinstall` de `workerd` por política `allowScripts` (sin impacto en el despliegue estático, pues `cf deploy ./dist` no ejecuta runtime local), y la autenticación OAuth por código de dispositivo (`cf auth login --no-browser`) caduca a los 5 minutos si no se confirma el botón final de autorización en el navegador. Adicionalmente, ejecutar `cf deploy --dry-run` sin directorio ni `cloudflare.config.ts` disparó la autodetección de Astro llamando a `astro add cloudflare`, lo que modificó `package.json` intentando añadir `@astrojs/cloudflare` y `wrangler` para un despliegue SSR innecesario en un sitio 100% estático.
   - *Dificultad 4 (Redirecciones 307 por barra final, 404 corporativo y autorización OAuth en origen `workers.dev`):* Astro compila rutas como `dist/blog/index.html`, mientras el sitemap y los enlaces internos usan URLs canónicas sin barra final (`/blog`, `/servicios`). Con el modo por defecto `auto-trailing-slash`, Cloudflare emitiría una redirección `307` hacia `/blog/`, y sin `notFoundHandling: '404-page'` devolvería una respuesta 404 vacía en lugar de `dist/404.html`. Por último, al probar `/login` en el nuevo origen `nutrition-blog.adevdam.workers.dev`, Email/Contraseña completó el intercambio real contra Firebase pero Google OAuth devolvió `auth/unauthorized-domain` hasta registrar dicho subdominio en Firebase Console.
   - *Por qué se construyó así:*
     1. Colocar `public/_headers` hace que Astro lo copie a `dist/_headers`, consumido de forma nativa por **Cloudflare Workers Static Assets**; usando `/*` al inicio y `! Cache-Control` en `/_astro/*` y `/sitemap.xml`, cada ruta limpia entrega `max-age=0, must-revalidate` y los activos con hash entregan una única cabecera `max-age=31536000, immutable` (`CF-Cache-Status: HIT` verificado en producción, con `/_headers` devolviendo `404`).
     2. Se fijó `cf@^1.0.0-rc.6` en `devDependencies`, `.cloudflare` en `.gitignore` y `eslint.config.js`, el script `"deploy": "npm run build && cf deploy ./dist"` en `package.json` y `cloudflare.config.ts` sin `entrypoint` (`htmlHandling: 'drop-trailing-slash'`, `notFoundHandling: '404-page'`). Así se despliegan únicamente los 94 activos estáticos (`0.00 KiB` de código Worker), sin `@astrojs/cloudflare` ni `wrangler`, sirviendo HTTP `200` directo en todas las URLs canónicas del sitemap, `307` canónico de `/blog/` → `/blog` y HTTP `404` con la plantilla corporativa `404.html`.
     3. Se mantuvieron `.node-version` (`22.23.4`) y `vercel.json` en raíz como portabilidad multi-CDN, y se conservaron las pruebas de contraste detectadas por Lighthouse (`a11y 95` en `/` escritorio y `96` en `/blog` móvil por `text-primary`) registradas como mejora menor de Fase 3 para no mezclar cambios visuales fuera de alcance en el cierre de despliegue.

5. **Auditoría de Control de Calidad, Estabilidad Visual y Página 404 (`v1.2.2` — Ver [`docs/QA_AUDIT.md`](QA_AUDIT.md)):**
   - *Dificultad 1 (Recorte cuadrado y desbordamiento del logotipo):* El activo `src/assets/LOGO.png` tiene dimensiones reales de 1181×292 px (proporción horizontal 4.04:1). Forzar `width={192}` y `height={192}` (`1:1`) en Astro causaba que Sharp recortara los extremos por defecto con `fit: cover` dejando solo el centro ("RICIC COACH") y desbordara 96 px hacia abajo sobre el contenido superior en todas las páginas.
   - *Dificultad 2 (Colapso del hero móvil a 0 px):* En `src/pages/index.astro`, la columna derecha del hero albergaba solo elementos con `position: absolute`. Al pasar a una sola columna en pantallas móviles (`< 768px`), el contenedor colapsaba a 0 px de alto, ocultando por completo la imagen del entrenador (`cachas.png`).
   - *Dificultad 3 (Navegación rota en servicios y ausencia de 404):* Los enlaces de retorno en las 6 especialidades apuntaban a `/` en lugar de `/servicios`, y las rutas inexistentes carecían de una plantilla `404.astro` integrada en el layout.
   - *Por qué se construyó así:* Se redimensionó el logotipo a 384×95 px (Retina 2x, relación 4.04:1 exacta, unificando la caché WebP a 5.0 KB entre cabecera y pie), se dotó al hero móvil de `min-h-[280px] sm:min-h-[340px] md:min-h-0 h-full overflow-hidden rounded-xl md:overflow-visible md:rounded-none` (preservando la dirección de arte en escritorio `-rotate-90 scale-150`), se normalizaron los enlaces a `/servicios`, se creó `src/pages/404.astro` con directiva `noindex` (alcanzando 21 páginas estáticas compiladas), se añadieron listeners para cerrar el menú móvil con `Escape`/redimensionamiento (`isOpen === true`, 0 listeners en reposo) y se blindó la validación del formulario de contacto frente a cadenas de solo espacios mediante alertas accesibles (`role="alert"`).

---

## 5. Cierre de Fase 2 y Acciones Operativas Posteriores (`v1.4.0`)

Todos los bloques técnicos de la **Fase 2** (Pasos 1, 2, 3, 4 y QA) están **completados y verificados en producción real** (`https://nutrition-blog.adevdam.workers.dev`). Las siguientes acciones quedan registradas como operaciones de consola externas o mejoras opcionales de Fase 3:

1. **Autorizar dominio en Firebase Console (operación de consola):** añadir `nutrition-blog.adevdam.workers.dev` en *Authentication → Settings → Authorized domains* para habilitar el popup de Google OAuth sobre el subdominio `workers.dev`.
2. **Conectar dominio propio `nutricionalcoach.com` (operación DNS/consola):** vincular `nutricionalcoach.com` y `www.nutricionalcoach.com` como *Custom Domains* del Worker `nutrition-blog` en Cloudflare y registrarlos en *Authorized domains* de Firebase cuando el DNS esté activo.
3. **Mejoras opcionales futuras (Fase 3):** ajustar el contraste de `text-primary` en el enlace activo del `Navbar` en escritorio y en el enlace *Leer más* de `/blog` para elevar accesibilidad a `100/100` en todas las vistas, e incorporar enlaces oficiales de Instagram/LinkedIn en `Footer.astro` y `BaseHead.astro` cuando se publiquen dichos perfiles.
