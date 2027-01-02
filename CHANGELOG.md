# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo siguiendo el formato de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Versionado Semántico](https://semver.org/lang/es/).

---

## [1.7.0] - 2026-12-31

### Añadido
- **Edición de check-ins existentes en `/login` (`src/lib/clientPortalService.js`, `src/components/ClientPortal.jsx`):**
  - Servicio `updateClientCheckIn(uid, checkInId, checkInInput)` con validación compartida (`assertCheckInId`, `assertValidCheckInInput`), actualización acotada a `clients/{uid}/checkins/{id}` y sello `updatedAt: serverTimestamp()` preservando `createdAt`/`createdAtMs`.
  - Modo de edición en `ClientPortal.jsx` (`EDITAR CHECK-IN SEMANAL`, botón `Editar` por fila, `ACTUALIZAR CHECK-IN`, `CANCELAR EDICIÓN`, limpieza automática si se elimina la fila activa y recálculo inmediato de KPIs, racha semanal ISO, gráfico SVG y enlace de WhatsApp conservando borradores en caso de error).
- **Exportación CSV segura del historial (`src/lib/clientPortalHelpers.js`, `src/components/ClientPortal.jsx`):**
  - Funciones puras `escapeCsvCell(value)` y `buildCheckInsCsv(checkIns)` sin dependencias externas: cabecera en español, orden cronológico inverso (`sortCheckInsDesc`), fin de línea **RFC 4180** (`\r\n`), **BOM UTF-8** (`\uFEFF`) para Excel en español y **defensa frente a *CSV/formula injection*** (prefijo `'` ante valores string que arranquen con `=`, `+`, `-`, `@`, `\t` o `\r`, incluso tras espacios iniciales).
  - Botón **EXPORTAR CSV** en la cabecera de *Historial reciente* (descarga cliente mediante `Blob`, encapsulado en el chunk diferido `React.lazy`).
- **Suite de pruebas (`tests/clientPortal.test.js`):** ampliada de `24` a **`29/29`** pruebas unitarias (`node --test`), cubriendo escapado RFC 4180, payloads de inyección de fórmulas (incluyendo espacios Unicode), BOM UTF-8, lista vacía, ordenamiento determinista, validación/guardia SSR en `updateClientCheckIn` y no-regresión en `addClientCheckIn`/`deleteClientCheckIn`.

### Corregido
- **Separación de reglas `create`/`update` en Cloud Firestore (`firestore.rules` + `docs/FIREBASE_TUTORIAL.md`):**
  - Dividido `allow create, update` en `clients/{userId}/checkins/{checkinId}` en reglas explícitas `allow create` (`isValidCheckInCreate`) y `allow update` (`isValidCheckInUpdate`) exigiendo inmutabilidad de `createdAt` y `createdAtMs` respecto a `resource.data` y validando `updatedAt == request.time`, evitando el rechazo `permission-denied` que provocaría editar un check-in antiguo con la regla previa (`createdAt == request.time`) y conservando intacto el bloqueo global `match /{document=**}`.

### Verificado
- `npm test` (`29/29` en verde), `npm run lint` (`0` errores), `npm run build` (`21` páginas estáticas + `41` WebP en `./dist`), aislamiento en `./dist` (`0` referencias Firebase/portal en `dist/index.html` y `0` `modulepreload` anticipados en `dist/login/index.html`), verificación independiente de solo lectura (`0` bloqueos locales) y control pasivo diario de Workers Builds (`d56a4cf` y cierre documental `e784ee9` en `success`) y Search Console (`2027-01-01` y `2027-01-02`, con `/sitemap.xml` `19` `<loc>` y `/robots.txt` en `HTTP 200`).
- Re-check en producción real con **Lighthouse CLI `13.9.1`** (`2027-01-02`, ejecución secuencial) sobre `v1.7.0`: **100/100/100/100** (`TBT 0 ms`, `canonical: 1`, `robots-txt: 1`, `0` peticiones Firebase) en `/` móvil (`FCP 0.9 s`, `LCP 1.4 s`, `CLS 0.017`, `SI 0.9 s`, `TTFB 31 ms`, `17` req `225.7 KB`), `/` escritorio (`FCP 0.3 s`, `LCP 0.3 s`, `CLS 0.015`, `SI 0.3 s`, `TTFB 36 ms`, `17` req `226.1 KB`) y `/blog/la-importancia-del-desayuno` móvil (`FCP 0.9 s`, `LCP 1.4 s`, `CLS 0.005`, `SI 0.9 s`, `TTFB 207 ms`, `12` req `186.1 KB`).
- Publicación y validación de `firestore.rules` en Firebase Console (`blog-nutricion`, `2027-01-01`) con *Rules Playground* (`anon get` `DENY`, `pacientes` `DENY`, `owner get`/`create` `ALLOW`, `create` con `updatedAt` `DENY`, `cross-UID update` `DENY`; `update` sintético sobre documento inexistente rechaza con `Null value error` esperado en `resource.data`).
- Verificación interactiva en vivo (`2027-01-01`, `ego-browser`) sobre `https://nutrition-blog.adevdam.workers.dev/login` (`d56a4cf` en `success`) en escritorio (`1280×800`) y móvil (`375×812`, `overflowHorizontal: false`): `EXPORTAR CSV` deshabilitado sin registros, creación en `2` semanas ISO (`2 sem.`), flujo `Editar` → `CANCELAR EDICIÓN` → `ACTUALIZAR CHECK-IN` (`74.8` → `74.2 kg`, nota `=SUM(1,1) actualizado, ok`), persistencia tras recarga en Cloud Firestore (`allow update` + `updatedAt: serverTimestamp()`), enlace de **WhatsApp** actualizado, descarga real de `checkins-nutricional-coach-2027-01-01.csv` con bytes BOM UTF-8 (`0xEF 0xBB 0xBF`) y payload neutralizado (`"'=SUM(1,1) actualizado, ok"`), limpieza posterior (`0` check-ins residuales) y `0` errores de consola o HTTP.

