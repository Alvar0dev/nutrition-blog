# Nutricional Coach — Plataforma Web (Astro Islands)

Sitio web corporativo y blog de divulgación de **Nutricional Coach (Álvaro Aguilar)**, construido sobre **Astro 7**, **React 18** (arquitectura de islas) y **Tailwind CSS 3**, desplegado en producción sobre **Cloudflare Workers Static Assets** ([https://nutrition-blog.adevdam.workers.dev](https://nutrition-blog.adevdam.workers.dev)). Diseñado para ofrecer carga instantánea (cero JavaScript por defecto en vistas de contenido), SEO técnico completo en español y **100/100 en Lighthouse (Performance, Accessibility, Best Practices y SEO)** en móvil y escritorio.

---

## Ruta rápida (Quick Start)

1. **Instalar dependencias:**
   ```bash
   npm install
   ```
2. **Levantar entorno de desarrollo (`http://localhost:4321`):**
   ```bash
   npm run dev
   ```
3. **Generar y previsualizar el build estático de producción:**
   ```bash
   npm run build
   npm run preview
   ```
4. **Ejecutar pruebas unitarias y linter:**
   ```bash
   npm test
   npm run lint
   ```
5. **Publicar en producción (Cloudflare Workers Static Assets):**
   Cada `git push` a `main` dispara automáticamente el build y despliegue en **Cloudflare Workers Builds** (`npm run build` + `npx cf deploy ./dist`, y previews por rama con `npx cf previews deploy ./dist`, usando las variables `PUBLIC_FIREBASE_*` del entorno de build). Para despliegues manuales desde local:
   ```bash
   npx cf auth login
   npm run deploy
   ```
6. **Configurar variables de Firebase Auth (necesarias para el portal `/login`):**
   Copiar `.env.example` a `.env` y rellenar las claves `PUBLIC_FIREBASE_*` siguiendo la guía paso a paso en [`docs/FIREBASE_TUTORIAL.md`](docs/FIREBASE_TUTORIAL.md).

---

## Arquitectura y Decisiones Técnicas

| Área | Implementación | Referencia |
|---|---|---|
| **Renderizado** | Generación estática (SSG) con **Arquitectura de Islas**. El HTML se entrega pre-renderizado y solo se hidratan los componentes con estado o interactividad. | [`docs/ADR-001-migracion-arquitectura-islas.md`](docs/ADR-001-migracion-arquitectura-islas.md) |
| **Enrutamiento y Contenidos** | Enrutamiento nativo basado en archivos bajo `src/pages/` y artículos gestionados con **Astro Content Layer API** (`src/content.config.ts` + Markdown tipado con Zod). | `src/pages/`, `src/content/blog/` |
| **Imágenes (`astro:assets`)** | Todas las imágenes locales y remotas (`images.pexels.com`) se redimensionan y codifican a **WebP** en tiempo de compilación con `width` y `height` explícitos (CLS ≈ 0). | [`docs/PERFORMANCE_AUDIT.md`](docs/PERFORMANCE_AUDIT.md) |
| **Tipografías locales** | `Poppins` (`400`, `600`, `700`) y `Permanent Marker` auto-hospedadas mediante `@fontsource` en `/_astro/*.woff2` (`font-display: swap`), con cero peticiones externas a Google Fonts. | [`src/styles/global.css`](src/styles/global.css) |
| **SEO y Datos Estructurados** | `<html lang="es">`, URLs canónicas, Open Graph (`es_ES`), Twitter Cards, Schema.org JSON-LD (`HealthAndBeautyBusiness` + `Person`), `sitemap.xml` dinámico y `robots.txt`. | [`src/components/BaseHead.astro`](src/components/BaseHead.astro) |
| **Portal Clientes (Auth + Firestore)** | Isla `AuthIsland.jsx` (`client:load`) con Auth + `ClientPortal.jsx` y `WeightEvolutionChart.jsx` (`React.lazy` + gráfico SVG sin dependencias + racha semanal ISO + edición de check-ins + exportación CSV segura + Firestore Spark bajo demanda) aislada en `/login` (`noindex`), manteniendo `AuthPlaceholder.jsx` (0 KB JS) en `/contacto`. | [`src/components/AuthIsland.jsx`](src/components/AuthIsland.jsx), [`src/components/ClientPortal.jsx`](src/components/ClientPortal.jsx), [`src/components/WeightEvolutionChart.jsx`](src/components/WeightEvolutionChart.jsx), [`firestore.rules`](firestore.rules) |
| **Pruebas Unitarias** | Validación de Auth, perfil nutricional, check-ins, métricas, racha ISO, geometría SVG, exportación CSV segura, validación de actualización, errores en español, aislamiento SSR (`getFirebaseAuth`/`getFirebaseDb`) y SEO canónico con `node --test` (`29/29`). | [`tests/auth.test.js`](tests/auth.test.js), [`tests/clientPortal.test.js`](tests/clientPortal.test.js), [`tests/site.test.js`](tests/site.test.js) |
| **Caché CDN y Despliegue** | Despliegue estático puro en **Cloudflare Workers Static Assets** (`cloudflare.config.ts` con `drop-trailing-slash` y `404-page`, `cf deploy ./dist`) y CI/CD automático con **Cloudflare Workers Builds** en `main` y previews, reglas `public/_headers` (`/*` + `! Cache-Control`), `.node-version` (`22.23.4`) y `vercel.json` como alternativa portable. | [`cloudflare.config.ts`](cloudflare.config.ts), `public/_headers`, `vercel.json`, `.node-version` |
| **Control de Calidad (QA)** | Auditoría técnica y visual sobre las 21 rutas estáticas (escritorio `1280×800` y móvil `375×812`), corrección de proporciones del logo, navegación fluida y WCAG 2.1 AA. | [`docs/QA_AUDIT.md`](docs/QA_AUDIT.md) |

---

## Estructura del Proyecto

```text
nutrition-blog/
├── .env.example                     # Plantilla de variables públicas PUBLIC_FIREBASE_*
├── .node-version                    # Versión Node.js LTS (22.23.4) para builds en CI/CDN
├── firestore.rules                  # Reglas Cloud Firestore Spark por UID + validación de esquema
├── plan.md                          # Estado verificado y acciones operativas del proyecto
├── astro.config.mjs                 # Configuración de Astro 7, React y dominios de imágenes
├── cloudflare.config.ts             # Configuración Workers Static Assets (drop-trailing-slash, 404-page)
├── tailwind.config.js               # Tema visual (colores corporativos y familias tipográficas)
├── postcss.config.js                # Pipeline PostCSS (Tailwind CSS + Autoprefixer)
├── vercel.json                      # Cabeceras HTTP de caché inmutable y revalidación para Vercel
├── docs/
│   ├── ADR-001-migracion-arquitectura-islas.md
│   ├── FIREBASE_TUTORIAL.md
│   ├── PERFORMANCE_AUDIT.md
│   ├── POST_PRODUCTION_ROADMAP.md
│   ├── PLAN_FASE_2_EJECUCION.md
│   └── QA_AUDIT.md
├── public/
│   ├── _headers                     # Cabeceras HTTP de caché inmutable para Cloudflare
│   ├── favicon.svg
│   └── robots.txt
├── tests/
│   ├── auth.test.js                 # Pruebas unitarias nativas (node --test) para helpers y SSR Auth
│   ├── clientPortal.test.js         # Pruebas unitarias de perfil, check-ins, métricas, WhatsApp y SSR DB
│   └── site.test.js                 # Pruebas unitarias para origen canónico y normalización de URLs
└── src/
    ├── content.config.ts            # Colección de contenidos (Astro 7 Content Layer + Zod)
    ├── assets/                      # Activos gráficos originales procesados por astro:assets
    ├── content/
    │   └── blog/                    # 9 artículos de divulgación nutricional en Markdown
    ├── lib/
    │   ├── authHelpers.js           # Validación de login/registro/reset y errores Firebase en español
    │   ├── clientPortalHelpers.js   # Validación, métricas (IMC/delta/racha ISO), modelo SVG, errores y WhatsApp
    │   ├── clientPortalService.js   # Persistencia Firestore Spark acotada a clients/{uid}
    │   ├── firebase.js              # Inicialización segura browser-only de Auth y Firestore lazy
    │   ├── posts.js                 # Fuente única de verdad (filtrado, ordenación y tiempo de lectura)
    │   └── site.js                  # Origen público, canonical sin barra final y verificación Search Console
    ├── components/
    │   ├── BaseHead.astro           # Metadatos SEO, JSON-LD, canonical, Open Graph y Twitter Cards
    │   ├── Footer.astro             # Pie de página estático con logotipo WebP y contacto
    │   ├── ServiceCard.astro        # Tarjeta reutilizable de servicios (0 JS)
    │   ├── Navbar.jsx               # Isla React (client:visible) con menú móvil accesible
    │   ├── ContactForm.jsx          # Isla React (client:load) con envío por WhatsApp y Email
    │   ├── AuthIsland.jsx           # Isla React (client:load) con Auth + carga diferida del portal
    │   ├── ClientPortal.jsx         # Panel privado diferido (objetivos, racha, evolución, check-ins y WhatsApp)
    │   ├── WeightEvolutionChart.jsx # Gráfico SVG accesible sin dependencias de evolución de peso y meta
    │   └── AuthPlaceholder.jsx      # Marcador estático (0 JS) en /contacto
    ├── layouts/
    │   └── Layout.astro             # Layout maestro con <html lang="es"> y skip-to-content
    ├── pages/
    │   ├── index.astro              # Portada (Hero + resumen de servicios)
    │   ├── 404.astro                # Vista de error 404 personalizada (noindex y recuperación)
    │   ├── blog/                    # Catálogo general (index.astro) y artículos dinámicos ([slug].astro)
    │   ├── contacto.astro           # Perfil profesional y formulario de contacto
    │   ├── login.astro              # Área de acceso de clientes con AuthIsland (noindex)
    │   ├── sitemap.xml.js           # Generador estático de Sitemap XML (19 URLs públicas)
    │   └── servicios/               # Catálogo general y 6 páginas de especialidad
    └── styles/
        └── global.css               # Fuentes @fontsource, estilos prose-article y Tailwind CSS
```

---

## Métricas de Rendimiento Verificadas en Producción (Lighthouse `v1.4.1` + re-checks `v1.4.2` / `v1.5.0` / `v1.6.0` / `v1.7.0`)

Resultados medidos en vivo sobre **`https://nutrition-blog.adevdam.workers.dev`** (Cloudflare Workers Static Assets, HTTP/3):

| Ruta (Factor de forma) | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `/` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `1.4 s` | `0 ms` | `0` |
| `/` (Escritorio) | **100** | **100** | **100** | **100** | `0.2 s` | `0.3 s` | `0 ms` | `0.016` |
| `/blog` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `1.1 s` | `0 ms` | `0.002` |
| `/blog/la-importancia-del-desayuno` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `1.7 s` | `0 ms` | `0.005` |
| `/servicios` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `1.2 s` | `0 ms` | `0.003` |
| `/servicios/asesoramiento` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `0.9 s` | `0 ms` | `0` |
| `/contacto` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `0.9 s` | `0 ms` | `0.003` |

*(En `v1.4.2` se re-verificaron en móvil `/` — `FCP 0.9 s`, `LCP 1.2 s`, `TBT 0 ms`, `CLS 0.017` — y `/blog/la-importancia-del-desayuno` — `FCP 0.9 s`, `LCP 1.4 s`, `TBT 0 ms`, `CLS 0.005` — manteniendo **100/100/100/100**; tras `v1.5.0` [`2026-12-18`], `v1.6.0` [`2026-12-30`] y `v1.7.0` [`2027-01-02`, Lighthouse `13.9.1`] se re-validó el **100/100/100/100** con `TBT 0 ms` y `0` peticiones a Firebase en `/` móvil [`0.9 s` / `1.4 s` / `CLS 0.017`, `31 ms`, `225.7 KB`], `/` escritorio [`0.3 s` / `0.3 s` / `CLS 0.015`, `36 ms`, `226.1 KB`] y `/blog/la-importancia-del-desayuno` móvil [`0.9 s` / `1.4 s` / `CLS 0.005`, `207 ms`, `186.1 KB`]).*

Para ver el detalle completo de compresión de imágenes consulta [`docs/PERFORMANCE_AUDIT.md`](docs/PERFORMANCE_AUDIT.md), el informe de calidad y maquetación en [`docs/QA_AUDIT.md`](docs/QA_AUDIT.md), la hoja de ruta en [`docs/POST_PRODUCTION_ROADMAP.md`](docs/POST_PRODUCTION_ROADMAP.md), el plan operativo de trabajo en [`docs/PLAN_FASE_2_EJECUCION.md`](docs/PLAN_FASE_2_EJECUCION.md), la guía rápida de continuación en [`plan.md`](plan.md) y el historial de versiones en [`CHANGELOG.md`](CHANGELOG.md).
