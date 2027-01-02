# Auditoría de Rendimiento y Core Web Vitals

Este documento recoge las métricas comparativas antes y después de la migración arquitectónica a **Astro 7**, el pulido de postproducción (`v1.2.2`), el despliegue en **producción real sobre Cloudflare Workers Static Assets (`v1.4.0`)**, la resolución integral de contraste WCAG 2.1 AA (`v1.4.1`), la alineación SEO canónica a coste `0 €/mes` (`v1.4.2`) y las re-verificaciones tras incorporar el portal diferido en `/login` (`v1.5.0`), su gráfico SVG + racha semanal ISO (`v1.6.0`) y la edición de check-ins + exportación CSV segura (`v1.7.0`), incluyendo la auditoría de cabeceras HTTP edge, el desglose de compresión de activos, las dificultades detectadas durante el perfilado y los resultados de **Lighthouse** verificados en vivo.

---

## 1. Resultados de Lighthouse en Producción Real (`v1.4.1` — `v1.7.0`)

### 1.1. Línea base completa de 7 rutas (`v1.4.1`, 2026-12-02) sobre Cloudflare Global Edge (`https://nutrition-blog.adevdam.workers.dev`)

Auditoría ejecutada secuencialmente con **Lighthouse CLI** (Chrome Headless, 2026-12-02) contra la URL pública desplegada sobre **Cloudflare Workers Static Assets** (HTTP/3, compresión automática y `_headers` activos):

| Ruta (Factor de forma) | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index | TTFB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `/` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `1.4 s` | `0 ms` | `0` | `2.2 s` | `210 ms` |
| `/` (Escritorio) | **100** | **100** | **100** | **100** | `0.2 s` | `0.3 s` | `0 ms` | `0.016` | `0.2 s` | `40 ms` |
| `/blog` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `1.1 s` | `0 ms` | `0.002` | `0.8 s` | `60 ms` |
| `/blog/la-importancia-del-desayuno` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `1.7 s` | `0 ms` | `0.005` | `0.8 s` | `310 ms` |
| `/servicios` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `1.2 s` | `0 ms` | `0.003` | `0.8 s` | `180 ms` |
| `/servicios/asesoramiento` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `0.9 s` | `0 ms` | `0` | `0.8 s` | `220 ms` |
| `/contacto` (Móvil) | **100** | **100** | **100** | **100** | `0.8 s` | `0.9 s` | `0 ms` | `0.003` | `0.8 s` | `230 ms` |

### 1.1b. Re-verificación SEO canónica en vivo (`v1.4.2`, 2026-12-03)

Tras alinear `canonical`, `og:url`, JSON-LD, `/sitemap.xml` y `/robots.txt` sobre `https://nutrition-blog.adevdam.workers.dev` sin barra final:

| Ruta (Factor de forma) | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Auditorías SEO clave |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `/` (Móvil) | **100** | **100** | **100** | **100** | `0.9 s` | `1.2 s` | `0 ms` | `0.017` | `canonical: 1`, `robots-txt: 1` |
| `/blog/la-importancia-del-desayuno` (Móvil) | **100** | **100** | **100** | **100** | `0.9 s` | `1.4 s` | `0 ms` | `0.005` | `canonical: 1`, `robots-txt: 1` |

### 1.1c. Re-verificación tras despliegue del Portal Privado `v1.5.0` (2026-12-18)

Ejecución secuencial en vivo con **Lighthouse CLI `13.9.0`** (Chrome Headless) sobre `https://nutrition-blog.adevdam.workers.dev` tras desplegar `v1.5.0` (Auth + registro/recuperación + `ClientPortal.jsx` diferido + Firestore) y comprobar ausencia de peticiones a Firebase/Firestore en las rutas públicas:

| Ruta (Factor de forma) | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index | TTFB | Red / Firebase |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `/` (Móvil) | **100** | **100** | **100** | **100** | `0.9 s` | `1.4 s` | `0 ms` | `0` | `1.0 s` | `220 ms` | `17` req (`225.9 KB`), `0` Firebase, `canonical: 1`, `robots-txt: 1` |
| `/` (Escritorio) | **100** | **100** | **100** | **100** | `0.3 s` | `0.3 s` | `0 ms` | `0.015` | `0.3 s` | `60 ms` | `17` req (`226.0 KB`), `0` Firebase, `canonical: 1`, `robots-txt: 1` |
| `/blog/la-importancia-del-desayuno` (Móvil) | **100** | **100** | **100** | **100** | `0.9 s` | `1.5 s` | `0 ms` | `0.005` | `1.0 s` | `270 ms` | `12` req (`186.0 KB`), `0` Firebase, `canonical: 1`, `robots-txt: 1` |

