# Plan de Continuación — Nutricional Coach (Fase 2)

Guía operativa autocontenida para retomar el proyecto sin volver a analizar ni reprocesar el plan. Con el portal de clientes `/login` validado en vivo y consolidado en **`v1.3.1`**, solo restan **2 unidades de trabajo** para cerrar la Fase 2 y publicar **`v1.4.0`** en producción.

---

## Arranque rápido para la próxima sesión

1. Comprobar estado local: `git status --short` y `git log -n 3 --oneline`.
2. Elegir la siguiente unidad abierta en este archivo (**TODO 1** o **TODO 2**) y reunir únicamente el dato externo indicado en **Entrada requerida**.
3. Ejecutar los cambios, correr las verificaciones (`npm test`, `npm run lint`, `npm run build` y comprobaciones específicas de la unidad), actualizar los documentos indicados en el **Mapa documental** y hacer 1 commit atómico por unidad.

---

## Estado actual verificado (`v1.3.1`)

| Módulo | Versión / Estado | Evidencia principal |
|---|---|---|
| Blog interno (Astro Content Layer API, 9 artículos, sitemap 19 URLs) | Completado (`v1.2.0`) | `src/content.config.ts`, `src/pages/blog/[slug].astro`, `src/pages/sitemap.xml.js` |
| Cabeceras HTTP de caché inmutable multi-CDN | Completado (`v1.2.1`) | `public/_headers` (Cloudflare Pages) y `vercel.json` (Vercel) |
| Auditoría visual/accesibilidad QA (7 hallazgos + página 404) | Completado (`v1.2.2`) | `src/pages/404.astro`, `docs/QA_AUDIT.md` |
| Portal de clientes Firebase Auth en `/login` + cierre operativo en vivo | Completado (`v1.3.1`) | `src/components/AuthIsland.jsx`, `src/lib/authHelpers.js`, `tests/auth.test.js` (`4/4`), 0 KB Firebase en 20 rutas públicas |
| **TODO 1 — Identidad y redes oficiales (Paso 1)** | **Pendiente (`v1.3.2`)** | Esperando URLs definitivas de Instagram y LinkedIn |
| **TODO 2 — Despliegue en producción y dominio (Paso 4.2)** | **Pendiente (`v1.4.0`)** | Esperando elección de CDN (Cloudflare Pages o Vercel) y DNS de `nutricionalcoach.com` |

---

## Unidades pendientes para cerrar Fase 2

### TODO 1 — Identidad y Perfiles Sociales Oficiales (Paso 1 → `v1.3.2`)

- **Entrada requerida:** URLs definitivas de **Instagram** y **LinkedIn** de Álvaro Aguilar *(WhatsApp `https://wa.me/34655397061` ya está activo)*.
- **Archivos de código a modificar:**
  1. `src/components/Footer.astro` (líneas 81–98): reemplazar `https://www.instagram.com/` y `https://www.linkedin.com/` por las URLs oficiales y usar `aria-label` descriptivos (`"Seguir a Álvaro Aguilar en Instagram"` y `"Visitar el perfil de LinkedIn de Álvaro Aguilar"`), manteniendo `target="_blank" rel="noopener noreferrer"`.
  2. `src/components/BaseHead.astro` (línea 39): ampliar el array `sameAs` del objeto `HealthAndBeautyBusiness` para incluir WhatsApp, Instagram y LinkedIn.
- **Verificación obligatoria:**
  - `npm test` (`4/4`), `npm run lint` (`0` errores) y `npm run build` (`21` páginas).
  - Confirmar los enlaces y el bloque JSON-LD compilados en `dist/index.html`.
  - Validar el JSON-LD resultante en `https://validator.schema.org/` y confirmar que ambas URLs abren sin error 404.
- **Documentación a actualizar en esta unidad:** `docs/PLAN_FASE_2_EJECUCION.md`, `docs/POST_PRODUCTION_ROADMAP.md`, `CHANGELOG.md` (`[1.3.2]`), `package.json` y `package-lock.json` (`1.3.2`).
- **Commit propuesto:** `feat(seo): connect official social profiles in Footer and Schema.org`

---

### TODO 2 — Despliegue en Producción y Dominio (Paso 4.2 → `v1.4.0`)

