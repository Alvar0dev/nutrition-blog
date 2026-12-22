# Plan de Continuación — Nutricional Coach (`v1.5.0`)

Guía operativa autocontenida del estado actual del proyecto. Por decisión de producto se mantiene la operación completa a **coste `0 €/mes`** sobre **Cloudflare Workers Static Assets** (`https://nutrition-blog.adevdam.workers.dev`, con peticiones a activos estáticos gratis e ilimitadas) y **Firebase** dentro de su nivel sin coste (`$0.00`), con **Google Search Console** multi-cuenta listo en portada (`v1.4.4`), portal privado de seguimiento en producción con **Cloud Firestore** (`v1.5.0`), SEO canónico alineado 1:1 (`v1.4.2`), contraste WCAG 2.1 AA al `100/100` (`v1.4.1`) y las cuatro categorías de **Lighthouse en 100/100**.

---

## Estado actual verificado (`v1.5.0`)

| Módulo | Versión / Estado | Evidencia principal |
|---|---|---|
| Blog interno (Astro Content Layer API, 9 artículos, sitemap 19 URLs) | Completado (`v1.2.0`) | `src/content.config.ts`, `src/pages/blog/[slug].astro`, `src/pages/sitemap.xml.js` |
| Cabeceras HTTP de caché inmutable multi-CDN y runtime de build | Completado (`v1.2.1` + `v1.4.0`) | `public/_headers` (`/*` + `! Cache-Control` para rutas limpias), `.node-version` (`22.23.4`), `vercel.json`, `cloudflare.config.ts` |
| Auditoría visual/accesibilidad QA (7 hallazgos + página 404) | Completado (`v1.2.2`) | `src/pages/404.astro`, `docs/QA_AUDIT.md` |
| Portal de clientes Firebase Auth en `/login` + cierre en producción | Completado (`v1.3.1` + OAuth `workers.dev`) | `src/components/AuthIsland.jsx`, `src/lib/authHelpers.js`, `tests/auth.test.js` (`4/4`), Email/Password + Google OAuth verificados en vivo, 0 KB Firebase en 20 rutas públicas |
| Identidad y redes oficiales | Completado (`v1.3.2`) | Eliminados placeholders de Instagram/LinkedIn en `src/components/Footer.astro`; paridad 1:1 con WhatsApp en `sameAs` (`src/components/BaseHead.astro`) |
| Despliegue en Cloudflare Workers Static Assets | Completado (`v1.4.0`) | Publicado en `https://nutrition-blog.adevdam.workers.dev` (`cloudflare.config.ts`, `cf deploy ./dist`, `0.00 KiB` Worker JS, `95` archivos estáticos en `./dist`, HTTP/3, `CF-Cache-Status: HIT`) |
| Contraste WCAG 2.1 AA sobre superficies oscuras (`100/100`) | Completado (`v1.4.1`) | Token `'primary-light': '#F05252'` (`>= 4.84:1` en normal/active/hover oscuro) en `tailwind.config.js`, `Navbar`, `Footer`, `ServiceCard`, `/blog`, `/blog/[slug]` y `/servicios/*`; **100/100/100/100** en Lighthouse |
| Alineación SEO canónica a coste `0 €/mes` (`workers.dev`) | **Completado (`v1.4.2`)** | `src/lib/site.js` (`DEFAULT_SITE_URL` + `resolveCanonicalUrl`), `tests/site.test.js` (`3/3`), `astro.config.mjs`, `public/robots.txt`, `Layout.astro`, `BaseHead.astro`, `sitemap.xml.js`, `blog/[slug].astro`; paridad 1:1 sin barra final ni redirecciones `307` |
| Alta en Google Search Console (**TODO 1B**) | **Ambas cuentas verificadas (`2026-12-19`); pendiente solo rastreo orgánico** | `GOOGLE_SITE_VERIFICATIONS` en `src/lib/site.js` (`tests/site.test.js` `4/4`) y `2` `<meta name="google-site-verification">` solo en `/`; el `2026-12-19` quedó **verificada automáticamente por Etiqueta HTML la segunda cuenta Google** (ambas con acceso propietario); el `2026-12-22` se re-confirmaron los 3 paneles: `/sitemap.xml` (`HTTP 200`) en `No se ha podido obtener` (`0` descubiertas), *Indexación* en `Se están procesando los datos` y *Estadísticas de rastreo* en `No hemos podido encontrar datos` |
| CI/CD automático en Cloudflare Workers Builds (**TODO 1A**) | **Completado (`2026-12-14` → `2026-12-22`)** | Repositorio `Alvar0dev/nutrition-blog` (`main`) conectado en Workers Builds (`auto_build_enabled: true`, `previews_enabled: true`, `build_caching_enabled: true`), `npm run build`, `npx cf deploy ./dist` (previews `npx cf previews deploy ./dist`), token de build activo y las `6` variables `PUBLIC_FIREBASE_*` cargadas en producción y *Previews Base* (último build sobre `b7e749e` en `success`) |
| Panel privado de seguimiento del cliente (`/login` + Cloud Firestore) | **Completado y verificado en vivo (`v1.5.0`, `2026-12-17`)** | Registro y recuperación de contraseña (`authHelpers.js`, `AuthIsland.jsx`), Firestore diferido por UID (`firebase.js`, `clientPortalService.js`, `clientPortalHelpers.js`, `firestore.rules` publicado respetando el cierre cliente de `pacientes`), UI `ClientPortal.jsx` (`React.lazy` + WhatsApp fallback), `19/19` pruebas (`tests/clientPortal.test.js`), CRUD autenticado en local (`127.0.0.1:5173`) y en producción (`workers.dev/login`, `e1e12bf` → Version ID `f6b86196-5d43-4208-ad91-1dbb703356fe`) más 4 pruebas negativas y control de propietario en Zona de pruebas de reglas |