### 1.1d. Re-verificación tras despliegue del Portal Privado `v1.6.0` (2026-12-30)

Ejecución secuencial en vivo con **Lighthouse CLI `13.9.1`** (Chrome Headless) sobre `https://nutrition-blog.adevdam.workers.dev` tras el despliegue de `v1.6.0` (`8510e8e` + cierre documental `24e2003`), confirmando que el gráfico SVG nativo y la racha semanal ISO en `ClientPortal.jsx` mantienen **100/100** en las cuatro categorías y `0` peticiones a Firebase/Firestore en las rutas públicas:

| Ruta (Factor de forma) | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index | TTFB | Red / Firebase |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `/` (Móvil) | **100** | **100** | **100** | **100** | `0.9 s` | `1.5 s` | `0 ms` | `0.017` | `0.9 s` | `30 ms` | `17` req (`226.2 KB`), `0` Firebase, `canonical: 1`, `robots-txt: 1` |
| `/` (Escritorio) | **100** | **100** | **100** | **100** | `0.3 s` | `0.3 s` | `0 ms` | `0.015` | `0.3 s` | `40 ms` | `17` req (`226.1 KB`), `0` Firebase, `canonical: 1`, `robots-txt: 1` |
| `/blog/la-importancia-del-desayuno` (Móvil) | **100** | **100** | **100** | **100** | `0.9 s` | `1.5 s` | `0 ms` | `0` | `1.0 s` | `290 ms` | `12` req (`186.1 KB`), `0` Firebase, `canonical: 1`, `robots-txt: 1` |

### 1.1e. Re-verificación tras despliegue del Portal Privado `v1.7.0` (2027-01-02)

Ejecución secuencial en vivo con **Lighthouse CLI `13.9.1`** (Chrome Headless `--headless=new`, categoría filtrada `--only-categories=performance,accessibility,best-practices,seo`, tras cerrar el espacio de `ego-browser`) sobre `https://nutrition-blog.adevdam.workers.dev` (`e784ee9` confirmado en `success`), verificando que la edición de check-ins y la exportación CSV en `/login` mantienen intactos **100/100** y `0` peticiones a Firebase/Firestore en las rutas públicas:

| Ruta (Factor de forma) | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index | TTFB | Red / Firebase |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `/` (Móvil) | **100** | **100** | **100** | **100** | `0.9 s` | `1.4 s` | `0 ms` | `0.017` | `0.9 s` | `31 ms` | `17` req (`225.7 KB`), `0` Firebase, `canonical: 1`, `robots-txt: 1` |
| `/` (Escritorio) | **100** | **100** | **100** | **100** | `0.3 s` | `0.3 s` | `0 ms` | `0.015` | `0.3 s` | `36 ms` | `17` req (`226.1 KB`), `0` Firebase, `canonical: 1`, `robots-txt: 1` |
| `/blog/la-importancia-del-desayuno` (Móvil) | **100** | **100** | **100** | **100** | `0.9 s` | `1.4 s` | `0 ms` | `0.005` | `0.9 s` | `207 ms` | `12` req (`186.1 KB`), `0` Firebase, `canonical: 1`, `robots-txt: 1` |

### 1.2. Verificación de Cabeceras HTTP y Caché Edge en Producción (`curl -sSI`)