---

## [1.6.0] - 2026-12-23

### Añadido
- **Racha semanal ISO y geometría de evolución de peso (`src/lib/clientPortalHelpers.js`):**
  - `computeWeeklyStreak(checkIns, referenceDate)`: calcula racha actual (`currentWeeks`), mejor racha histórica (`bestWeeks`), total de semanas distintas (`totalWeeks`) y estado de la semana en curso (`loggedThisWeek`, `isActive`) usando semanas ISO lunes–domingo mediante índice de día UTC para evitar desfasajes de zona horaria o cambios de año (`dic → ene`), deduplicando múltiples registros en la misma semana y manteniendo activa la racha cuando el último check-in fue en la semana calendario inmediatamente anterior.
  - `buildWeightChartModel(checkIns, options)`: ordena cronológicamente los últimos `12` check-ins y calcula el modelo puro de coordenadas SVG (`points`, `polylinePoints`, `areaPath`, `yTicks` y `targetLine`), protegiendo casos borde (lista vacía, punto único y pesos constantes) contra divisiones por cero o `NaN`.
  - Integración de `weeklyStreak` dentro de `computeProgressMetrics` y adición automática de `Racha semanal: N semana(s)` en `buildCheckInWhatsAppUrl` cuando la racha está activa.
- **Gráfico SVG accesible sin dependencias (`src/components/WeightEvolutionChart.jsx`) y tarjeta de racha (`src/components/ClientPortal.jsx`):**
  - Componente presentacional SVG nativo (`viewBox="0 0 640 220"`, `role="img"`, `<title>`, `<desc>`) con degradado bajo curva en `#F05252` (`primary-light`, contraste WCAG 2.1 AA sobre `#111111`), línea de meta discontinua en `#34D399` alineada a la izquierda para evitar colisión con la etiqueta del último peso a la derecha, etiquetas X filtradas para evitar solapes y estados vacíos/punto único.
  - Nueva tarjeta KPI **Racha semanal** en el resumen superior de `ClientPortal.jsx` (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-5` con `col-span-2 sm:col-span-1` en móvil para evitar huecos asimétricos).
- **Suite de pruebas (`tests/clientPortal.test.js`):** ampliada de `19` a **`24/24`** pruebas unitarias (`node --test`, `0` dependencias nuevas), cubriendo racha ISO, saltos de año, deduplicación semanal, reinicio tras semana perdida, geometría SVG, casos borde y línea de racha en WhatsApp.

### Verificado
- `npm test` (`24/24` en verde), `npm run lint` (`0` errores) y `npm run build` (`21` páginas estáticas + `41` imágenes WebP en `./dist`).
- Aislamiento estricto de bundles tras añadir el gráfico: `0` referencias a Firebase/`ClientPortal`/`WeightEvolutionChart` en `dist/index.html` y `0` `modulepreload` anticipados en `dist/login/index.html` (el gráfico permanece encapsulado en el chunk `React.lazy` post-login).
- Despliegue automático en **Cloudflare Workers Builds** sobre `8510e8e` y `24e2003` completado en `build_outcome: success` (`0` referencias a Firebase/portal en `/` y `0` preload anticipado en `/login`, re-confirmados en vivo el `2026-12-29` y `2026-12-30`).
- Verificación interactiva en vivo (`2026-12-28`, `ego-browser`) sobre `https://nutrition-blog.adevdam.workers.dev/login` en escritorio (`1280×800`) y móvil (`375×812`, `overflowHorizontal: false`): carga diferida post-login de `ClientPortal` y Firestore, estado 1 punto, deduplicación en misma semana, racha ISO de `2 sem.` entre semanas consecutivas, gráfico SVG sin solapes entre etiqueta `Meta` y peso actual, línea `Racha semanal:` en el enlace de **WhatsApp**, persistencia tras recarga en Cloud Firestore, limpieza posterior (`0` check-ins residuales) y `0` errores de consola o peticiones HTTP fallidas.
- Chequeos pasivos de Google Search Console (`2026-12-23`, `2026-12-29` y `2026-12-30`, 3 paneles en una ronda con `ego-browser`) y endpoints en vivo (`/sitemap.xml` `19` `<loc>` y `/robots.txt` `HTTP 200`).
- Re-check en producción real con **Lighthouse CLI `13.9.1`** (`2026-12-30`) tras desplegar `v1.6.0`: **100/100/100/100** (`TBT 0 ms`, `canonical: 1`, `robots-txt: 1`, `0` peticiones Firebase) en `/` móvil (`FCP 0.9 s`, `LCP 1.5 s`, `CLS 0.017`, `SI 0.9 s`, `TTFB 30 ms`, `17` req `226.2 KB`), `/` escritorio (`FCP 0.3 s`, `LCP 0.3 s`, `CLS 0.015`, `SI 0.3 s`, `TTFB 40 ms`, `17` req `226.1 KB`) y `/blog/la-importancia-del-desayuno` móvil (`FCP 0.9 s`, `LCP 1.5 s`, `CLS 0`, `SI 1.0 s`, `TTFB 290 ms`, `12` req `186.1 KB`).

---

## [1.5.0] - 2026-12-16

### Añadido
- **Registro y recuperación de contraseña en `/login`:** `src/lib/authHelpers.js` (`validateResetEmail`, `validateSignUpInput`, más mapeos en español como `auth/email-already-in-use`, `auth/weak-password`, `auth/requires-recent-login`, `auth/invalid-action-code`) y selector de modos en `src/components/AuthIsland.jsx` con `createUserWithEmailAndPassword` + `updateProfile` y `sendPasswordResetEmail`.
- **Capa de datos Cloud Firestore y reglas por UID:**
  - `src/lib/clientPortalHelpers.js` con validación de perfil nutricional (`goal`, `targetWeightKg`, `heightCm`, `notes`), validación de check-ins (`date`, `weightKg`, `adherence` 1–10, `energy` 1–5, `notes`), ordenación determinista, métricas de progreso (peso actual, delta vs meta, IMC y cambio acumulado), mapeo de errores Firestore en español y generador de resumen pre-codificado para **WhatsApp** (`https://wa.me/34655397061?text=...`).
  - `getFirebaseDb()` en `src/lib/firebase.js` (guardado por `typeof window === 'undefined'` e `import('firebase/firestore')` dinámico bajo demanda) y servicio CRUD `src/lib/clientPortalService.js` acotado a `clients/{uid}` y `clients/{uid}/checkins/{id}`.
  - Reglas de seguridad `firestore.rules` con restricción estricta de propietario (`request.auth != null && request.auth.uid == userId`), validación de campos/rangos y denegación explícita global (`match /{document=**} { allow read, write: if false; }`) para preservar el cierre cliente sobre colecciones compartidas de *Nutricion Hub Center* (`pacientes`).
- **Panel privado de seguimiento nutricional (`ClientPortal.jsx`):** componente React cargado de forma diferida (`React.lazy` + `Suspense`) solo cuando el usuario está autenticado en `src/components/AuthIsland.jsx` (junto a ajuste responsive `max-w-3xl` en `src/pages/login.astro`), incluyendo resumen métrico, editor de objetivo, registro/borrado de check-ins, fallback contextual en español si Firestore no está disponible (sin perder los datos escritos) y envío directo por WhatsApp.
- **Suite de pruebas (`tests/auth.test.js` + `tests/clientPortal.test.js`):** ampliada de `8` a **`19/19`** pruebas unitarias (`node --test`: `7` de Auth, `8` de Portal Cliente/SSR Firestore y `4` de SEO canónico), incluyendo comprobación SSR de `getFirebaseDb() === null` en Node.
- **Documentación:** nuevo Paso 6 en `docs/FIREBASE_TUTORIAL.md` (incluyendo nota de coexistencia en bases compartidas y publicación segura de `firestore.rules`), junto a actualización de `README.md`, `plan.md`, `docs/POST_PRODUCTION_ROADMAP.md` y `docs/ADR-001-migracion-arquitectura-islas.md` (`§4.20`).

### Verificado
- `npm test` (`19/19` en verde), `npm run lint` (`0` errores) y `npm run build` (`21` páginas en `./dist` con `0` referencias a Firebase/Firestore en rutas públicas y sin `modulepreload` de `ClientPortal` ni del chunk de Firestore en `/login/index.html`).
- Publicación de `firestore.rules` en Firebase Console sobre Cloud Firestore `(default)` (`us-central1`, proyecto compartido en plan Blaze con coste real `$0.00` dentro de la cuota gratuita diaria de `50k` lecturas, `20k` escrituras y `20k` eliminaciones / `1 GB`) y prueba CRUD autenticada end-to-end en preview local (`127.0.0.1:5173/login`): guardar perfil, crear check-in, comprobar persistencia tras recargar, móvil `375×812` sin desbordamiento (`overflowMobile: false`), borrado persistido y `0` errores de consola.
- Despliegue automático en producción via **Cloudflare Workers Builds** sobre `e1e12bf` (`build_outcome: success`, Version ID `f6b86196-5d43-4208-ad91-1dbb703356fe`, `100%` tráfico), verificando en vivo `https://nutrition-blog.adevdam.workers.dev/` (`HTTP 200`, `0` assets Firebase) y `/login` (modos **Iniciar sesión**, **Crear cuenta** y **¿Has olvidado tu contraseña?**, carga diferida de `ClientPortal.*.js` y Firestore únicamente tras iniciar sesión, ciclo CRUD autenticado completo con recarga y borrado sobre Cloud Firestore en producción, vista móvil `375×812` con `overflowMobile: false` y `0` errores de consola).
- Pruebas negativas ejecutadas en la **Zona de pruebas de reglas** de Cloud Firestore (`2026-12-17`) sobre las reglas publicadas: acceso denegado explícitamente para lectura anónima en `clients/{uid}`, lectura/borrado cruzado entre UIDs autenticados (`clients/{otroUid}`) y lectura autenticada en `pacientes/{id}` (colección compartida de *Nutricion Hub Center*), autorizando únicamente la lectura autenticada del propietario en `clients/{uid}`.
- Re-check en producción real con **Lighthouse CLI `13.9.0`** (`2026-12-18`) tras desplegar `v1.5.0`: **100/100/100/100** (`TBT 0 ms`, `canonical: 1`, `robots-txt: 1`, `0` peticiones Firebase) en `/` móvil (`FCP 0.9 s`, `LCP 1.4 s`, `CLS 0`, `TTFB 220 ms`, `17` req `225.9 KB`), `/` escritorio (`FCP 0.3 s`, `LCP 0.3 s`, `CLS 0.015`, `TTFB 60 ms`, `17` req `226.0 KB`) y `/blog/la-importancia-del-desayuno` móvil (`FCP 0.9 s`, `LCP 1.5 s`, `CLS 0.005`, `TTFB 270 ms`, `12` req `186.0 KB`).

---

## [1.4.4] - 2026-12-10

### Añadido
- Array `GOOGLE_SITE_VERIFICATIONS` en `src/lib/site.js` (preservando `GOOGLE_SITE_VERIFICATION`) y bucle en `src/components/BaseHead.astro` para emitir las dos etiquetas meta `<meta name="google-site-verification" ...>` de propietarios autorizados exclusivamente en la portada `/`.
- Prueba unitaria en `tests/site.test.js` (`8/8` pruebas en verde) validando ambas claves públicas de verificación en Search Console.

### Verificado
- Redespliegue estático en **`https://nutrition-blog.adevdam.workers.dev`** (`2` activos subidos, `92` cacheados; Version ID `b47a6c2c-fa6b-47f8-af0d-004983f0512c`, `0.00 KiB` Worker JS).
- Comprobación en vivo con `curl.exe` (`2` etiquetas `google-site-verification` presentes en `/` y `0` en `/login`).
- Prueba en tiempo real sobre `/sitemap.xml` en Google Search Console confirmando `Obtención de página: Correcto`, `¿Se permite el rastreo?: Sí` y `¿Se permite la indexación?: Sí`, con reenvío del sitemap el `2026-12-10`.

---

## [1.4.3] - 2026-12-07

### Añadido
- Constante pública `GOOGLE_SITE_VERIFICATION` en `src/lib/site.js` (cubierta en `tests/site.test.js`, `8/8` pruebas en verde) y emisión condicional de `<meta name="google-site-verification" ...>` en `src/components/BaseHead.astro` exclusivamente en la portada `/` (`dist/index.html`, ausente en `/login` y subrutas).

### Verificado
- Redespliegue estático en **`https://nutrition-blog.adevdam.workers.dev`** (`2` activos subidos, `92` cacheados; Version ID `8abb99c8-f494-4bb7-a949-4213bfb2c6e3`, `0.00 KiB` Worker JS).
- Comprobación en vivo con `curl.exe` (`1` meta de verificación en `/`, `0` en `/login`, `HTTP 200` `Content-Type: application/xml` en `/sitemap.xml` y `HTTP 200` `text/plain` en `/robots.txt` simulando `Googlebot`).
- Propiedad `https://nutrition-blog.adevdam.workers.dev/` **verificada automáticamente** en **Google Search Console** mediante *Etiqueta HTML*, evitando la redirección `307` que Cloudflare `htmlHandling: 'drop-trailing-slash'` aplica sobre archivos `/*.html`, y envío inicial de `/sitemap.xml` (`2026-12-07`, pendiente de la primera lectura periódica de Googlebot).

---

## [1.4.2] - 2026-12-03

### Añadido
- Módulo compartido `src/lib/site.js` (`DEFAULT_SITE_URL`, `resolveSiteUrl`, `resolveCanonicalUrl`) y suite de pruebas `tests/site.test.js` (`node --test`, `7/7` pruebas en total) como fuente única de verdad para el origen público gratuito `https://nutrition-blog.adevdam.workers.dev` y la normalización canónica sin barra final.

### Corregido
- Alineación SEO a coste `0 €/mes` tras mantener `https://nutrition-blog.adevdam.workers.dev` como origen público definitivo sin adquirir dominio `.com`: actualizados `astro.config.mjs`, `public/robots.txt`, `src/layouts/Layout.astro`, `src/components/BaseHead.astro`, `src/pages/sitemap.xml.js` y `src/pages/blog/[slug].astro` (conservando `info@nutricionalcoach.com` como correo de contacto).
- Desajuste de barra final en `<link rel="canonical">` y `<meta property="og:url">`: `Astro.url.pathname` emitía `/blog/` y `/servicios/` (URLs que redirigen `307` bajo `htmlHandling: 'drop-trailing-slash'`) frente a las rutas sin barra de `/sitemap.xml`; `resolveCanonicalUrl()` elimina la barra final en rutas no raíz para lograr paridad 1:1 sin redirecciones.

### Verificado
- Redespliegue estático en **`https://nutrition-blog.adevdam.workers.dev`** (`20` archivos actualizados, `74` cacheados), `/robots.txt` (`HTTP 200`, `Sitemap: https://nutrition-blog.adevdam.workers.dev/sitemap.xml`), `/sitemap.xml` (`HTTP 200`, `19/19` URLs en `workers.dev`, `0` referencias antiguas), `<link rel="canonical">` y `og:url` sin barra final en `/`, `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios` y `/contacto`, y Lighthouse en vivo a **100/100/100/100** (`canonical` y `robots-txt` en `1`).

---

## [1.4.1] - 2026-12-02

### Añadido
- Token semántico `'primary-light': '#F05252'` en `tailwind.config.js` para textos y acentos rojos sobre fondo oscuro (`bg-secondary`, `#111111`), preservando `'primary': '#8B0000'` en fondos claros (`10.01:1` AAA) y botones (`bg-primary text-accent`).

### Corregido
- Contraste WCAG 2.1 AA en todas las superficies oscuras del portal: `src/components/Navbar.jsx` (enlace activo/hover de escritorio, botón y enlaces del menú desplegable móvil y foco), `src/pages/blog/index.astro` (*LEER MÁS →*, sustituyendo `group-hover:text-opacity-80` que atenuaba el contraste a `3.83:1` por `group-hover:text-accent` `18.88:1`), `src/pages/blog/[slug].astro` (hover de migas de pan), `src/components/Footer.astro` (hover en enlaces), `src/components/ServiceCard.astro` (viñetas en tarjetas `dark`) y listas oscuras de las seis páginas de detalle en `src/pages/servicios/*.astro`.

### Verificado
- Autorización del dominio `nutrition-blog.adevdam.workers.dev` en **Firebase Console → Authentication → Settings → Authorized domains** y comprobación en vivo del botón **Continuar con Google** en `https://nutrition-blog.adevdam.workers.dev/login`: el popup OAuth completa el salto a `accounts.google.com` (`prompt=select_account`) sin `auth/unauthorized-domain` y con `0` errores de consola.
- Redespliegue estático en **`https://nutrition-blog.adevdam.workers.dev`** (`24` archivos actualizados, `70` cacheados, `CF-Cache-Status: HIT` y `Cache-Control: public, max-age=31536000, immutable` en `/_astro/*`), apertura interactiva del menú móvil (`375×812`, `0` errores de consola) y **100/100** en las cuatro categorías de **Lighthouse** (Performance, Accessibility, Best Practices y SEO) en `/` (móvil y escritorio), `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios`, `/servicios/asesoramiento` y `/contacto` (`TBT 0 ms`).

---

## [1.4.0] - 2026-11-30

### Añadido
- Configuración de despliegue estático `cloudflare.config.ts` para **Cloudflare Workers Static Assets** (`name: 'nutrition-blog'`, `compatibilityDate: '2026-11-30'`, `htmlHandling: 'drop-trailing-slash'`, `notFoundHandling: '404-page'`, sin `entrypoint` SSR).
- Dependencia de desarrollo `cf@^1.0.0-rc.6` y script `npm run deploy` (`npm run build && cf deploy ./dist`) en `package.json`, junto con la exclusión de `.cloudflare` en `.gitignore` y `eslint.config.js`.
- Archivo `.node-version` (`22.23.4`) en la raíz del proyecto para garantizar compatibilidad con `astro@7.4.5` (`node >=22.23.4`) en entornos CI/CDN.

### Corregido
- Reglas de caché en `public/_headers` para rutas limpias en Cloudflare: sustitución de `/*.html` por `/*` (`Cache-Control: public, max-age=0, must-revalidate`) con desacoplamiento explícito (`! Cache-Control`) en `/_astro/*` y `/sitemap.xml` para evitar concatenación de cabeceras.

### Verificado
- Despliegue en vivo en **`https://nutrition-blog.adevdam.workers.dev`** (`94` activos estáticos, `0.00 KiB` de código Worker, protocolo HTTP/3 `alt-svc: h3`).
- Auditoría HTTP edge (`curl -sSI`): HTTP `200` directo sin redirecciones en `/`, `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios`, `/contacto` y `/login`; HTTP `307` canónico de `/blog/` → `/blog`; cabecera única `Cache-Control: public, max-age=31536000, immutable` con `CF-Cache-Status: HIT` en `/_astro/*`; `/sitemap.xml` (`19` URLs, `max-age=3600`); `/robots.txt` (`200`); `/_headers` (`404`, no expuesto) y `/ruta-inexistente` (`404` con plantilla corporativa `404.html`).
- Auditorías **Lighthouse** en producción real: **100/100** en Performance, Best Practices y SEO en `/`, `/blog`, `/servicios` y `/contacto` (`TBT 0 ms`, `TTFB 40–50 ms`; Accessibility `100` en `/` móvil, `/servicios` y `/contacto`, `96` en `/blog` móvil y `95` en `/` escritorio).
- Portal `/login` en producción: hidratación con `0` errores de consola, `0` referencias a Firebase en `/`, intercambio real Email/Contraseña verificado contra Firebase (`auth/invalid-credential` mapeado al español) y mapeo limpio de `auth/unauthorized-domain` en Google OAuth pendiente de autorizar el dominio `workers.dev` en Firebase Console.
- Actualización integral de `plan.md`, `README.md`, `docs/PERFORMANCE_AUDIT.md`, `docs/ADR-001-migracion-arquitectura-islas.md`, `docs/PLAN_FASE_2_EJECUCION.md` y `docs/POST_PRODUCTION_ROADMAP.md` cerrando la Fase 2.

---

## [1.3.2] - 2026-11-27

### Eliminado
- Enlaces genéricos de marcador de posición (`https://www.instagram.com/` y `https://www.linkedin.com/`) en `src/components/Footer.astro` tras la decisión de producto de no publicar perfiles de Instagram ni LinkedIn por el momento.

### Optimizado
- Coherencia exacta entre el pie de página (`src/components/Footer.astro`) y el grafo Schema.org JSON-LD (`sameAs: ["https://wa.me/34655397061"]` en `src/components/BaseHead.astro`), evitando enlaces vacíos o desalineados para usuarios y motores de búsqueda.
- Actualización de `plan.md`, `docs/PLAN_FASE_2_EJECUCION.md` y `docs/POST_PRODUCTION_ROADMAP.md` cerrando el Paso 1 y dejando el despliegue en producción (Paso 4.2) como única unidad pendiente de Fase 2.

---

## [1.3.1] - 2026-11-26

### Añadido
- Mapeo explícito en español del código `auth/configuration-not-found` en `src/lib/authHelpers.js` (`"La autenticación aún no está activada en la configuración de Firebase."`) con su prueba unitaria correspondiente en `tests/auth.test.js`.
- Tabla de resolución ampliada en `docs/FIREBASE_TUTORIAL.md` cubriendo `CONFIGURATION_NOT_FOUND` (`auth/configuration-not-found`) y la alternativa `--port 5173` ante exclusiones de puertos en Windows (`listen EACCES: permission denied ::1:4321`).

### Verificado
- Validación completa en vivo del portal `/login` sobre servidor de desarrollo local (`http://localhost:5173/login`) tras inicializar Firebase Authentication en el proyecto: validación local de campos y alternancia de contraseña, error real de credenciales inválidas (`"Correo electrónico o contraseña incorrectos."`), inicio de sesión por correo/contraseña (`SESIÓN ACTIVA`), persistencia de sesión tras recarga completa (`onAuthStateChanged`), cierre de sesión (`CERRAR SESIÓN`), apertura de popup OAuth con Google (`providerId=google.com` y `prompt=select_account` habilitado) y aislamiento verificado con **0** peticiones de Firebase en `/` y `/blog`.
- Consolidación del backlog operativo en `docs/PLAN_FASE_2_EJECUCION.md` como fuente única de verdad, eliminando la duplicación de tareas pendientes en `docs/QA_AUDIT.md`.

---

## [1.3.0] - 2026-11-17

### Añadido
- Integración de **Firebase Authentication (`firebase@^13.4.0`)** confinada exclusivamente al área privada `/login` (`noindex`), manteniendo las 20 rutas públicas y de error restantes con **0 KB** de JavaScript de Firebase.
- Cliente `src/lib/firebase.js` con inicialización estricta en navegador (`typeof window !== 'undefined'`), reutilización segura de instancia (`getApps()`) y tolerancia ante entornos sin `.env` o con fallos de arranque (`try/catch`).
- Módulo puro de utilidades `src/lib/authHelpers.js` para validar credenciales (`validateLoginInput`), detectar configuraciones incompletas o valores de plantilla (`isFirebaseConfigComplete`) y traducir códigos de error de Firebase Auth al español (`getAuthErrorMessage` con `Object.hasOwn`).
- Isla reactiva `src/components/AuthIsland.jsx` montada con `client:load` en `src/pages/login.astro`: formulario Email/Contraseña con validación accesible (`role="alert"`), botón de visibilidad de contraseña, acceso con Google (`GoogleAuthProvider` + `signInWithPopup`), estado de sesión activa con avatar saneado (`https://`) y cierre de sesión (`signOut`).
- Plantilla de variables públicas `.env.example` (`PUBLIC_FIREBASE_*`) y suite de pruebas unitarias `tests/auth.test.js` ejecutable mediante `npm test` (`node --test`).

### Seguridad
- Reglas `.env` y `.env.*` añadidas a `.gitignore` (preservando `!.env.example`) para evitar la exposición accidental de ficheros locales de configuración.

---

## [1.2.2] - 2026-11-14

### Añadido
- Página 404 personalizada `src/pages/404.astro` (`/404.html`) integrada con `Layout.astro`, directiva `noindex` y botones de recuperación hacia `/`, `/servicios` y `/blog`.
- Documento técnico integral de control de calidad `docs/QA_AUDIT.md` con el registro de 7 hallazgos detectados, sus causas raíz y soluciones aplicadas en las 21 rutas estáticas.

### Corregido
- Relación de aspecto del logotipo en `src/layouts/Layout.astro` y `src/components/Footer.astro`, recalculando dimensiones a 384×95 px (proporción 4.04:1 en WebP) para eliminar el recorte cuadrado ("RICIC COACH") y el desbordamiento vertical de 96 px sobre el contenido.
- Enlaces de retorno "← Volver a Servicios" en las seis páginas de detalle (`src/pages/servicios/{habitos,objetivos,composicion,salud,asesoramiento,educacion}.astro`), redirigiendo correctamente a `/servicios` en vez de a `/`.
- Colapso a 0 px de la imagen Hero (`cachas.png`) en vista móvil (`< 768px`) en `src/pages/index.astro`, fijando `min-h-[280px] sm:min-h-[340px]` en su contenedor relative.
- Manejadores de eventos de teclado y redimensionamiento en `src/components/Navbar.jsx` para cerrar el menú desplegable móvil al pulsar `Escape` o al expandir la ventana a escritorio (`>= 768px`).
- Foco por teclado en el cuerpo principal (`<main id="main-content">`) en `src/layouts/Layout.astro` mediante `tabindex="-1"` y clase `outline-none` para el enlace de salto accesible.
- Validación reactiva en `src/components/ContactForm.jsx` para detectar entradas con solo espacios en blanco, mostrando una alerta visual y accesible (`role="alert"`).
- Normalización semántica de encabezados `H1` → `H2` → `H3` en `/servicios`, en las 6 especialidades de servicios y en `/contacto`.
- Unificación visual de la rejilla e imágenes en `src/pages/servicios/habitos.astro` a `h-64` y `md:grid-cols-3` en concordancia con el resto de servicios.
- Priorización de carga sobre el pliegue (`loading="eager"` / `fetchpriority="high"`) en imágenes principales de servicios y catálogo de blog, además de mejorar el contraste tipográfico de fechas en `src/pages/blog/index.astro` a `text-gray-400`.

---

## [1.2.1] - 2026-11-13

### Añadido
- Reglas de cabeceras HTTP en `public/_headers` (Cloudflare Pages) y `vercel.json` (Vercel) con política de caché inmutable de 1 año (`max-age=31536000, immutable`) para `/_astro/*`, revalidación inmediata (`max-age=0, must-revalidate`) para documentos HTML y `max-age=3600, must-revalidate` para `/sitemap.xml`.
- Documentación técnica ampliada sobre dificultades de portabilidad multi-CDN y justificación arquitectónica en `docs/ADR-001-migracion-arquitectura-islas.md`, `docs/PLAN_FASE_2_EJECUCION.md` y `docs/POST_PRODUCTION_ROADMAP.md`.

---

## [1.2.0] - 2026-11-10

### Añadido
- Colección de contenidos tipada `src/content.config.ts` usando la Content Layer API de Astro 7 (`glob` loader y esquema Zod).
- 9 artículos propios en Markdown bajo `src/content/blog/*.md` con frontmatter validado, tiempo de lectura estimado y etiquetas temáticas.
- Ruta dinámica `src/pages/blog/[slug].astro` con migas de pan accesibles, imagen hero en WebP (`1200×600`), datos estructurados Schema.org `BlogPosting` por artículo y bloque CTA de conversión directa (Google Forms y WhatsApp).
- Módulo de utilidades `src/lib/posts.js` como fuente única de verdad para el filtrado de borradores, ordenación cronológica y cálculo de tiempo de lectura.

### Optimizado
- Catálogo `src/pages/blog/index.astro` migrado de enlaces externos a rutas internas `/blog/[slug]`, reteniendo el tráfico y la autoridad SEO dentro del dominio `nutricionalcoach.com`.
- Generador `src/pages/sitemap.xml.js` ampliado para indexar automáticamente todos los artículos publicados con su fecha exacta `lastmod` (19 URLs públicas en total).

---

## [1.1.0] - 2026-11-08

### Añadido
- Menú de navegación móvil desplegable y accesible (`aria-expanded`, `aria-controls`, `aria-current="page"`) en `src/components/Navbar.jsx`.
- Enlace de accesibilidad *skip-to-content* (`#main-content`) en `src/layouts/Layout.astro` conforme a WCAG 2.1.
- Generador estático de mapa del sitio `src/pages/sitemap.xml.js` y referencia `Sitemap` en `public/robots.txt`.
- Datos estructurados Schema.org JSON-LD (`HealthAndBeautyBusiness`, `Person` y `WebSite`) en `src/components/BaseHead.astro`.
- Isotipo vectorial corporativo `public/favicon.svg`.
- Estado de confirmación interactivo en `src/components/ContactForm.jsx` con envío directo pre-formateado por WhatsApp y correo electrónico.

### Optimizado
- Enrutamiento de CTAs de servicios hacia el formulario de evaluación en Google Forms (`habitos`, `objetivos`, `composicion`, `salud`) y contacto directo por WhatsApp (`asesoramiento`, `educacion`).
- Deshidratación de `src/components/AuthPlaceholder.jsx` en `/contacto` y `/login` para evitar carga de JavaScript en cliente mientras Firebase Auth no esté activo.
- Importación explícita de los pesos tipográficos `400`, `600` y `700` de `@fontsource/poppins` en `src/styles/global.css`.

### Eliminado
- Dependencias sin uso en el código fuente (`@heroicons/react`, `@vitejs/plugin-react`, `eslint-plugin-react-refresh`, `vite`).
- Activos huérfanos de la plantilla inicial (`public/vite.svg`, `src/assets/alvaro-profile.jpg`, `src/assets/muscles.jpg`, `src/assets/logo-completo.svg`, `src/assets/react.svg`).

---

## [1.0.0] - 2026-11-04

### Añadido
- Documentación arquitectónica completa (`docs/ADR-001-migracion-arquitectura-islas.md` y `docs/PERFORMANCE_AUDIT.md`).
- Archivo `public/robots.txt` para directivas de indexación de motores de búsqueda.
- Ruta `/login` (`src/pages/login.astro`) e isla `src/components/AuthPlaceholder.jsx` (`client:load`) como punto de extensión preparado para futura autenticación de clientes con Firebase Auth.

### Optimizado
- Autorización del dominio `images.pexels.com` en el pipeline de imágenes de `astro.config.mjs`, compilando las 29 fotografías remotas (de 544 KB–6.2 MB a 3 KB–27 KB en WebP).
- Priorización de elementos LCP (`loading="eager"` y `fetchpriority="high"`) en las vistas principales, alcanzando **100/100 en Lighthouse Performance y SEO** en `/`, `/blog`, `/contacto` y `/servicios`.

---

## [0.8.0] - 2026-09-06

### Eliminado
- Punto de entrada de la antigua SPA en React (`src/main.jsx`, `src/App.jsx`, `src/App.css`, `src/index.css`, `index.html` de raíz y `vite.config.js`).

---

## [0.7.0] - 2026-05-27

### Añadido
- Isla interactiva `src/components/ContactForm.jsx` (`client:load`) con estado controlado para el formulario de contacto.
- Nueva página estática `src/pages/contacto.astro` con compresión del retrato `yo.png` de **17.4 MB a 16.3 KB WebP**.

---

## [0.6.0] - 2026-04-02

### Añadido
- Migración completa del catálogo de servicios (`src/pages/servicios/index.astro`) y de las seis páginas de detalle (`habitos`, `objetivos`, `composicion`, `salud`, `asesoramiento` y `educacion`) a plantillas nativas de Astro con `<Image>` de `astro:assets`.

---

## [0.5.0] - 2025-12-14

### Añadido
- Migración de la vista de artículos `src/pages/blog.astro` y de la portada `src/pages/index.astro`.
- Extracción del componente estático reutilizable `src/components/ServiceCard.astro` con variantes de color (`dark` / `primary`).

---

## [0.4.0] - 2025-09-03

### Cambiado
- Conversión de `Footer` a componente estático `src/components/Footer.astro` con logotipos optimizados en WebP y enlaces sociales rastreables.
- Desacoplamiento de `src/components/Navbar.jsx` respecto a `react-router-dom`, utilizando enlaces estándar `<a>` e hidratación diferida (`client:visible`).

---

## [0.3.0] - 2025-07-12

### Añadido
- Componente `src/components/BaseHead.astro` con soporte para URLs canónicas, metadatos dinámicos en español (`es_ES`), Open Graph y Twitter Cards.
- Plantilla maestra `src/layouts/Layout.astro` con `<html lang="es">` y estructura semántica `<main class="flex-grow">`.

---

## [0.2.0] - 2025-05-24

### Añadido
- Configuración base de **Astro** (`astro.config.mjs`, `src/env.d.ts`) e integración `@astrojs/react`.
- Hoja de estilos global `src/styles/global.css` con tipografías auto-hospedadas (`@fontsource/poppins` y `@fontsource/permanent-marker`), eliminando las peticiones bloqueantes a Google Fonts.

---

## [0.1.0] - 2025-01-06

### Añadido
- Versión inicial del portal como Single Page Application con React 18, Vite 6, Tailwind CSS 3 y React Router DOM 7.
