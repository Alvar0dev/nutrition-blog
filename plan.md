# Plan de Continuación — Nutricional Coach (`v1.4.3`)

Guía operativa autocontenida del estado actual del proyecto. Por decisión de producto se mantiene la operación completa a **coste `0 €/mes`** sobre **Cloudflare Workers Static Assets** (`https://nutrition-blog.adevdam.workers.dev`, con peticiones a activos estáticos gratis e ilimitadas) y **Firebase Spark** (`0 €/mes`), con **Google Search Console** verificado (`v1.4.3`), SEO canónico alineado 1:1 (`v1.4.2`), contraste WCAG 2.1 AA al `100/100` (`v1.4.1`) y las cuatro categorías de **Lighthouse en 100/100**.

---

## Estado actual verificado (`v1.4.3`)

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
| Alta en Google Search Console (**TODO 1B**) | **Completado (`v1.4.3` + diagnóstico `2026-12-09`)** | `GOOGLE_SITE_VERIFICATION` en `src/lib/site.js` (`tests/site.test.js`, total `8/8`) y `<meta name="google-site-verification">` solo en `/`; propiedad verificada automáticamente en Search Console, *Prueba en tiempo real* en `/` en verde (`La URL está disponible para Google`), `19/19` `<loc>` en `HTTP 200` con `Googlebot`, y `/sitemap.xml` enviado el `2026-12-07` (solicitud de indexación pausada en `reCAPTCHA`) |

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
  - `/` (`v1.4.3`, Version ID `8abb99c8-f494-4bb7-a949-4213bfb2c6e3`) → incluye `<meta name="google-site-verification" ...>` (`1` coincidencia en `/` y `0` en `/login`); propiedad verificada automáticamente en **Google Search Console** y *Prueba en tiempo real* (`2026-12-09`) en verde (`La URL está disponible para Google` / *La página se puede indexar*), mientras `/sitemap.xml` enviado el `2026-12-07` seguía el `2026-12-09` en estado inicial `No se ha podido obtener` y *Solicitar indexación* quedó detenido en desafío humano `reCAPTCHA`.
  - `/_headers` → HTTP `404` (no expuesto); `/ruta-inexistente` → HTTP `404` con plantilla corporativa `404.html`.
- **Lighthouse en vivo (`v1.4.2` SEO + línea base `v1.4.1`; `v1.4.3` solo añade 1 etiqueta `<meta>` en `/`):**
  - `/` (Móvil, `v1.4.2`): **100 / 100 / 100 / 100** (`canonical: 1`, `robots-txt: 1`, `FCP 0.9 s`, `LCP 1.2 s`, `TBT 0 ms`, `CLS 0.017`).
  - `/blog/la-importancia-del-desayuno` (Móvil, `v1.4.2`): **100 / 100 / 100 / 100** (`canonical: 1`, `robots-txt: 1`, `FCP 0.9 s`, `LCP 1.4 s`, `TBT 0 ms`, `CLS 0.005`).
  - `/` (Escritorio), `/blog`, `/servicios`, `/servicios/asesoramiento` y `/contacto` (`v1.4.1`): **100 / 100 / 100 / 100** (`TBT 0 ms`, `0` fallos a11y).
- **Portal `/login` e interactividad móvil:** `AuthIsland` hidrata con `0` errores de consola (Email/Contraseña + Google OAuth verificados en vivo), la portada mantiene `0` referencias a Firebase y el menú desplegable móvil (`375×812`) funciona con `0` errores de consola.

---

## Acciones pendientes (capa gratuita y opcionales futuros)

1. **TODO 1B (cierre en Google Search Console) — Completar *Solicitar indexación* y comprobar `/sitemap.xml`:**
   - *Estado (`2026-12-09`):* `Prueba en tiempo real` sobre `/` pasó sin bloqueos ni errores XML en `19/19` `<loc>`, pero `Solicitar indexación` exige superar manualmente el desafío **`reCAPTCHA`** abierto en Search Console.
   - *Pasos para mañana:* completar el `reCAPTCHA` de *Solicitar indexación* en `/`, ejecutar *Probar URL publicada* + reenviar `/sitemap.xml` en **Google Search Console → Sitemaps** y confirmar la transición de `No se ha podido obtener` a `Correcto` (`19` páginas descubiertas).
2. **TODO 1A — CI/CD automático en capa gratuita (Cloudflare Workers Builds, `3,000` min/mes gratis — bloqueado por autorización manual):**
   - *Por qué sigue pendiente (`2026-12-09`):* `npx cf builds workers get` sigue devolviendo `404 [12040]`, `cf builds tokens list` está en `0`, `cf builds limits get` confirma `has_reached_build_minutes_limit: false` (`3,000` min/mes hasta `2026-12-31`), y `cf builds repos connections replace` falla con `404 [8000008]` porque requiere autorizar primero la **GitHub App de Cloudflare Workers & Pages** desde navegador (`dash.cloudflare.com/login` presenta desafío Turnstile y `gh auth status` local está vencido).
   - *Pasos para completarlo:* entrar en **Cloudflare Dashboard → Workers & Pages → `nutrition-blog` → Settings → Builds → Connect → GitHub**, autorizar la app sobre `Alvar0dev/nutrition-blog` (rama `main`), configurar **Build command** `npm run build`, **Deploy command** `npx cf deploy ./dist` (Node `22.23.4` leído desde `.node-version`) y cargar las 6 variables `PUBLIC_FIREBASE_*` de `.env` como variables de build; tras el primer `git push`, comprobar con `npx cf builds workers get` y validar `/login` en vivo. *(Alternativa con tradeoffs: GitHub Actions con `.github/workflows/deploy.yml` usando `npx cf build` + `npx cf deploy --prebuilt --mode production`, aunque exige crear API token y cargar 8 secretos en GitHub.)*
3. **TODO 2 — Mejoras opcionales futuras:**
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