| Ruta probada | Estado HTTP | `Cache-Control` verificado | Comportamiento edge |
|---|---:|---|---|
| `/`, `/blog`, `/blog/la-importancia-del-desayuno`, `/servicios`, `/contacto`, `/login` | `200` | `public, max-age=0, must-revalidate` | Servicio directo sin redirección (`drop-trailing-slash`), `alt-svc: h3=":443"; ma=86400` |
| `/blog/` | `307` | `public, max-age=0, must-revalidate` | Redirección canónica hacia `Location: /blog` |
| `/_astro/Layout.*.css`, `/_astro/Navbar.*.js` | `200` | `public, max-age=31536000, immutable` | Cabecera única (sin concatenación gracias a `! Cache-Control`), `CF-Cache-Status: HIT` |
| `/sitemap.xml` | `200` | `public, max-age=3600, must-revalidate` | `Content-Type: application/xml`, `19` URLs canónicas |
| `/robots.txt` | `200` | `public, max-age=0, must-revalidate` | `Disallow: /login` y directiva `Sitemap` |
| `/_headers` | `404` | `public, max-age=0, must-revalidate` | Archivo de reglas consumido por la plataforma y no expuesto al público |
| `/ruta-inexistente` | `404` | `public, max-age=0, must-revalidate` | Sirve `dist/404.html` corporativa (`notFoundHandling: '404-page'`, `CF-Cache-Status: HIT`) |

### 1.3. Línea base histórica local (`npm run preview`, preset Desktop)

| Ruta | Performance | SEO | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|
| `/` (Inicio) | **100 / 100** | **100 / 100** | `0.2 s` | `0.5 s` | `0 ms` | `0.015` |
| `/blog` | **100 / 100** | **100 / 100** | `0.2 s` | `0.5 s` | `0 ms` | `0.000` |
| `/contacto` | **100 / 100** | **100 / 100** | `0.2 s` | `0.4 s` | `0 ms` | `0.005` |
| `/servicios` | **100 / 100** | **100 / 100** | `0.2 s` | `0.4 s` | `0 ms` | `0.001` |

---

## 2. Optimización de Imágenes (`astro:assets` → WebP)

### 2.1. Activos locales críticos

| Activo origen | Uso en el sitio | Peso original (PNG) | Dimensiones de salida | Peso final (WebP) | Reducción |
|---|---|---:|---:|---:|---:|
| `src/assets/yo.png` | Retrato en `/contacto` | **17,041.0 KB** | `600 × 600` (`q=80`) | **16.3 KB** | **-99.90%** |
| `src/assets/cachas.png` | Hero principal en `/` | **519.9 KB** | `800 × 600` (`q=85`) | **66.7 KB** | **-87.17%** |
| `src/assets/LOGO.png` | Cabecera y pie de página | **73.7 KB** | `384 × 95` (`q=85`, Retina 2x, 4.04:1) | **5.0 KB** | **-93.21%** |

*(Nota: En `v1.2.2` se unificó la dimensión de `LOGO.png` a `384 × 95 px` tanto en `Layout.astro` como en `Footer.astro`, respetando la relación de aspecto exacta `4.04:1` del activo original de `1181 × 292 px`. Esto eliminó el recorte central automático de Sharp ("RICIC COACH") y el desbordamiento vertical de 96 px en la barra de navegación, reutilizando una única entrada unificada en la caché de WebP de 5.0 KB en `dist/_astro/`).*

### 2.2. Activos remotos (Pexels) procesados en tiempo de build

Al declarar `image: { domains: ['images.pexels.com'] }` en `astro.config.mjs`, Astro descarga, redimensiona (`400×300` y `400×320`) y codifica a WebP las **29 imágenes remotas** durante el build:

- **Rango de peso original (JPEG de cámara en Pexels):** entre `544 KB` y `6,236 KB` por fotografía.
- **Rango de peso optimizado en `dist/_astro/*.webp`:** entre **`3 KB` y `27 KB`** por fotografía.
- **Impacto directo en LCP:** En `/blog` el LCP bajó de `6.5 s` a **`0.5 s`**, y en `/servicios` bajó de `3.3 s` a **`0.4 s`**.

---

## 3. Estrategia de Prioridad de Carga (LCP & Lazy Loading)

