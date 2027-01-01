# Plan de Continuación — Nutricional Coach (`v1.7.0`)

Guía operativa autocontenida del estado actual del proyecto. Por decisión de producto se mantiene la operación completa a **coste `0 €/mes`** sobre **Cloudflare Workers Static Assets** (`https://nutrition-blog.adevdam.workers.dev`, con peticiones a activos estáticos gratis e ilimitadas) y **Firebase** dentro de su nivel sin coste (`$0.00`), con **Google Search Console** multi-cuenta listo en portada (`v1.4.4`), portal privado de seguimiento con **Cloud Firestore**, **gráfico SVG nativo**, **racha semanal ISO**, **edición de check-ins** y **exportación CSV segura** (`v1.7.0`), SEO canónico alineado 1:1 (`v1.4.2`), contraste WCAG 2.1 AA al `100/100` (`v1.4.1`) y las cuatro categorías de **Lighthouse en 100/100**.

---

## Estado actual verificado (`v1.7.0`)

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
| Alta en Google Search Console (**TODO 1B**) | **Ambas cuentas verificadas (`2026-12-19`); pendiente solo rastreo orgánico** | `GOOGLE_SITE_VERIFICATIONS` en `src/lib/site.js` (`tests/site.test.js` `4/4`) y `2` `<meta name="google-site-verification">` solo en `/`; el `2026-12-19` quedó **verificada automáticamente por Etiqueta HTML la segunda cuenta Google** (ambas con acceso propietario); el `2027-01-01` se re-confirmaron los 3 paneles (`ego-browser 0.6.6.32`): `/sitemap.xml` (`HTTP 200`, `19` `<loc>`) en `No se ha podido obtener` (`0` descubiertas), *Indexación* en `Se están procesando los datos` y *Estadísticas de rastreo* en `No hemos podido encontrar datos` |
| CI/CD automático en Cloudflare Workers Builds (**TODO 1A**) | **Completado (`2026-12-14` → `2027-01-01`)** | Repositorio `Alvar0dev/nutrition-blog` (`main`) conectado en Workers Builds (`auto_build_enabled: true`, `previews_enabled: true`, `build_caching_enabled: true`), `npm run build`, `npx cf deploy ./dist` (previews `npx cf previews deploy ./dist`), token de build activo y las `6` variables `PUBLIC_FIREBASE_*` cargadas en producción y *Previews Base* (último build publicado `d56a4cf` en `success`) |
| Rendimiento y Core Web Vitals (Lighthouse `13.9.1`) | **Completado (`v1.6.0`, `2026-12-30`)** | **100 / 100 / 100 / 100** (`TBT 0 ms`, `canonical: 1`, `robots-txt: 1`, `0` peticiones Firebase) en `/` móvil, `/` escritorio y `/blog/la-importancia-del-desayuno` móvil ([`docs/PERFORMANCE_AUDIT.md`](docs/PERFORMANCE_AUDIT.md)) |
| Panel privado de seguimiento del cliente (`/login` + Cloud Firestore + SVG + edición + CSV) | **Completado y verificado en vivo (`v1.7.0`, `2027-01-01`)** | Auth completo + Firestore diferido por UID (`v1.5.0`) + SVG + racha ISO (`v1.6.0`) ampliados en `v1.7.0` con **edición de check-ins** (`updateClientCheckIn`), **reglas Firestore separadas `create`/`update` con inmutabilidad de `createdAt`/`createdAtMs`** publicadas en `blog-nutricion` y **exportación CSV segura** (`BOM UTF-8` + RFC 4180 + defensa `\s*` anti-*formula injection*). **`29/29`** pruebas en verde, `0` referencias en `/`, `0` preload en `/login`, validado en Rules Playground y en vivo en `workers.dev/login` (escritorio `1280×800` + móvil `375×812` sin desbordamiento, descarga CSV real verificada y `0` errores de consola/red) |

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
- **Lighthouse en vivo (`v1.6.0` `2026-12-30`, Lighthouse `13.9.1` + línea base `v1.4.1`–`v1.5.0`):**
  - `/` (Móvil, `v1.6.0`): **100 / 100 / 100 / 100** (`FCP 0.9 s`, `LCP 1.5 s`, `TBT 0 ms`, `CLS 0.017`, `SI 0.9 s`, `TTFB 30 ms`, `17` req `226.2 KB`, `0` Firebase, `canonical: 1`, `robots-txt: 1`).
  - `/` (Escritorio, `v1.6.0`): **100 / 100 / 100 / 100** (`FCP 0.3 s`, `LCP 0.3 s`, `TBT 0 ms`, `CLS 0.015`, `SI 0.3 s`, `TTFB 40 ms`, `17` req `226.1 KB`, `0` Firebase, `canonical: 1`, `robots-txt: 1`).
  - `/blog/la-importancia-del-desayuno` (Móvil, `v1.6.0`): **100 / 100 / 100 / 100** (`FCP 0.9 s`, `LCP 1.5 s`, `TBT 0 ms`, `CLS 0`, `SI 1.0 s`, `TTFB 290 ms`, `12` req `186.1 KB`, `0` Firebase, `canonical: 1`, `robots-txt: 1`).
  - Resto de rutas (`/blog`, `/servicios`, `/servicios/asesoramiento`, `/contacto`, `v1.4.1`): **100 / 100 / 100 / 100** (`TBT 0 ms`, `0` fallos a11y).