---

## Verificación en producción real (`https://nutrition-blog.adevdam.workers.dev`)

- **Arquitectura edge y hosting gratuito (`0 €/mes`):** despliegue estático puro (*assets-only Worker*, `0.00 KiB` de código Worker, `95` archivos estáticos en `./dist`) configurado en `cloudflare.config.ts` con `htmlHandling: 'drop-trailing-slash'` y `notFoundHandling: '404-page'`, ejecutable con `npm run deploy` (`npm run build && cf deploy ./dist`). Al no ejecutar SSR en el Worker, ofrece peticiones y tráfico estático gratis e ilimitados en el plan Free (`20,000` archivos max y `25 MiB`/archivo), siguiendo la recomendación oficial de Cloudflare por encima de Pages sin duplicar proyectos ni pasar a Firebase Blaze.
- **Cabeceras HTTP, SEO canónico y enrutamiento edge (`curl -sSI` / `curl -sS`):**
  - `/`, `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios`, `/contacto`, `/login` → HTTP `200`, `Cache-Control: public, max-age=0, must-revalidate`, `alt-svc: h3=":443"; ma=86400`.
  - `<link rel="canonical">` y `<meta property="og:url">` en `/`, `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios` y `/contacto` → coinciden 1:1 con `https://nutrition-blog.adevdam.workers.dev` sin barra final ni `307`.
  - `/blog/` → HTTP `307` hacia `/blog` (URL canónica sin barra final).
  - `/_astro/*` (`Layout.*.css`, `Navbar.*.js`) → HTTP `200`, cabecera única `Cache-Control: public, max-age=31536000, immutable` y `CF-Cache-Status: HIT`.
  - `/sitemap.xml` → HTTP `200`, `Content-Type: application/xml`, `Cache-Control: public, max-age=3600, must-revalidate`, `CF-Cache-Status: HIT`, sin BOM (`3,853` bytes, `19/19` URLs en `https://nutrition-blog.adevdam.workers.dev`); todas las `19/19` rutas `<loc>` respondieron `HTTP 200` directas (`redirect: 'manual'`, `non-200: []`) simulando `Googlebot/2.1`.
  - `/robots.txt` → HTTP `200` (`Disallow: /login` + `Sitemap: https://nutrition-blog.adevdam.workers.dev/sitemap.xml`).
  - `/` (despliegue automático CI/CD `6003ef31-caf6-48b5-9d93-cb76e712ec1f` sobre `c326106`, base `v1.4.4`) → incluye ambas etiquetas `<meta name="google-site-verification" ...>` (`2` coincidencias en `/` y `0` en `/login`). Revisión en vivo del `2026-12-14`: propiedad marcada como `Propietario verificado`, `robots.txt` `Válidas`, *Prueba en tiempo real* sobre `/` en verde (`La URL está disponible para Google`, `La página se puede indexar`) y sobre `/sitemap.xml` en verde (`Obtención de página: Correcto`), mientras `SOLICITAR INDEXACIÓN` devuelve `Cuota superada` (límite diario en subdominio compartido `workers.dev`) y `/sitemap.xml` aguarda el primer rastreo orgánico automático.
  - **Cloudflare Workers & Builds (`2026-12-14`):** `npx cf builds workers get <script_tag>` y `npx cf builds tokens list` confirman la conexión activa con `Alvar0dev/nutrition-blog` (`main`), `auto_build_enabled: true`, `previews_enabled: true`, `build_caching_enabled: true`, `build_command: npm run build`, `deploy_command: npx cf deploy ./dist` (previews `npx cf previews deploy ./dist`), token dedicado activo y las `6` variables `PUBLIC_FIREBASE_*` configuradas tanto en producción como en *Previews Base* (`3,000` min/mes gratuitos). El primer `push_event` (`c326106`) completó `build_outcome: success` con Node `22.23.4`, `21` páginas en `6.22 s`, `22` archivos subidos (`72` cacheados), `0.00 KiB` Worker JS y caché de dependencias/build persistida.
  - `/_headers` → HTTP `404` (no expuesto); `/ruta-inexistente` → HTTP `404` con plantilla corporativa `404.html`.
