# Plan de Continuación — Nutricional Coach (Fase 2 Completada — `v1.4.0`)

Guía operativa autocontenida del estado actual del proyecto. Con el despliegue en producción real sobre **Cloudflare Workers Static Assets** (`https://nutrition-blog.adevdam.workers.dev`), las cabeceras HTTP edge, el portal `/login` y las auditorías **Lighthouse** verificados en vivo, la **Fase 2 queda completada en `v1.4.0`**.

---

## Estado actual verificado (`v1.4.0`)

| Módulo | Versión / Estado | Evidencia principal |
|---|---|---|
| Blog interno (Astro Content Layer API, 9 artículos, sitemap 19 URLs) | Completado (`v1.2.0`) | `src/content.config.ts`, `src/pages/blog/[slug].astro`, `src/pages/sitemap.xml.js` |
| Cabeceras HTTP de caché inmutable multi-CDN y runtime de build | Completado (`v1.2.1` + `v1.4.0`) | `public/_headers` (`/*` + `! Cache-Control` para rutas limpias), `.node-version` (`22.23.4`), `vercel.json`, `cloudflare.config.ts` |
| Auditoría visual/accesibilidad QA (7 hallazgos + página 404) | Completado (`v1.2.2`) | `src/pages/404.astro`, `docs/QA_AUDIT.md` |
| Portal de clientes Firebase Auth en `/login` + cierre operativo en vivo | Completado (`v1.3.1`) | `src/components/AuthIsland.jsx`, `src/lib/authHelpers.js`, `tests/auth.test.js` (`4/4`), 0 KB Firebase en 20 rutas públicas |
| Identidad y redes oficiales (Paso 1) | Completado (`v1.3.2`) | Eliminados placeholders de Instagram/LinkedIn en `src/components/Footer.astro`; paridad 1:1 con WhatsApp en `sameAs` (`src/components/BaseHead.astro`) |
| Despliegue en Cloudflare Workers Static Assets y validación en vivo (Paso 4.2) | **Completado (`v1.4.0`)** | Publicado en `https://nutrition-blog.adevdam.workers.dev` (`cloudflare.config.ts`, `cf deploy ./dist`, `0.00 KiB` Worker JS, 94 activos, HTTP/3, `CF-Cache-Status: HIT`, Lighthouse 100/100 Performance/BP/SEO) |

---

## Verificación en producción real (`https://nutrition-blog.adevdam.workers.dev`)

- **Arquitectura edge:** despliegue estático puro (*assets-only Worker*, `0.00 KiB` de código Worker, `94` activos subidos) configurado en `cloudflare.config.ts` con `htmlHandling: 'drop-trailing-slash'` y `notFoundHandling: '404-page'`, ejecutable con `npm run deploy` (`npm run build && cf deploy ./dist`).
- **Cabeceras HTTP y enrutamiento edge (`curl -sSI`):**
  - `/`, `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios`, `/contacto`, `/login` → HTTP `200`, `Cache-Control: public, max-age=0, must-revalidate`, `alt-svc: h3=":443"; ma=86400`.
  - `/blog/` → HTTP `307` hacia `/blog` (URL canónica sin barra final).
  - `/_astro/*` (`Layout.*.css`, `Navbar.*.js`) → HTTP `200`, cabecera única `Cache-Control: public, max-age=31536000, immutable` y `CF-Cache-Status: HIT`.
  - `/sitemap.xml` → HTTP `200`, `Content-Type: application/xml`, `Cache-Control: public, max-age=3600, must-revalidate`, `19` URLs canónicas.
  - `/robots.txt` → HTTP `200` (`Disallow: /login` + `Sitemap`).
  - `/_headers` → HTTP `404` (no expuesto); `/ruta-inexistente` → HTTP `404` con plantilla corporativa `404.html`.
