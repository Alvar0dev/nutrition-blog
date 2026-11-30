# Plan de Continuación — Nutricional Coach (Fase 2)

Guía operativa autocontenida para retomar el proyecto sin volver a analizar ni reprocesar el plan. Con el portal de clientes `/login` validado en vivo (`v1.3.1`) y los enlaces sociales placeholder eliminados (`v1.3.2`), solo resta **1 unidad de trabajo** para cerrar la Fase 2 y publicar **`v1.4.0`** en producción.

---

## Arranque rápido para la próxima sesión

1. Comprobar estado local: `git status --short` y `git log -n 3 --oneline`.
2. Tener a mano el acceso al panel de **Cloudflare Pages** (o credenciales de CLI) y las 6 claves `PUBLIC_FIREBASE_*` de `.env` local para ejecutar el **TODO 1** (y acceso DNS de `nutricionalcoach.com` si ya se va a enlazar dominio propio).
3. Ejecutar el despliegue, validar cabeceras CDN, `/login` y Lighthouse en producción real, actualizar los documentos indicados en el **Mapa documental** y cerrar **`v1.4.0`** en 1 commit atómico.

---

## Estado actual verificado (`v1.3.2`)

| Módulo | Versión / Estado | Evidencia principal |
|---|---|---|
| Blog interno (Astro Content Layer API, 9 artículos, sitemap 19 URLs) | Completado (`v1.2.0`) | `src/content.config.ts`, `src/pages/blog/[slug].astro`, `src/pages/sitemap.xml.js` |
| Cabeceras HTTP de caché inmutable multi-CDN y runtime de build | Completado (`v1.2.1` + prep Cloudflare Pages) | `public/_headers` (`/*` + `! Cache-Control` para rutas limpias), `.node-version` (`22.23.4`), `vercel.json` |
| Auditoría visual/accesibilidad QA (7 hallazgos + página 404) | Completado (`v1.2.2`) | `src/pages/404.astro`, `docs/QA_AUDIT.md` |
| Portal de clientes Firebase Auth en `/login` + cierre operativo en vivo | Completado (`v1.3.1`) | `src/components/AuthIsland.jsx`, `src/lib/authHelpers.js`, `tests/auth.test.js` (`4/4`), 0 KB Firebase en 20 rutas públicas |
| Identidad y redes oficiales (Paso 1) | Completado (`v1.3.2`) | Eliminados placeholders de Instagram/LinkedIn en `src/components/Footer.astro`; paridad 1:1 con WhatsApp en `sameAs` (`src/components/BaseHead.astro`) |
| **TODO 1 — Despliegue en Cloudflare Pages y validación en vivo (Paso 4.2)** | **Pendiente (`v1.4.0`)** | Elegido **Cloudflare Pages (gratis)** y repo listo en `origin/main`; falta conectar proyecto en dashboard, cargar env vars, autorizar dominio en Firebase y validar en vivo (`nutricionalcoach.com` aún sin DNS) |

---

## Unidad pendiente para cerrar Fase 2

### TODO 1 — Despliegue en Cloudflare Pages y Dominio (Paso 4.2 → `v1.4.0`)