| Elemento | Ubicación | Atributos aplicados | Justificación técnica |
|---|---|---|---|
| Imagen Hero (`cachas.png`) | `/` (above the fold) | `loading="eager" fetchpriority="high"` | Evita el antipatrón `lcp-lazy-loaded` y adelanta la descarga del elemento LCP. |
| Logotipo en `Navbar` | Todas las páginas | `loading="eager" decoding="async"` | Visible inmediatamente en el primer pintado del viewport superior. |
| Retrato profesional (`yo.png`) | `/contacto` (above the fold) | `loading="eager" fetchpriority="high"` | Elemento visual principal de la vista de contacto. |
| Primera fila de tarjetas (índices `0..2`) | `/blog` y `/servicios` | `loading="eager" decoding="async"` | Entra dentro del viewport inicial de escritorio sin retraso de intersección. |
| Resto de tarjetas, galerías y `Footer` | Bajo el pliegue (below the fold) | `loading="lazy" decoding="async"` | Ahorra ancho de banda inicial y prioriza los recursos críticos de la vista activa. |

---

## 4. Dificultades de Perfilado y Lecciones Aprendidas

1. **Penalización por `loading="lazy"` en imágenes sobre el pliegue:**
   - Inicialmente todas las tarjetas de `/blog` y `/servicios` utilizaban `loading="lazy"`. Lighthouse penalizaba el LCP porque el navegador esperaba al cálculo de layout e intersección antes de solicitar las imágenes de la primera fila. Forzar `loading="eager"` en los índices `0..2` eliminó el cuello de botella.
2. **Contención de CPU en ejecuciones concurrentes de Lighthouse:**
   - Ejecutar múltiples instancias de Chrome Headless en paralelo produjo lecturas distorsionadas de `TBT` por estrangulamiento del hilo principal del sistema operativo. La ejecución secuencial por ruta demostró un `TBT = 0 ms` estable en todas las páginas.
3. **Hidratación de islas vacías:**
   - Mantener `client:load` sobre `AuthPlaceholder.jsx` en `/contacto` y `/login` añadía trabajo de hidratación en el hilo principal sin renderizar interfaz visible. Deshidratar el componente hasta la fase de conexión con Firebase eliminó ese coste por completo.
4. **Recorte de aspecto en Sharp y desbordamiento en layout por dimensiones forzadas (`v1.2.2`):**
   - Al redimensionar activos con relaciones de aspecto diferentes a la original (`1181×292 px` a `192×192`), Sharp aplica por defecto `fit: cover` con recorte central, mutilando silenciosamente los extremos de la imagen. La caja de 192 px de alto desbordaba además la barra de navegación `h-24` (96 px). El recálculo proporcional a densidad Retina 2x (`384×95 px`, 5.0 KB WebP) unificó la caché de salida entre cabecera y pie, garantizando encaje geométrico perfecto (`192×48 px` en escritorio con 24 px de holgura superior/inferior).
5. **Colapso a 0 px de contenedores grid con hijos absolutos en vista móvil (`v1.2.2`):**
   - En `src/pages/index.astro`, la columna del Hero en móvil (`< 768px`) colapsaba a 0 px de altura al contener únicamente un elemento con `position: absolute`. La incorporación de `min-h-[280px] sm:min-h-[340px] md:min-h-0` restauró la visibilidad móvil sin incurrir en CLS (`CLS = 0`) y preservó la dirección de arte de escritorio (`-rotate-90 scale-150`).
6. **Invisibilidad de fallos de interacción en auditorías pasivas de Lighthouse (`v1.2.2`):**
   - Lighthouse evalúa páginas en reposo sobre un viewport fijo; no interactúa con menús dinámicos (pulsar `Escape` para cerrar o redimensionar la ventana), no prueba envíos de formulario con solo espacios tras `.trim()` y no verifica el comportamiento ante rutas 404 si no se invocan directamente. La inclusión de `src/pages/404.astro` (`noindex={true}` y 3 CTAs de retorno) completó el catálogo estático en **21 páginas compiladas**.