- **Lighthouse en vivo (`v1.5.0` `2026-12-18`, Lighthouse `13.9.0` + línea base `v1.4.1`–`v1.4.2`):**
  - `/` (Móvil, `v1.5.0`): **100 / 100 / 100 / 100** (`FCP 0.9 s`, `LCP 1.4 s`, `TBT 0 ms`, `CLS 0`, `SI 1.0 s`, `TTFB 220 ms`, `17` req `225.9 KB`, `0` Firebase, `canonical: 1`, `robots-txt: 1`).
  - `/` (Escritorio, `v1.5.0`): **100 / 100 / 100 / 100** (`FCP 0.3 s`, `LCP 0.3 s`, `TBT 0 ms`, `CLS 0.015`, `SI 0.3 s`, `TTFB 60 ms`, `17` req `226.0 KB`, `0` Firebase, `canonical: 1`, `robots-txt: 1`).
  - `/blog/la-importancia-del-desayuno` (Móvil, `v1.5.0`): **100 / 100 / 100 / 100** (`FCP 0.9 s`, `LCP 1.5 s`, `TBT 0 ms`, `CLS 0.005`, `SI 1.0 s`, `TTFB 270 ms`, `12` req `186.0 KB`, `0` Firebase, `canonical: 1`, `robots-txt: 1`).
  - Resto de rutas (`/blog`, `/servicios`, `/servicios/asesoramiento`, `/contacto`, `v1.4.1`): **100 / 100 / 100 / 100** (`TBT 0 ms`, `0` fallos a11y).
- **Portal `/login`, seguridad e interactividad móvil:** `AuthIsland` + `ClientPortal` (`v1.5.0`, despliegue automático `f6b86196-5d43-4208-ad91-1dbb703356fe` sobre `e1e12bf`, último doc build `b7e749e` en `success`) hidratan con `0` errores de consola en producción (`workers.dev`) mostrando **Iniciar sesión**, **Crear cuenta** y **¿Has olvidado tu contraseña?** sin carga anticipada de Firestore; la portada `/` mantiene `0` referencias a Firebase, el CRUD autenticado sobre Cloud Firestore `(default)` (`$0.00` en nivel gratuito de `50k` lecturas / `20k` escrituras diarias) pasó completo (perfil, check-in, recarga, WhatsApp, borrado y limpieza) en `127.0.0.1:5173/login` y en `https://nutrition-blog.adevdam.workers.dev/login`, las vistas móviles `375×812` muestran `0` desbordamiento horizontal y la **Zona de pruebas de reglas** (`2026-12-17`) confirmó denegación explícita en acceso anónimo, lectura/borrado cruzado entre UIDs y acceso cliente a `pacientes/{id}`.