- **Plataforma elegida:** **Cloudflare Pages (plan gratuito)** (`public/_headers` y `.node-version` `22.23.4` ya preparados en el repo).
- **Estado comprobado:** ni `nutrition-blog.pages.dev` ni `nutricionalcoach.com` resuelven todavía y no hay CLI de Cloudflare (`cf` o `wrangler`) instalada en local; la primera publicación y validación se hará sobre `<proyecto>.pages.dev` hasta enlazar el dominio propio.
- **Entrada requerida:** conexión del repositorio desde [Cloudflare Dashboard](https://dash.cloudflare.com/) (recomendado para CI/CD automático en cada `git push`; o bien instalación opcional de `cf` / `wrangler` en local si se prefiere publicar por terminal) y acceso DNS a `nutricionalcoach.com` cuando se enlace el dominio propio.
- **Nota técnica previa:** `astro.config.mjs` define `site: 'https://nutricionalcoach.com'`, `public/robots.txt` declara `Disallow: /login` + `Sitemap`, y `src/pages/sitemap.xml.js` genera las 19 URLs canónicas automáticamente.
- **Pasos de ejecución:**
  1. En Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**, conectar `Alvar0dev/nutrition-blog` (rama `main`, comando de build `npm run build`, directorio de salida `dist`).
  2. En **Settings → Environment variables** (Production y Preview), cargar las 6 variables `PUBLIC_FIREBASE_*` copiando sus valores desde `.env` local. *(Si se añaden después del primer build, ejecutar **Retry deployment** para que Vite las incruste en `/login`).*
  3. Añadir en **Firebase Console → Authentication → Settings → Authorized domains** el subdominio asignado `<proyecto>.pages.dev` (y `nutricionalcoach.com` + `www.nutricionalcoach.com` cuando se configure el dominio).
  4. *(Cuando esté disponible el dominio)* Configurar DNS (`CNAME` para `www.nutricionalcoach.com` y `A` / aplanamiento CNAME para raíz) y verificar redirección HTTPS + HTTP/3.
- **Verificación obligatoria en producción real (`curl -sSI` sobre `<url>`):**
  - Rutas limpias (`/`, `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios`) → cabecera única `Cache-Control: public, max-age=0, must-revalidate` (sin concatenación).
  - Activo con hash `/_astro/<archivo>` → HTTP `200` y cabecera única `Cache-Control: public, max-age=31536000, immutable`.
  - `/sitemap.xml` → HTTP `200` y `Cache-Control: public, max-age=3600, must-revalidate` (19 URLs).
  - `/robots.txt` → HTTP `200`; `/_headers` → HTTP `404` (no expuesto); ruta inexistente (`/ruta-inexistente`) → HTTP `404` con plantilla corporativa.
  - Flujo real en `/login` (Email/Contraseña + Google) y auditoría **Lighthouse** sobre la URL pública (`/`, `/blog`, `/servicios`, `/contacto`).
- **Documentación a actualizar al cerrar esta unidad:** `plan.md`, `docs/PLAN_FASE_2_EJECUCION.md`, `docs/POST_PRODUCTION_ROADMAP.md`, `docs/PERFORMANCE_AUDIT.md`, `docs/ADR-001-migracion-arquitectura-islas.md`, `README.md`, `CHANGELOG.md` (`[1.4.0]`), `package.json` y `package-lock.json` (`1.4.0`).
- **Commit propuesto:** `docs(deploy): record production rollout, live Lighthouse audit, and close Phase 2`

---

## Mejoras opcionales futuras (fuera de Fase 2)

- **Redes sociales adicionales:** si más adelante se publican perfiles oficiales de Instagram o LinkedIn, añadirlos en `src/components/Footer.astro` (junto al enlace de WhatsApp con `aria-label` descriptivos y `rel="noopener noreferrer"`) y en el array `sameAs` de `src/components/BaseHead.astro`, validando el JSON-LD resultante en `https://validator.schema.org/`.

---

## Mapa de actualización documental (sin duplicación)

Cada documento tiene una única responsabilidad para evitar copias desincronizadas del backlog:

| Archivo | Rol único | Cuándo se actualiza |
|---|---|---|
| `plan.md` *(este archivo)* | Hoja de ejecución rápida para retomar sesiones | Al cerrar **TODO 1** (`v1.4.0`) |
| `docs/PLAN_FASE_2_EJECUCION.md` | Fuente única de verdad del checklist, dificultades y justificación de Fase 2 | Al cerrar **TODO 1** (`v1.4.0`) |
| `docs/POST_PRODUCTION_ROADMAP.md` | Resumen ejecutivo de estado y decisiones de producto | Al cerrar **TODO 1** (`v1.4.0`) |
| `CHANGELOG.md` + `package.json` / `package-lock.json` | Historial de versiones (SemVer) | En **`1.4.0`** |
| `docs/PERFORMANCE_AUDIT.md` | Métricas verificadas de Lighthouse y caché CDN | En **`v1.4.0`** (datos reales de producción) |
| `docs/ADR-001-migracion-arquitectura-islas.md` | Decisiones arquitectónicas duraderas | En **`v1.4.0`** (CDN definitiva y métricas finales) |
| `README.md` | Portada pública y guía rápida del repositorio | En **`v1.4.0`** (URL pública de producción y métricas finales) |
| `docs/QA_AUDIT.md` y `docs/FIREBASE_TUTORIAL.md` | Registro histórico de QA (`v1.2.2`) y guía reutilizable de Firebase | No se tocan salvo hallazgo nuevo en producción |

---

## Checklist obligatorio antes de cada commit y push

- [ ] `.env` ignorado por Git (`git check-ignore -v .env` y ausente en `git status`).
- [ ] `git diff` sin claves reales de Firebase, contraseñas ni correos privados de prueba.
- [ ] `npm test`, `npm run lint` y `npm run build` ejecutados y en verde tras la última edición.
- [ ] Mensaje en formato Conventional Commits sin líneas de atribución automática.
- [ ] Este archivo (`plan.md`) y `docs/PLAN_FASE_2_EJECUCION.md` actualizados al cerrar la unidad.
