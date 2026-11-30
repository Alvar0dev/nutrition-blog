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
- **Portal `/login` en vivo:** `AuthIsland` hidrata con `0` errores de consola y la portada mantiene `0` referencias a Firebase. El acceso por correo/contraseña completa el intercambio real con Firebase (`auth/invalid-credential` mapeado al español) y Google OAuth muestra limpiamente `auth/unauthorized-domain` hasta registrar el subdominio en Firebase Console.

---

## Acciones operativas pendientes en consola (fuera de código) y mejoras opcionales (Fase 3)

1. **Autorizar dominio en Firebase Console (requerido para Google OAuth en producción):**
   - Ir a **Firebase Console → Authentication → Settings → Authorized domains** y añadir `nutrition-blog.adevdam.workers.dev` (no requiere redespliegue).
2. **Enlazar dominio propio `nutricionalcoach.com` (cuando el DNS esté disponible):**
   - Configurar `nutricionalcoach.com` y `www.nutricionalcoach.com` como *Custom Domains* del Worker `nutrition-blog` en Cloudflare, verificar redirección HTTPS/HTTP/3 y añadir ambos dominios en *Authorized domains* de Firebase Console.
3. **Pulido opcional de contraste WCAG (Fase 3):**
   - Ajustar el contraste de `text-primary` en el enlace activo del `Navbar` en escritorio (`a11y 95` en `/` desktop) y en el enlace *Leer más* de `/blog` (`a11y 96` en `/blog` mobile) para alcanzar `100/100` en accesibilidad en todas las vistas y factores de forma.
4. **Redes sociales adicionales (opcional):**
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
