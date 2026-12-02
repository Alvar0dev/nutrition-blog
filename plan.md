# Plan de Continuación — Nutricional Coach (`v1.4.1`)

Guía operativa autocontenida del estado actual del proyecto. Con el despliegue en producción real sobre **Cloudflare Workers Static Assets** (`https://nutrition-blog.adevdam.workers.dev`), el portal `/login` (Email/Contraseña + Google OAuth) verificado en vivo y la auditoría **Lighthouse a 100/100 en las 4 categorías** tras el pulido WCAG 2.1 AA (`v1.4.1`), solo resta el enlace del dominio propio cuando su DNS esté disponible.

---

## Estado actual verificado (`v1.4.1`)

| Módulo | Versión / Estado | Evidencia principal |
|---|---|---|
| Blog interno (Astro Content Layer API, 9 artículos, sitemap 19 URLs) | Completado (`v1.2.0`) | `src/content.config.ts`, `src/pages/blog/[slug].astro`, `src/pages/sitemap.xml.js` |
| Cabeceras HTTP de caché inmutable multi-CDN y runtime de build | Completado (`v1.2.1` + `v1.4.0`) | `public/_headers` (`/*` + `! Cache-Control` para rutas limpias), `.node-version` (`22.23.4`), `vercel.json`, `cloudflare.config.ts` |
| Auditoría visual/accesibilidad QA (7 hallazgos + página 404) | Completado (`v1.2.2`) | `src/pages/404.astro`, `docs/QA_AUDIT.md` |
| Portal de clientes Firebase Auth en `/login` + cierre en producción | Completado (`v1.3.1` + OAuth `workers.dev`) | `src/components/AuthIsland.jsx`, `src/lib/authHelpers.js`, `tests/auth.test.js` (`4/4`), Email/Password + Google OAuth verificados en vivo, 0 KB Firebase en 20 rutas públicas |
| Identidad y redes oficiales | Completado (`v1.3.2`) | Eliminados placeholders de Instagram/LinkedIn en `src/components/Footer.astro`; paridad 1:1 con WhatsApp en `sameAs` (`src/components/BaseHead.astro`) |
| Despliegue en Cloudflare Workers Static Assets | Completado (`v1.4.0`) | Publicado en `https://nutrition-blog.adevdam.workers.dev` (`cloudflare.config.ts`, `cf deploy ./dist`, `0.00 KiB` Worker JS, 94 activos, HTTP/3, `CF-Cache-Status: HIT`) |
| Contraste WCAG 2.1 AA sobre superficies oscuras (`100/100`) | **Completado (`v1.4.1`)** | Token `'primary-light': '#F05252'` (`>= 4.84:1` en normal/active/hover oscuro) en `tailwind.config.js`, `Navbar`, `Footer`, `ServiceCard`, `/blog`, `/blog/[slug]` y `/servicios/*`; **100/100/100/100** en Lighthouse |

---

## Verificación en producción real (`https://nutrition-blog.adevdam.workers.dev`)

- **Arquitectura edge:** despliegue estático puro (*assets-only Worker*, `0.00 KiB` de código Worker, `94` activos) configurado en `cloudflare.config.ts` con `htmlHandling: 'drop-trailing-slash'` y `notFoundHandling: '404-page'`, ejecutable con `npm run deploy` (`npm run build && cf deploy ./dist`).
- **Cabeceras HTTP y enrutamiento edge (`curl -sSI`):**
  - `/`, `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios`, `/contacto`, `/login` → HTTP `200`, `Cache-Control: public, max-age=0, must-revalidate`, `alt-svc: h3=":443"; ma=86400`.
  - `/blog/` → HTTP `307` hacia `/blog` (URL canónica sin barra final).
  - `/_astro/*` (`Layout.*.css`, `Navbar.*.js`) → HTTP `200`, cabecera única `Cache-Control: public, max-age=31536000, immutable` y `CF-Cache-Status: HIT`.
  - `/sitemap.xml` → HTTP `200`, `Content-Type: application/xml`, `Cache-Control: public, max-age=3600, must-revalidate`, `19` URLs canónicas.
  - `/robots.txt` → HTTP `200` (`Disallow: /login` + `Sitemap`).
  - `/_headers` → HTTP `404` (no expuesto); `/ruta-inexistente` → HTTP `404` con plantilla corporativa `404.html`.
- **Lighthouse en vivo (`v1.4.1`, Chrome Headless secuencial):**
  - `/` (Móvil): **100 / 100 / 100 / 100** (`FCP 0.8 s`, `LCP 1.4 s`, `TBT 0 ms`, `CLS 0`).
  - `/` (Escritorio): **100 / 100 / 100 / 100** (`FCP 0.2 s`, `LCP 0.3 s`, `TBT 0 ms`, `CLS 0.016`).
  - `/blog` (Móvil): **100 / 100 / 100 / 100** (`FCP 0.8 s`, `LCP 1.1 s`, `TBT 0 ms`, `CLS 0.002`).
  - `/blog/la-importancia-del-desayuno` (Móvil): **100 / 100 / 100 / 100** (`FCP 0.8 s`, `LCP 1.7 s`, `TBT 0 ms`, `CLS 0.005`).
  - `/servicios` (Móvil): **100 / 100 / 100 / 100** (`FCP 0.8 s`, `LCP 1.2 s`, `TBT 0 ms`, `CLS 0.003`).
  - `/servicios/asesoramiento` (Móvil): **100 / 100 / 100 / 100** (`FCP 0.8 s`, `LCP 0.9 s`, `TBT 0 ms`, `CLS 0`).
  - `/contacto` (Móvil): **100 / 100 / 100 / 100** (`FCP 0.8 s`, `LCP 0.9 s`, `TBT 0 ms`, `CLS 0.003`).
- **Portal `/login` e interactividad móvil:** `AuthIsland` hidrata con `0` errores de consola (Email/Contraseña + Google OAuth verificados en vivo), la portada mantiene `0` referencias a Firebase y el menú desplegable móvil (`375×812`) funciona con `0` errores de consola.

---

## Acciones pendientes

1. **TODO 1 — Enlazar dominio propio `nutricionalcoach.com` (`v1.5.0`, cuando el DNS esté disponible):**
   - Delegar DNS en Cloudflare, configurar `nutricionalcoach.com` y `www.nutricionalcoach.com` como *Custom Domains* del Worker `nutrition-blog` (y declararlos en `domains` de `cloudflare.config.ts`).
   - Añadir ambos hostnames en **Firebase Console → Authentication → Settings → Authorized domains** *(efecto inmediato sin redeploy)*.
   - Verificar en vivo `curl.exe -sSI` (HTTPS/HTTP/3, redirección `www`, `_headers`, `/sitemap.xml` apuntando a `https://nutricionalcoach.com`), `/login`, Lighthouse y registrar el sitemap en Google Search Console.
2. **TODO 2 — Mejoras opcionales futuras:**
   - **CI/CD automático (Cloudflare Workers Builds):** conectar `Alvar0dev/nutrition-blog` (`main`, build `npm run build`, deploy `npx cf deploy ./dist`, Node `>= 22.23.0`) cargando las 6 variables `PUBLIC_FIREBASE_*` como build vars.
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