- **Lighthouse en vivo (Chrome Headless sobre la URL de producción):**
  - `/` (Móvil): Performance **100**, Accessibility **100**, Best Practices **100**, SEO **100** (`FCP 1.0 s`, `LCP 1.4 s`, `TBT 0 ms`, `CLS 0.017`, `TTFB 40 ms`).
  - `/` (Escritorio): Performance **100**, Accessibility **95**, Best Practices **100**, SEO **100** (`FCP 0.2 s`, `LCP 0.3 s`, `TBT 0 ms`, `CLS 0.016`, `TTFB 40 ms`).
  - `/blog` (Móvil): Performance **100**, Accessibility **96**, Best Practices **100**, SEO **100** (`FCP 0.8 s`, `LCP 1.5 s`, `TBT 0 ms`, `CLS 0.002`, `TTFB 50 ms`).
  - `/servicios` (Móvil): Performance **100**, Accessibility **100**, Best Practices **100**, SEO **100** (`FCP 0.8 s`, `LCP 1.4 s`, `TBT 0 ms`, `CLS 0.003`, `TTFB 50 ms`).
  - `/contacto` (Móvil): Performance **100**, Accessibility **100**, Best Practices **100**, SEO **100** (`FCP 0.8 s`, `LCP 1.4 s`, `TBT 0 ms`, `CLS 0.006`, `TTFB 50 ms`).
- **Portal `/login` en vivo:** `AuthIsland` hidrata con `0` errores de consola y la portada mantiene `0` referencias a Firebase. Tanto el acceso por correo/contraseña (`auth/invalid-credential` mapeado al español) como **Continuar con Google** (popup OAuth redirigiendo a `accounts.google.com/v3/signin/accountchooser` con `prompt=select_account` y `0` errores de consola tras añadir `nutrition-blog.adevdam.workers.dev` en *Authorized domains* de Firebase Console, cambio efectivo al instante sin redespliegue vía `getProjectConfig`) están verificados en producción real.

---

## Acciones pendientes (Fase 3 y operación de dominio)

1. **TODO 1 — Pulido de contraste WCAG a `100/100` (`v1.4.1`, ejecutable en local + `npm run deploy`):**
   - *Causa raíz verificada:* `primary` (`#8B0000`) sobre fondo claro `#FFFFFF` tiene **`10.01:1`** (AAA), pero como texto sobre `secondary` (`#111111`) cae a **`1.89:1`** (WCAG 2.1 AA exige `>= 4.5:1`).
   - *Plan técnico:* mantener `primary: '#8B0000'` intacto en fondos claros y botones (`bg-primary text-accent` = `10.01:1`), añadir un token semántico en `tailwind.config.js` para texto rojo sobre fondo oscuro (`#EF4444` = `5.02:1` AA o `#F87171` = `6.83:1` AA+) y aplicarlo solo en elementos sobre `bg-secondary`: `src/components/Navbar.jsx` (activo/hover desktop y menú móvil abierto), `src/pages/blog/index.astro` (*Leer más*), `src/components/Footer.astro` (`hover`) y `src/components/ServiceCard.astro` (`isDark`), revisando también el fondo real de `/servicios/*.astro`. Luego validar build, `npm run deploy` y Lighthouse móvil + escritorio hasta `100/100/100/100`.
2. **TODO 2 — Enlazar dominio propio `nutricionalcoach.com` (`v1.5.0`, cuando el DNS esté disponible):**
   - Configurar `nutricionalcoach.com` y `www.nutricionalcoach.com` como *Custom Domains* del Worker `nutrition-blog` en Cloudflare (y `domains` en `cloudflare.config.ts`), verificar redirección HTTPS/HTTP/3, añadir ambos dominios en *Authorized domains* de Firebase Console y registrar el sitemap en Google Search Console.
3. **TODO 3 — Mejoras opcionales futuras:**
   - Conectar **Cloudflare Workers Builds** a `Alvar0dev/nutrition-blog` para despliegues automáticos en cada `git push` (cargando las 6 variables `PUBLIC_FIREBASE_*`).
   - Si más adelante se publican perfiles oficiales de Instagram o LinkedIn, añadirlos en `src/components/Footer.astro` y en `sameAs` de `src/components/BaseHead.astro`, validando el JSON-LD en `https://validator.schema.org/`.

---

## Mapa documental (sin duplicación)

| Archivo | Rol único |
|---|---|
| `plan.md` *(este archivo)* | Hoja ejecutiva de estado verificado y próximos pasos operativos |
| `docs/PLAN_FASE_2_EJECUCION.md` | Fuente única de verdad del checklist, dificultades y justificación de Fase 2 |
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
- [ ] `plan.md` y `docs/PLAN_FASE_2_EJECUCION.md` sincronizados con el estado real.