---

## Acciones pendientes para mañana (capa gratuita y opcionales futuros)

1. **TODO 1 — Seguimiento pasivo de Google Search Console (indexación orgánica):** ambas cuentas Google ya están verificadas como propietarias (`2026-12-19`); solo queda comprobar periódicamente en **Google Search Console → Sitemaps** (junto a *Indexación → Páginas* y *Estadísticas de rastreo*) la transición de `/sitemap.xml` de `No se ha podido obtener` (re-confirmado el `2026-12-22` con `/sitemap.xml` y `/robots.txt` en `HTTP 200`, `0` páginas descubiertas, *Indexación* en `Se están procesando los datos` y *Estadísticas de rastreo* sin datos, sin reintentar `SOLICITAR INDEXACIÓN`) a `Correcto` (`19` páginas descubiertas).
2. **TODO 3 — Mejoras opcionales de producto y contenido:**
   - **Evolución de `ClientPortal.jsx`:** añadir gráfico simple de evolución de peso o cálculo de racha semanal si se prioriza en el portal.
   - **Contenido SEO / Blog:** publicar nuevos artículos en `src/content/blog/`.
   - **Dominio propio (si se decide adquirir más adelante):** `nutricionalcoach.com` no está registrado actualmente (`cf intel whois get` → `found: false`) y el registro `.com` es de pago anual; si algún día se adquiere un dominio propio, bastará con crear la zona DNS gratuita en Cloudflare, añadirlo en *Custom Domains* + `cloudflare.config.ts` (`domains`), actualizar `DEFAULT_SITE_URL` en `src/lib/site.js` + `public/robots.txt` y registrarlo en *Authorized domains* de Firebase Console.
   - **Redes sociales adicionales:** si más adelante se publican perfiles oficiales de Instagram o LinkedIn, añadirlos en `src/components/Footer.astro` y en `sameAs` de `src/components/BaseHead.astro`, validando el JSON-LD en `https://validator.schema.org/`.

---

## Mapa documental (sin duplicación)

| Archivo | Rol único |
|---|---|
| `plan.md` *(este archivo)* | Hoja ejecutiva de estado verificado y próximos pasos operativos |
| `docs/PLAN_FASE_2_EJECUCION.md` | Registro histórico cerrado de Fase 2 (`v1.2.0`–`v1.4.0`) |
| `docs/POST_PRODUCTION_ROADMAP.md` | Resumen ejecutivo de mejoras y decisiones de producto |
| `CHANGELOG.md` + `package.json` / `package-lock.json` | Historial de versiones (SemVer) |
| `docs/PERFORMANCE_AUDIT.md` | Métricas verificadas de Lighthouse y caché CDN en producción |
| `docs/ADR-001-migracion-arquitectura-islas.md` | Decisiones arquitectónicas duraderas |
| `README.md` | Portada pública, guía de desarrollo/despliegue y métricas finales |
| `docs/QA_AUDIT.md` y `docs/FIREBASE_TUTORIAL.md` | Registro histórico de QA (`v1.2.2`) y guía reutilizable de Firebase |

---

## Checklist obligatorio antes de cada commit y push

- [ ] `.env` ignorado por Git (`git check-ignore -v .env` y ausente en `git status`).
- [ ] `git diff` sin claves reales de Firebase, contraseñas ni correos privados de prueba.
- [ ] `npm test`, `npm run lint` y `npm run build` ejecutados y en verde tras la última edición.
- [ ] Mensaje en formato Conventional Commits sin líneas de atribución automática.
- [ ] `plan.md` y documentos afectados sincronizados con el estado real.