- **Portal `/login`, seguridad e interactividad móvil (`v1.7.0` verificado en vivo el `2027-01-01`):** `d56a4cf` desplegado automáticamente en `build_outcome: success` (`HOME_ISOLATION_HITS=0` en `/` y `LOGIN_PRELOAD_HITS=0` en `/login` re-confirmados el `2027-01-01`). Tras publicar `firestore.rules` en Firebase Console (`blog-nutricion`) y validar `6` simulaciones en *Rules Playground* (`anon get` `DENY`, `pacientes` `DENY`, `owner get`/`create` `ALLOW`, `create` con `updatedAt` `DENY`, `cross-UID update` `DENY`), se verificó en producción (`https://nutrition-blog.adevdam.workers.dev/login`) el flujo completo de `v1.7.0` en escritorio (`1280×800`) y móvil (`375×812` con `overflowHorizontal: false`): botón `EXPORTAR CSV` deshabilitado sin datos, creación en `2` semanas ISO (`2 sem.`), flujo `Editar` → `CANCELAR EDICIÓN` → `ACTUALIZAR CHECK-IN` (`74.8` → `74.2 kg`, nota `=SUM(1,1) actualizado, ok`), persistencia tras recarga en Cloud Firestore (`$0.00`), enlace WhatsApp actualizado, descarga real de `checkins-nutricional-coach-2027-01-01.csv` con bytes BOM UTF-8 y payload neutralizado (`"'=SUM(1,1) actualizado, ok"`), limpieza final (`0` check-ins residuales) y `0` errores de consola/HTTP.

---

## Acciones pendientes para mañana (capa gratuita y opcionales futuros)

1. **TODO 1 — Seguimiento pasivo de Google Search Console (indexación orgánica):** ambas cuentas Google ya están verificadas como propietarias (`2026-12-19`); comprobar periódicamente en una sola ronda de `ego-browser` (**Sitemaps**, **Indexación → Páginas** y **Estadísticas de rastreo**, usando `timeout: 45000` en `page.goto`) si `/sitemap.xml` pasó de `No se ha podido obtener` (re-confirmado el `2027-01-01` con `/sitemap.xml` y `/robots.txt` en `HTTP 200` y `0` páginas descubiertas, sin reintentar `SOLICITAR INDEXACIÓN`) a `Correcto` (`19` páginas descubiertas).
2. **TODO 2 — Re-check Lighthouse `v1.7.0` (mantenimiento opcional):** si se desea actualizar el sello de `v1.6.0` (`2026-12-30`) tras publicar `v1.7.0` en `main`, re-ejecutar Lighthouse CLI `13.9.1` en serie sobre `/` y `/blog/la-importancia-del-desayuno` (el bundle público no cambió respecto a `v1.6.0`).
3. **TODO 3 — Mejoras opcionales de contenido e identidad (bajo demanda):**
   - **Contenido SEO / Blog (`v1.7.1`):** publicar nuevos artículos Markdown en `src/content/blog/` (respetando esquema Zod en `src/content.config.ts` y URL limpia `images.pexels.com` sin query string).
   - **Dominio propio (si se decide adquirir más adelante):** `nutricionalcoach.com` no está registrado actualmente (`cf intel whois get` → `found: false`) y el registro `.com` es de pago anual; si algún día se adquiere un dominio propio, bastará con crear la zona DNS gratuita en Cloudflare, añadirlo en *Custom Domains* + `cloudflare.config.ts` (`domains`), actualizar `DEFAULT_SITE_URL` en `src/lib/site.js` + `public/robots.txt` y registrarlo en *Authorized domains* de Firebase Console (lo que además acelera el rastreo orgánico frente a `workers.dev`).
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