7. **Resolución de contraste WCAG 2.1 AA sobre superficies oscuras (`v1.4.0` → `v1.4.1`):**
   - *Hallazgo:* En `v1.4.0`, `primary` (`#8B0000`) alcanzaba `10.01:1` (AAA) sobre fondo claro `#FFFFFF`, pero caía a `1.89:1` sobre `bg-secondary` (`#111111`), penalizando `color-contrast` en `/` escritorio (`95`) y `/blog` móvil (`96`) y afectando también al menú móvil abierto, footer, tarjetas oscuras de servicios y subpáginas de `/servicios/*`. Además, `#EF4444` (`5.02:1` sobre `#111111`) descendía a `4.48:1` sobre `hover:bg-white/5` (`#1D1D1D`) y `group-hover:text-opacity-80` reducía el texto de tarjeta en `/blog` a `3.83:1`.
   - *Solución:* Se conservó `primary: '#8B0000'` intacto para fondos claros y botones (`bg-primary text-accent` = `10.01:1`), y se definió `'primary-light': '#F05252'` en `tailwind.config.js` (`5.43:1` sobre `#111111`, `5.29:1` sobre `bg-primary/15` `#230E0E` y `4.84:1` sobre `hover:bg-white/5` `#1D1D1D`), sustituyendo `group-hover:text-opacity-80` por `group-hover:text-accent` (`18.88:1`) en `/blog`. La auditoría posterior confirmó **100/100** en las cuatro categorías de Lighthouse en todas las vistas evaluadas (`0` avisos de accesibilidad).
8. **Entorno de perfilado limpio y upgrade de Ego Lite tras reinicio (`v1.5.0`, `2026-12-18`):**
   - *Dificultad:* `chrome.exe` residía en `C:\Program Files (x86)\Google\Chrome\Application\chrome.exe` (no en `Program Files` de 64 bits), y tras ejecutar `ego-browser upgrade` desde `0.6.5.32`, el reinicio automático completó la actualización real en `0.6.5.39` (Chromium `158.0.8127.89`), requiriendo re-verificar `--version` y refrescar `ego-browser skill`. Además, mantener el daemon de Ego Lite abierto en memoria durante Lighthouse introducía riesgo de contención sobre métricas temporales.
   - *Solución:* Se cerró el espacio de Search Console y el proceso `ego.exe` antes de lanzar `CHROME_PATH` apuntando a Chrome x86 secuencialmente con **Lighthouse `13.9.0`**, logrando mediciones estables en **100/100/100/100** y `TBT = 0 ms`.
9. **Interpretación de insights informativos frente a sobreingeniería (`v1.5.0`, `2026-12-18`):**
   - *Hallazgo:* En `/` (móvil/escritorio) y `/blog/la-importancia-del-desayuno` (móvil), Lighthouse `13.9.0` marcó avisos menores no penalizantes sobre CSS estático de diseño (`100–150 ms` de bloqueo teórico en red simulada) y `~22 KiB` de JS React no ejecutado inicialmente por `Navbar` (`client:visible`), junto con `10–47 KiB` estimados en entrega de imágenes y `0` peticiones a Firebase/Firestore.
   - *Decisión:* Con `FCP 0.3–0.9 s`, `LCP 0.3–1.5 s`, `TBT 0 ms`, `CLS 0–0.015` y **100/100** en las cuatro categorías, se decidió **no** inlinear CSS crítico manual ni eliminar la hidratación accesible de `Navbar.jsx` (`aria-expanded` / `Escape` / menú móvil), evitando complejidad de build sin ganancia real para el usuario.
10. **Actualización a Lighthouse `13.9.1`, categoría `agentic-browsing` e invocación fiable en Windows (`v1.6.0` → `v1.7.0`, `2026-12-30` — `2027-01-02`):**
   - *Dificultad:* Al actualizar automáticamente `lighthouse` a `13.9.1`, la herramienta incorporó una quinta categoría (`agentic-browsing`) cuando no se filtran categorías, y en Windows con Node `24.21.0` la invocación directa de `npx.cmd` mediante `execFileSync` sin shell falla (`EINVAL`), mientras que pasar una ruta absoluta con espacios a `cmd.exe /c` (`G:\Proyectos OpenCode\...`) provoca el corte en `"G:\Proyectos"`.
   - *Solución:* Se acotó explícitamente `--only-categories=performance,accessibility,best-practices,seo`, se usó `--chrome-flags=--headless=new` sin espacios internos junto con `CHROME_PATH` apuntando a Chrome x86 y ejecución secuencial mediante `cmd.exe /d /s /c npx lighthouse` desde un script temporal fuera del repositorio (`scratch`), conservando el árbol Git limpio y confirmando `100/100/100/100`, `TBT = 0 ms` y `0` peticiones a Firebase sobre `v1.7.0` sin tocar el pipeline estándar de Astro.
