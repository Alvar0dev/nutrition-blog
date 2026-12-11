# Plan de Continuación — Nutricional Coach (`v1.4.4`)

Guía operativa autocontenida del estado actual del proyecto. Por decisión de producto se mantiene la operación completa a **coste `0 €/mes`** sobre **Cloudflare Workers Static Assets** (`https://nutrition-blog.adevdam.workers.dev`, con peticiones a activos estáticos gratis e ilimitadas) y **Firebase Spark** (`0 €/mes`), con **Google Search Console** multi-cuenta listo en portada (`v1.4.4`), SEO canónico alineado 1:1 (`v1.4.2`), contraste WCAG 2.1 AA al `100/100` (`v1.4.1`) y las cuatro categorías de **Lighthouse en 100/100**.

---

## Estado actual verificado (`v1.4.4`)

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
| Alta en Google Search Console (**TODO 1B**) | **Verificación multi-cuenta desplegada (`v1.4.4`); pendiente de indexación manual** | `GOOGLE_SITE_VERIFICATIONS` en `src/lib/site.js` (`tests/site.test.js` `4/4`, total `8/8`) y `2` `<meta name="google-site-verification">` solo en `/`; comprobado en vivo el `2026-12-11` (`Propietario verificado`, `robots.txt` `Válidas`, `0` rastreos en `90` días, `/sitemap.xml` aún en `No se ha podido obtener`, `/` en `La URL no está en Google` listo para `SOLICITAR INDEXACIÓN` + `reCAPTCHA` y segunda cuenta opcional para `VERIFICAR`) |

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
  - `/` (`v1.4.4`, Version ID `b47a6c2c-fa6b-47f8-af0d-004983f0512c`) → incluye ambas etiquetas `<meta name="google-site-verification" ...>` (`2` coincidencias en `/` y `0` en `/login`). Revisión en vivo del `2026-12-11`: propiedad marcada como `Propietario verificado`, `robots.txt` `Válidas`, `0` solicitudes de rastreo en `90` días, `/sitemap.xml` (`Enviado: 10 dic 2026`) aún en `No se ha podido obtener` (`0` páginas descubiertas) y *Inspección de URLs* en `/` mostrando `La URL no está en Google` (`Último rastreo: N/D`) hasta completar `SOLICITAR INDEXACIÓN` + `reCAPTCHA`.
  - **Cloudflare Workers & Builds (`2026-12-11`):** `npx cf workers get nutrition-blog` confirma el servicio activo (`deployed_on: 2026-12-10`, subdominio `workers.dev` habilitado), `npx cf builds limits get` confirma `has_reached_build_minutes_limit: false` hasta `2026-12-31`, `npx cf builds tokens list` sigue en `0` y `npx cf builds workers get nutrition-blog` devuelve `404 [12040]`.
  - `/_headers` → HTTP `404` (no expuesto); `/ruta-inexistente` → HTTP `404` con plantilla corporativa `404.html`.
- **Lighthouse en vivo (`v1.4.2` SEO + línea base `v1.4.1`; `v1.4.3`–`v1.4.4` solo añaden etiquetas `<meta>` en `/`):**
  - `/` (Móvil, `v1.4.2`): **100 / 100 / 100 / 100** (`canonical: 1`, `robots-txt: 1`, `FCP 0.9 s`, `LCP 1.2 s`, `TBT 0 ms`, `CLS 0.017`).
  - `/blog/la-importancia-del-desayuno` (Móvil, `v1.4.2`): **100 / 100 / 100 / 100** (`canonical: 1`, `robots-txt: 1`, `FCP 0.9 s`, `LCP 1.4 s`, `TBT 0 ms`, `CLS 0.005`).
  - `/` (Escritorio), `/blog`, `/servicios`, `/servicios/asesoramiento` y `/contacto` (`v1.4.1`): **100 / 100 / 100 / 100** (`TBT 0 ms`, `0` fallos a11y).
- **Portal `/login` e interactividad móvil:** `AuthIsland` hidrata con `0` errores de consola (Email/Contraseña + Google OAuth verificados en vivo), la portada mantiene `0` referencias a Firebase y el menú desplegable móvil (`375×812`) funciona con `0` errores de consola.

---

## Acciones pendientes (capa gratuita y opcionales futuros)

1. **TODO 1B (cierre en Google Search Console) — Solicitar indexación en `/` (`reCAPTCHA`), verificar cuenta opcional y comprobar `/sitemap.xml`:**
   - *Estado (`2026-12-11`):* ambas etiquetas `<meta name="google-site-verification">` ya están en vivo (`v1.4.4`) y en `main`, la propiedad figura como `Propietario verificado` (`robots.txt` `Válidas`), pero `/sitemap.xml` (reenviado el `2026-12-10`) sigue en `No se ha podido obtener` y `/` sigue en `La URL no está en Google` (`0` rastreos en `90` días).
   - *Pasos en tu navegador:* pulsar **`SOLICITAR INDEXACIÓN`** sobre `/` completando el **`reCAPTCHA`** *(y **`VERIFICAR`** si se accede desde la segunda cuenta Google abierta anteriormente)*, y confirmar en **Google Search Console → Sitemaps** la transición de `No se ha podido obtener` a `Correcto` (`19` páginas descubiertas).
2. **TODO 1A — CI/CD automático en capa gratuita (Cloudflare Workers Builds, `3,000` min/mes gratis — bloqueado por login con Turnstile y GitHub App):**
   - *Estado verificado (`2026-12-11`):* `npx cf workers get nutrition-blog` confirma el Worker activo en `workers.dev`, `npx cf builds limits get` confirma `has_reached_build_minutes_limit: false` (`3,000` min/mes hasta `2026-12-31`), `npx cf builds tokens list` sigue en `0` y `npx cf builds workers get nutrition-blog` devuelve `404 [12040]` porque `https://dash.cloudflare.com/login` exige completar manualmente el desafío **Turnstile** e iniciar sesión antes de autorizar la **GitHub App de Cloudflare Workers & Pages**.
   - *Pasos para completarlo:* entrar en **Cloudflare Dashboard → Workers & Pages → `nutrition-blog` → Settings → Builds → Connect → GitHub**, autorizar la app sobre `Alvar0dev/nutrition-blog` (rama `main`), configurar **Build command** `npm run build`, **Deploy command** `npx cf deploy ./dist` (Node `22.23.4` leído desde `.node-version`) y cargar las 6 variables `PUBLIC_FIREBASE_*` de `.env` como variables de build; tras el primer `git push`, comprobar con `npx cf builds workers get nutrition-blog` y validar `/login` en vivo. *(Alternativa con tradeoffs: GitHub Actions con `.github/workflows/deploy.yml` usando `npx cf build` + `npx cf deploy --prebuilt --mode production`, aunque exige crear API token y cargar 8 secretos en GitHub.)*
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