- **Entrada requerida:** elección de plataforma (**Cloudflare Pages** recomendado por baja latencia en España/Europa y soporte directo de `public/_headers` → `dist/_headers`; alternativa **Vercel** vía `vercel.json`) y acceso al panel DNS de `nutricionalcoach.com`.
- **Nota técnica previa:** `astro.config.mjs` ya define `site: 'https://nutricionalcoach.com'`, `public/robots.txt` declara `Disallow: /login` + `Sitemap`, y `src/pages/sitemap.xml.js` genera las 19 URLs canónicas automáticamente. No se requieren cambios de código salvo que cambie el dominio.
- **Pasos de ejecución:**
  1. Conectar el repositorio `Alvar0dev/nutrition-blog` (rama `main`, comando de build `npm run build`, directorio de salida `dist`).
  2. Cargar las 6 variables `PUBLIC_FIREBASE_*` en **Environment Variables** del proveedor de hosting y lanzar un nuevo despliegue para que Vite las incruste en el bundle de `/login`.
  3. Añadir en **Firebase Console → Authentication → Settings → Authorized domains** tanto el subdominio de preview (`*.pages.dev` o `*.vercel.app`) como `nutricionalcoach.com` y `www.nutricionalcoach.com`.
  4. Configurar registros DNS (`CNAME` para `www.nutricionalcoach.com` y registro `A` / aplanamiento CNAME para el dominio raíz) y activar HTTPS forzado + HTTP/3.
- **Verificación obligatoria en producción real:**
  - Comprobar cabeceras con `curl -I`:
    - `/_astro/*.webp` → `Cache-Control: public, max-age=31536000, immutable`
    - `/` → `Cache-Control: public, max-age=0, must-revalidate`
    - `/sitemap.xml` → `Cache-Control: public, max-age=3600, must-revalidate`
  - Verificar HTTP `200` en `/robots.txt` y `/sitemap.xml` (19 URLs en `https://nutricionalcoach.com`), HTTP `404` con plantilla corporativa en una ruta inexistente y flujo real de inicio/cierre de sesión (Email y Google) en `https://nutricionalcoach.com/login`.
  - Ejecutar **Lighthouse** en vivo sobre `https://nutricionalcoach.com` (`/`, `/blog`, `/servicios`, `/contacto`).
- **Documentación a actualizar en esta unidad:** `docs/PLAN_FASE_2_EJECUCION.md`, `docs/POST_PRODUCTION_ROADMAP.md`, `docs/PERFORMANCE_AUDIT.md`, `docs/ADR-001-migracion-arquitectura-islas.md`, `README.md`, `CHANGELOG.md` (`[1.4.0]`), `package.json` y `package-lock.json` (`1.4.0`).
- **Commit propuesto:** `docs(deploy): record production rollout, live Lighthouse audit, and close Phase 2`

---

## Mapa de actualización documental (sin duplicación)

Cada documento tiene una única responsabilidad para evitar copias desincronizadas del backlog:

| Archivo | Rol único | Cuándo se actualiza |
|---|---|---|
| `plan.md` *(este archivo)* | Hoja de ejecución rápida para retomar sesiones | Al cerrar cada TODO (marcar avance o cerrar Fase 2) |
| `docs/PLAN_FASE_2_EJECUCION.md` | Fuente única de verdad del checklist, dificultades y justificación de Fase 2 | En **TODO 1** y **TODO 2** |
| `docs/POST_PRODUCTION_ROADMAP.md` | Resumen ejecutivo de estado y decisiones de producto | En **TODO 1** y **TODO 2** |
| `CHANGELOG.md` + `package.json` / `package-lock.json` | Historial de versiones (SemVer) | En **TODO 1 (`1.3.2`)** y **TODO 2 (`1.4.0`)** |
| `docs/PERFORMANCE_AUDIT.md` | Métricas verificadas de Lighthouse y caché CDN | Solo en **TODO 2** (datos reales de producción) |
| `docs/ADR-001-migracion-arquitectura-islas.md` | Decisiones arquitectónicas duraderas | Solo en **TODO 2** (CDN definitiva y estado `v1.4.0`) |
| `README.md` | Portada pública y guía rápida del repositorio | Solo en **TODO 2** (URL pública de producción y métricas finales) |
| `docs/QA_AUDIT.md` y `docs/FIREBASE_TUTORIAL.md` | Registro histórico de QA (`v1.2.2`) y guía reutilizable de Firebase | No se tocan salvo hallazgo nuevo en producción |

---

## Checklist obligatorio antes de cada commit y push

- [ ] `.env` ignorado por Git (`git check-ignore -v .env` y ausente en `git status`).
- [ ] `git diff` sin claves reales de Firebase, contraseñas ni correos privados de prueba.
- [ ] `npm test`, `npm run lint` y `npm run build` ejecutados y en verde tras la última edición.
- [ ] Mensaje en formato Conventional Commits sin líneas de atribución automática.
- [ ] Este archivo (`plan.md`) y `docs/PLAN_FASE_2_EJECUCION.md` actualizados al cerrar la unidad.
