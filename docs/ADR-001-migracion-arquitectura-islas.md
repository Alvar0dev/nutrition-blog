# ADR-001: Migración de SPA (React + Vite) a Arquitectura de Islas con Astro

- **Estado:** Aceptado, implementado y desplegado en producción (`v1.5.0`)
- **Fecha inicial:** 2025-02-18
- **Última revisión:** 2026-12-18
- **Responsable:** Álvaro Aguilar

---

## Resumen ejecutivo

Se decidió migrar el portal web de **Nutricional Coach** desde una Single Page Application (React 18 + Vite 6 + React Router DOM 7) hacia una arquitectura estática de islas con **Astro 7**, **React 18** (hidratación selectiva) y **Tailwind CSS 3** vía PostCSS. El cambio eliminó el bloqueo de renderizado en cliente, redujo el peso de activos críticos en un **99.9%** (`yo.png` pasó de 17 MB a 16.3 KB WebP) y llevó todas las rutas principales a **100/100 en Lighthouse Performance y SEO**.

---

## 1. Contexto y problemática detectada

Durante la auditoría técnica inicial sobre la primera versión en React + Vite se identificaron seis cuellos de botella estructurales:

| Área | Problema técnico en la SPA original | Impacto medido |
|---|---|---|
| **Renderizado (CSR)** | Todo el contenido dependía de `BrowserRouter` y `React.lazy()` en el cliente. | HTML inicial vacío (`<div id="root"></div>`), penalizando indexación y FCP. |
| **SEO y metadatos** | Único `index.html` con `<html lang="en">`, `<title>Vite + React</title>` y sin etiquetas Open Graph ni `canonical`. | Nula visibilidad semántica por ruta para buscadores y redes sociales. |
| **Activos locales sobredimensionados** | `src/assets/yo.png` se servía en crudo con **17.45 MB** y `src/assets/cachas.png` con **532 KB**. | Tiempo de descarga inaceptable en conexiones móviles en `/contacto` y `/`. |
| **Imágenes externas sin dimensiones** | 29 fotografías servidas directamente desde `images.pexels.com` (entre 544 KB y 6.2 MB por archivo) sin `width`/`height` uniformes. | Desplazamiento acumulativo del diseño (CLS) y elevado LCP en `/blog` y `/servicios`. |
| **Tipografías en red** | Dependencia de hojas de estilo externas para `Permanent Marker` y `Poppins`. | Peticiones bloqueantes de renderizado hacia servidores de terceros. |
| **JavaScript innecesario** | Páginas 100% informativas (Home, Blog, Servicios y subpáginas) descargaban el runtime completo de React y React Router. | Mayor Total Blocking Time (TBT) sin interactividad real que lo justificara. |

---

## 2. Alternativas evaluadas

| Opción | Ventajas | Desventajas | Decisión |
|---|---|---|---|
| **1. Optimizar la SPA actual (Vite + React Helmet + compresión manual)** | Menor cambio estructural inicial. | Mantiene CSR, requiere hidratar todo el árbol DOM y no resuelve la indexación nativa sin prerender complejo. | Descartada |
| **2. Migrar a Next.js (App Router)** | Buen soporte SSR/SSG e imágenes. | Sobrecarga de runtime de React en todas las rutas para un sitio predominantemente de contenido estático. | Descartada |
| **3. Migrar a Astro con Arquitectura de Islas (React selectivo)** | Cero JS por defecto en rutas estáticas, pipeline nativo `astro:assets` (WebP) y reutilización directa de componentes React interactivos. | Requiere convertir plantillas `.jsx` estáticas a `.astro`. | **Seleccionada** |

---

## 3. Decisiones arquitectónicas y por qué se construyó así

### 3.1. Enrutamiento basado en archivos y eliminación de `react-router-dom`
- **Por qué:** Un portal corporativo y de contenidos nutricionales requiere que cada URL entregue un documento HTML completo e indexable desde el primer byte (SSG).
- **Implementación:** Se reemplazaron las rutas dinámicas en cliente (`<Routes>`, `<Route>`, `<Link>`) por el sistema de archivos estático en `src/pages/` y enlaces nativos `<a href="...">`.

### 3.2. Tailwind CSS 3 sobre el pipeline PostCSS nativo de Vite
- **Por qué:** Mantener el motor más reciente de Astro 7 sin depender de wrappers intermedios obsoletos y conservar intacto el sistema de diseño existente (`primary: #8B0000`, `secondary: #111111`, `silver: #C0C0C0`, `accent: #FFFFFF`).
- **Implementación:** Se configuró `postcss.config.js` con `tailwindcss` y `autoprefixer`, permitiendo que el compilador interno de Vite en Astro 7 purgue y minifique el CSS automáticamente.

### 3.3. Hidratación selectiva en Islas (Island Architecture)
- **Por qué:** Enviar JavaScript al navegador solo está justificado cuando existe estado mutable o eventos de usuario.
- **Implementación:**
  1. `src/components/Navbar.jsx` (`client:visible`): isla interactiva encargada de gestionar la apertura/cierre del menú móvil accesible (`isOpen`, `aria-expanded`) y resaltar la ruta activa (`aria-current="page"`).
  2. `src/components/ContactForm.jsx` (`client:load`): isla interactiva con estado controlado (`useState`), validación de entradas y despacho directo pre-formateado hacia WhatsApp o cliente de correo.
  3. `src/components/AuthIsland.jsx` (`client:load`, exclusiva en `/login`): isla interactiva de acceso para clientes con Firebase Auth (Email/Contraseña y Google Popup), mientras `src/components/AuthPlaceholder.jsx` se mantiene renderizado estáticamente (0 KB JS) en `/contacto`.

### 3.4. Pipeline de imágenes (`astro:assets`) y fuentes auto-hospedadas (`@fontsource`)
- **Por qué:** Depender de Google Fonts o de imágenes remotas sin procesar rompe la privacidad, introduce saltos visuales (CLS) y degrada el LCP en redes móviles.
- **Implementación:**
  - Todas las imágenes locales y las 29 fotografías remotas de Pexels se procesan en tiempo de compilación a formato **WebP** con dimensiones `width` y `height` explícitas.
  - Las fuentes `Poppins` (`400`, `600`, `700`) y `Permanent Marker` se sirven desde paquetes locales `@fontsource/*` compilados en `/_astro/*.woff2` con `font-display: swap` y `unicode-range`.

### 3.5. Elección de plataforma gratuita: Cloudflare Workers Static Assets vs. Cloudflare Pages y Firebase Hosting
- **Por qué:** El usuario requirió mantener la operación estrictamente a coste **`0 €/mes`** y garantizar que el alojamiento gratuito soportara tráfico estático sin fricción ni duplicación de infraestructuras.
- **Comparativa y decisión:**
  - Al generar `./dist` contenido 100% pre-renderizado (**0 SSR**, `0.00 KiB` de código Worker JavaScript), **Cloudflare Workers Static Assets** entrega peticiones y ancho de banda de archivos estáticos **gratis e ilimitados** en el plan Free (tope de subida: `20,000` archivos por versión y `25 MiB` por archivo; este proyecto genera `95` archivos en `dist/`), sin consumir la cuota diaria de invocaciones JS del Worker (`100,000` req/día).
  - La documentación oficial vigente de Cloudflare recomienda **Workers + Workers Static Assets** por encima de **Cloudflare Pages** para todo sitio estático o SPA nuevo, evitando mantener configuraciones duplicadas.
  - **Firebase** permanece acotado al plan gratuito **Spark (`0 €/mes`)** exclusivamente para autenticación (`/login`), descartando Firebase Hosting en plan Blaze y el registro de pago de `nutricionalcoach.com`.

---

## 4. Dificultades técnicas encontradas y resolución de ingeniería

Durante la construcción y migración del proyecto surgieron seis desafíos técnicos relevantes que condicionaron el diseño final:

### 4.1. Incompatibilidad de `@astrojs/tailwind` con Astro 7 (`ERESOLVE`)
- **Problema:** Al instalar `astro@^7.4.5`, el paquete oficial `@astrojs/tailwind@6.0.2` bloqueaba la resolución de dependencias porque su `peerDependencies` solo admitía hasta Astro 5.
- **Solución:** Se descartó el uso de `--legacy-peer-deps` para no comprometer la reproducibilidad del entorno. Se desinstaló `@astrojs/tailwind` y se delegó el procesamiento de Tailwind CSS 3 directamente al pipeline PostCSS nativo de Vite (`postcss.config.js`), logrando integración nativa sin advertencias.

### 4.2. Colisión CJS/ESM en el paquete `cookie` por `react-router-dom`
- **Problema:** Al ejecutar los primeros builds estáticos en Astro 7, el compilador fallaba con `SyntaxError: Named export 'parseCookie' not found`. La causa raíz fue que `react-router-dom@7.1.1` dependía de `cookie@1.0.2` (CommonJS sin exportaciones nombradas ESM) y npm lo elevaba (`hoisting`) a la raíz de `node_modules`, eclipsando `cookie@^2.0.1` requerido por el prerenderizador de Astro 7.
- **Solución:** Una vez migradas todas las páginas a `src/pages/*.astro` y eliminados los `<Link>` de React Router, se removió `react-router-dom` del proyecto, limpiando el árbol de dependencias y resolviendo la colisión de raíz.

### 4.3. Uso de `<Image>` de Astro dentro de una isla React (`Navbar.jsx`)
- **Problema:** El componente `<Image>` de `astro:assets` se ejecuta en tiempo de compilación en el servidor de Astro y no puede importarse directamente dentro de un componente `.jsx` hidratado en el cliente.
- **Solución:** Se aplicó el patrón de **composición mediante `children` (Slot Forwarding)**. `src/layouts/Layout.astro` compila el logotipo `LOGO.png` a WebP con `<Image>` y se lo pasa como hijo a `<Navbar client:visible>`. De este modo, React hidrata únicamente la envoltura interactiva sin recomputar ni duplicar la imagen.

### 4.4. Cuello de botella en LCP (6.5 s) en `/blog` y `/servicios` por activos de Pexels
- **Problema:** Tras optimizar las imágenes locales (`yo.png` y `cachas.png`), las rutas `/blog` y `/servicios` seguían arrojando un LCP de `6.5 s` y `3.3 s` en Lighthouse. Las 29 imágenes externas de `images.pexels.com` se descargaban directamente desde el servidor remoto con su resolución original de cámara (hasta `6.2 MB` por imagen), y además las tarjetas superiores tenían `loading="lazy"`.
- **Solución:**
  1. Se añadió `image: { domains: ['images.pexels.com'] }` en `astro.config.mjs` para autorizar que el servicio de optimización de Astro descargue, redimensione (`400×300`) y codifique a WebP todas las imágenes remotas durante el build (reduciéndolas a `3 KB – 27 KB`).
  2. Se aplicó carga prioritaria (`loading="eager"`) a las 3 primeras tarjetas visibles sobre el pliegue (*above the fold*) y `loading="lazy"` al resto, reduciendo el LCP a **`0.4 s – 0.5 s`**.

### 4.5. Navegación móvil inaccesible y negritas sintéticas
- **Problema:** En la auditoría de postproducción se detectó que el `Navbar` original ocultaba los enlaces en pantallas menores a `768px` (`hidden md:flex`) sin ofrecer menú hamburguesa, bloqueando la navegación en móviles. Asimismo, la importación genérica `@import "@fontsource/poppins"` solo incluía el peso `400`, forzando al navegador a sintetizar artificialmente las negritas.
- **Solución:** Se implementó un panel desplegable móvil accesible (`aria-expanded`, `aria-controls`, cierre automático al navegar) en `Navbar.jsx` junto con un enlace *skip-to-content* en `Layout.astro`, y se declararon explícitamente las hojas `@fontsource/poppins/400.css`, `600.css` y `700.css` en `src/styles/global.css`.

### 4.6. Generación de Sitemap XML sin dependencias externas
- **Problema:** Integrar paquetes adicionales de sitemap podía introducir fricciones de dependencias o incluir rutas internas como `/login` (marcada como `noindex`).
- **Solución:** Se construyó un endpoint estático nativo de Astro en `src/pages/sitemap.xml.js` que genera `/sitemap.xml` durante `npm run build` en `2 ms`, listando exclusivamente las 10 rutas públicas canónicas con sus prioridades semánticas.

### 4.7. Migración a Content Layer API de Astro 7 y retención de tráfico orgánico (v1.2.0)
- **Problema:** En la versión original de la web, las 9 tarjetas del blog enlazaban directamente a artículos de un dominio externo (*Fitness Revolucionario*). Esto causaba una fuga total de tráfico cualificado: los visitantes abandonaban la plataforma antes de interactuar con los servicios de Álvaro Aguilar y el dominio `nutricionalcoach.com` no indexaba ninguna palabra clave *long-tail* de nutrición o entrenamiento. Además, la API clásica de colecciones (`src/content/config.ts`) acoplaba estrechamente el contenido al sistema de archivos y quedaba en desuso frente a las nuevas capacidades de Astro 5/6/7.
- **Solución:**
  1. Se implementó la nueva **Astro Content Layer API** en `src/content.config.ts` (en la raíz de `src/`), utilizando el cargador nativo `glob({ pattern: '**/*.md', base: './src/content/blog' })` junto con esquemas de validación tipados en `zod` (`title`, `description`, `pubDate`, `category`, `image`, `imageAlt`, `author`, `tags`, `draft`). Esto generó automáticamente los tipos TypeScript en `.astro/types.d.ts` y aceleró el tiempo de sincronización de contenidos a milisegundos en compilación.
  2. Se redactaron y estructuraron 9 artículos técnicos originales en Markdown bajo `src/content/blog/*.md`, abarcando áreas clave (desayuno, proteínas vegetales, desmentido de mitos, nutrición deportiva, alimentación antiinflamatoria, estrés, suplementación, nutrición estudiantil e hidratación).
  3. Se diseñó la plantilla de detalle dinámica `src/pages/blog/[slug].astro` con renderizado nativo `<Content />`, imagen hero WebP responsive (`1200×600`), migas de pan semánticas (`nav` con `aria-label="Migas de pan"`), datos estructurados Schema.org `BlogPosting` vinculados a la organización y un bloque de conversión dual al pie de cada artículo (Google Forms y WhatsApp).
  4. Se centralizó la lógica en `src/lib/posts.js` para ordenar por fecha, filtrar borradores (`draft: true`) y calcular el tiempo estimado de lectura en base al conteo de palabras (`~200 palabras/minuto`).
  5. Se actualizó `src/pages/sitemap.xml.js` para consultar `getCollection('blog')` en tiempo de compilación y registrar automáticamente las 19 URLs canónicas con su etiqueta `lastmod` sincronizada con `pubDate`.

### 4.8. Aislamiento estricto de Firebase SDK y política de despliegue en CDN con caché inmutable
- **Problema:** La integración de servicios de autenticación pesados (como Firebase Authentication) en sitios orientados a contenido estático corre el riesgo de degradar severamente el *Total Blocking Time* (TBT) y el peso del bundle inicial si el SDK se carga de forma global o en componentes que se hidratan al cargar la página. Asimismo, en arquitecturas estáticas servidas desde CDN (Cloudflare Pages / Vercel), una política de caché laxa o mal configurada puede provocar que los usuarios reciban documentos HTML desactualizados que intenten cargar fragmentos JavaScript con hashes ya purgados del servidor tras un despliegue.
- **Solución:**
  1. **Aislamiento de Auth (implementado en `v1.3.0`):** El SDK de Firebase (`firebase@^13.4.0`) y su lógica interactiva residen exclusivamente en la isla reactiva `AuthIsland.jsx` (`~113.15 KB` compilados en `dist/_astro/`) montada con `client:load` únicamente en la ruta `/login` (protegida con `<meta name="robots" content="noindex, nofollow">`). Todas las 20 rutas restantes del portal (`/`, `/blog`, `/blog/[slug]`, `/servicios`, `/contacto`, `/404`) permanecen con **0 KB de JavaScript de Firebase**.
  2. **Estrategia de caché CDN multi-proveedor y ajuste específico para Cloudflare Pages (`public/_headers`, `vercel.json`, `.node-version`):** Se materializó la regla de cabeceras inmutables sin *vendor lock-in* y se corrigieron dos requisitos reales de despliegue antes de conectar Cloudflare Pages:
     - **Activos inmutables (`/_astro/*`):** `Cache-Control: public, max-age=31536000, immutable` (1 año de caché en navegador y CDN sin riesgo de colisión, pues cada cambio de código o imagen altera su hash).
     - **Rutas limpias HTML y sitemap:** `Cache-Control: public, max-age=0, must-revalidate` para rutas limpias y `max-age=3600, must-revalidate` para `/sitemap.xml`, garantizando actualizaciones inmediatas tras cada despliegue.
     - **Resolución de divergencia entre plataformas y evaluación secuencial en `_headers`:** Cloudflare Pages lee `dist/_headers` evaluando las reglas sobre la **URL entrante** en orden secuencial (de arriba hacia abajo) y concatenando cabeceras coincidentes. Debido a que Astro sirve rutas limpias (`/`, `/blog`, `/servicios`), un patrón `/*.html` no coincide con las peticiones reales, mientras que `/*` sin limpieza previa concatenaría `Cache-Control` en `/_astro/*` y `/sitemap.xml`. Por ello `public/_headers` declara `/*` primero y desacopla explícitamente con `! Cache-Control` antes de fijar las directivas de `/_astro/*` y `/sitemap.xml`. Asimismo, se añadió `.node-version` (`22.23.4`) para garantizar el cumplimiento de `node >=22.23.4` exigido por `astro@7.4.5`, manteniendo `vercel.json` en raíz como alternativa portable.

### 4.9. Control de calidad integral (QA), estabilidad visual y página 404 (v1.2.2)
- **Problema:** Tras verificar que `npm run build`, `npm run lint` y Lighthouse arrojaban resultados exitosos, una auditoría técnica y visual exhaustiva sobre las 21 rutas en escritorio (`1280×800`) y móvil (`375×812`) destapó siete anomalías que las herramientas automáticas no pueden detectar:
  1. El logotipo `LOGO.png` (`1181×292 px`, relación 4.04:1) se configuraba con dimensiones cuadradas `192×192`, provocando que la política por defecto `fit: cover` de Sharp recortara silenciosamente las letras laterales ("NUT" y "AL"), dejando solo "RICIC COACH", y desbordara 96 px verticalmente fuera de la cabecera `h-24` sobre el contenido principal.
  2. La imagen principal del Hero en `/` (`cachas.png`) colapsaba a `0 px` de altura en móvil (`< 768px`) debido a que su contenedor padre estaba en una cuadrícula de una columna con hijos con `position: absolute` sin altura intrínseca en flujo.
  3. Los enlaces de retroceso en las 6 subpáginas de `/servicios/*` apuntaban erróneamente a `/` en lugar de `/servicios`.
  4. La inexistencia de `src/pages/404.astro` provocaba que ante cualquier URL errónea el servidor devolviera una página de error en texto plano sin estilos ni navegación.
  5. El menú móvil carecía de listeners para cerrar con tecla `Escape` o al redimensionar a escritorio (`>= 768px`), y el salto de accesibilidad carecía de `tabindex="-1"`.
  6. `ContactForm.jsx` realizaba un aborto silencioso ante envíos compuestos exclusivamente por espacios en blanco (`"   "`), ya que superaban la validación HTML5 `required` pero fallaban el `.trim()`.
  7. Se detectaron saltos de encabezados (`H1` a `H3` sin `H2`) en servicios y contacto.
- **Solución:**
  1. Se recalculó el logotipo a dimensiones proporcionales de alta densidad Retina 2x (**384 × 95 px**, 4.04:1), renderizado a `192×48 px` en escritorio y `160×40 px` en móvil. Esto eliminó el recorte central, anuló el desbordamiento vertical y unificó la caché de salida en un único WebP de **5.0 KB** compartido entre `Layout.astro` y `Footer.astro`.
  2. Se añadieron restricciones de altura mínima responsiva al contenedor del Hero móvil (`min-h-[280px] sm:min-h-[340px] md:min-h-0 h-full overflow-hidden rounded-xl md:overflow-visible md:rounded-none`), recuperando la visibilidad en smartphone sin CLS y preservando la dirección de arte en escritorio (`-rotate-90 scale-150`).
  3. Se corrigieron los enlaces de retorno a `href="/servicios"` en las 6 especialidades.
  4. Se creó `src/pages/404.astro` con directiva `noindex={true}` y 3 CTAs de recuperación (`/`, `/servicios`, `/blog`), generando nativamente `dist/404.html` y elevando el catálogo total a **21 páginas estáticas**.
  5. Se implementaron listeners condicionales de `keydown` y `resize` en `Navbar.jsx` activos exclusivamente con `isOpen === true` (0 listeners globales en reposo) y `tabindex="-1"` en `<main id="main-content">`.
  6. Se introdujo validación reactiva con mensaje explicativo y banner accesible `role="alert"` en `ContactForm.jsx`.
  7. Se normalizó la jerarquía tipográfica secuencial `H1` → `H2` → `H3` para navegación de lectores de pantalla y rastreo semántico SEO.

### 4.10. Integración de Firebase Auth, seguridad SSR y validación en vivo (`v1.3.0` → `v1.3.1`)
- **Problema:** Integrar `firebase/auth` en un sitio estático Astro 7 presenta cinco riesgos técnicos y operativos inmediatos:
  1. **Ejecución en compilación (SSR/SSG):** Incluso las islas marcadas con `client:load` se pre-renderizan en Node.js durante `npm run build`, y Vite incrusta las variables `PUBLIC_*` estáticamente en tiempo de compilación. Llamar a `initializeApp()` o `getAuth()` en el nivel superior del módulo sin credenciales válidas o sin guardia de navegador provocaría fallos en build o discrepancias de hidratación (*hydration mismatch*) en el cliente.
  2. **Entornos sin credenciales `.env` o con Authentication sin inicializar:** Antes de aprovisionar `.env`, `/login` no debía romperse ni quedar en blanco; y una vez creado el proyecto web en Firebase Console, si aún no se ha pulsado *Authentication → Comenzar*, la API Identity Toolkit responde HTTP `400 CONFIGURATION_NOT_FOUND`. Ese código no figura en el `SERVER_ERROR_MAP` de `@firebase/auth`, por lo que el SDK lo normaliza a `auth/configuration-not-found` y caía en el mensaje genérico de respaldo.
  3. **Testabilidad sin dependencias externas:** El proyecto no contaba con suite de pruebas ni librería de DOM simulado (`jsdom`), dificultando validar reglas de negocio de autenticación (validación de correo/contraseña, detección de marcadores de plantilla y traducción de errores Firebase) sin acoplarse a React.
  4. **Seguridad de credenciales, avatares y dependencias:** `.gitignore` no excluía `.env` por defecto; el campo `photoURL` devuelto por proveedores externos requiere validación de esquema; los proyectos nuevos emiten `storageBucket` con sufijo `*.firebasestorage.app` y un campo opcional `measurementId` de Google Analytics; y npm 12 bloqueó scripts `postinstall` heredados (`@firebase/util`, `protobufjs`) por política de seguridad.
  5. **Entorno local en Windows y validación de proveedores OAuth:** Las exclusiones efímeras de puertos TCP de Hyper-V/WinNAT pueden reservar el puerto `4321` (`listen EACCES: permission denied ::1:4321`), y el endpoint heredado `v3/getProjectConfig` omite `idpConfig`, impidiendo comprobar por esa vía si el proveedor Google está habilitado.
- **Solución:**
  1. **Inicialización perezosa solo en navegador (`src/lib/firebase.js`):** `getFirebaseAuth()` comprueba `typeof window === 'undefined'` en primera línea, valida la configuración con `isFirebaseConfigComplete()` y envuelve `initializeApp` / `getAuth` en un bloque `try/catch` que devuelve `null` ante fallos, reutilizando instancias existentes (`getApps()`) para soportar HMR en desarrollo. Se omitió deliberadamente `measurementId` para no añadir telemetría de Firebase Analytics y se alineó `.env.example` a `*.firebasestorage.app`.
  2. **Degradación elegante y paridad SSR/CSR (`src/components/AuthIsland.jsx`):** El estado inicial se deriva de `isFirebaseConfigured()` de forma idéntica en servidor y cliente. Sin `.env`, el formulario muestra un aviso informativo (`role="status"`); con `.env` activo, transita limpiamente a `Comprobando sesión...` y `SESIÓN ACTIVA` tras iniciar sesión. Además, `photoURL` exige el prefijo `https://` junto con `referrerPolicy="no-referrer"`.
  3. **Desacoplamiento en helpers puros (`src/lib/authHelpers.js` + `tests/auth.test.js`):** Se extrajeron `isFirebaseConfigComplete`, `validateLoginInput` y `getAuthErrorMessage` (blindado con `Object.hasOwn` e incorporando `'auth/configuration-not-found'`) a un módulo puro sin dependencias de React ni navegador, habilitando `npm test` mediante `node --test` (4/4 pruebas en verde) con `import.meta.env ?? {}` en `firebase.js`.
  4. **Higiene, aislamiento y cierre en vivo verificados (`v1.3.1`):** Se añadieron `.env` y `.env.*` (preservando `!.env.example`) a `.gitignore`, se documentó la puesta en marcha gratuita en Plan Spark y la alternativa `--port 5173` en `docs/FIREBASE_TUTORIAL.md`, y se verificó en servidor local el ciclo real completo: validación local, `auth/invalid-credential`, inicio de sesión por correo/contraseña, persistencia tras recarga (`onAuthStateChanged`), cierre de sesión, apertura del handler OAuth de Google (`providerId=google.com` confirmado activo vía `v1/accounts:signInWithIdp`) y **0 cargas** de Firebase en `/` (`41` peticiones), `/blog` (`43` peticiones) y en las 20 rutas públicas de `dist/`.

### 4.11. Coherencia de identidad social en pie de página, Schema.org y consolidación documental (`v1.3.2`)
- **Problema:** `src/components/Footer.astro` conservaba enlaces genéricos de marcador de posición (`https://www.instagram.com/` y `https://www.linkedin.com/`) sin perfiles oficiales publicados, mientras `src/components/BaseHead.astro` declaraba únicamente WhatsApp en `sameAs`. Además, el backlog de Fase 2 se había duplicado en tres documentos distintos (`PLAN_FASE_2_EJECUCION.md`, `POST_PRODUCTION_ROADMAP.md` y `QA_AUDIT.md`), aumentando el riesgo de desincronización y enlaces rotos por número de línea.
- **Solución:**
  1. **Paridad 1:1 entre UI y JSON-LD:** Al decidir no publicar Instagram ni LinkedIn por el momento, se eliminaron ambos enlaces placeholder de `src/components/Footer.astro`, dejando exclusivamente el enlace activo de WhatsApp (`https://wa.me/34655397061`) en correspondencia exacta con `sameAs` en `src/components/BaseHead.astro` (`0` apariciones de `instagram.com`/`linkedin.com` en los 21 HTML de `dist/` y JSON-LD validado).
  2. **Fuente única de verdad documental:** Se consolidó el seguimiento operativo de Fase 2 en `docs/PLAN_FASE_2_EJECUCION.md` y se creó `plan.md` en la raíz como guía rápida autocontenida de continuación, eliminando las listas duplicadas y referencias frágiles por línea en `docs/QA_AUDIT.md`.

### 4.12. Despliegue en producción sobre Cloudflare Workers Static Assets (`v1.4.0`)
- **Problema:** Al publicar el sitio estático con la CLI oficial de Cloudflare (`cf`) aparecieron cuatro fricciones técnicas concretas:
  1. **Resolución de versión en npm y `postinstall` de `workerd`:** `npm install cf` bajo Node `24.21.0` resolvió inicialmente `0.15.0` (que carece de `cf deploy ./dist` y del soporte completo de `cloudflare.config.ts`) en lugar de `1.0.0-rc.6` (`latest`, que declara `engines` `^22.23.0 || ^24.22.0 || ^26.12.0`). Además, `npm 12` bloqueó el script `postinstall` de `workerd` (irrelevante para despliegues `assets-only` con `cf deploy ./dist`, que no requieren runtime local).
  2. **Auto-configuración SSR indeseada incluso en `--dry-run`:** Ejecutar `cf deploy --dry-run` sin directorio ni `cloudflare.config.ts` dispara la autodetección de Astro invocando `astro add cloudflare`, lo que modifica dependencias para añadir `@astrojs/cloudflare` y `wrangler` asumiendo renderizado en servidor innecesario para un portal 100% pre-renderizado.
  3. **Desajuste de barras finales y página 404:** Astro compila rutas como `dist/blog/index.html` mientras el sitemap y los enlaces internos emplean rutas limpias sin barra final (`/blog`, `/servicios`). Con el ajuste por defecto `auto-trailing-slash`, el edge emitiría redirecciones `307` en cada visita; además, sin `notFoundHandling: '404-page'`, las rutas inexistentes no servirían `dist/404.html`.
  4. **Origen nuevo en Firebase OAuth:** Al estrenar `https://nutrition-blog.adevdam.workers.dev`, el acceso Email/Contraseña funcionó extremo a extremo contra Firebase (`auth/invalid-credential`), pero **Continuar con Google** devolvió `auth/unauthorized-domain` al no figurar aún el subdominio `workers.dev` en la lista blanca de Firebase Console.
- **Solución:**
  1. Se instaló `cf@^1.0.0-rc.6` como `devDependency`, se añadió `.cloudflare` a `.gitignore` y `eslint.config.js` y se creó `cloudflare.config.ts` sin `entrypoint` (`name: 'nutrition-blog'`, `compatibilityDate: '2026-11-30'`, `assets: { htmlHandling: 'drop-trailing-slash', notFoundHandling: '404-page' }`) junto al script `"deploy": "npm run build && cf deploy ./dist"`.
  2. El despliegue subió los **94 activos estáticos** (`0.00 KiB` de código Worker) a **`https://nutrition-blog.adevdam.workers.dev`**, verificando en producción real HTTP/3 (`alt-svc: h3`), `Cache-Control: public, max-age=31536000, immutable` + `CF-Cache-Status: HIT` en `/_astro/*`, HTTP `200` directo sin redirecciones en todas las rutas canónicas, HTTP `404` en `/_headers` y plantilla corporativa `404.html`.
  3. Se registró `nutrition-blog.adevdam.workers.dev` en *Authentication → Settings → Authorized domains* de Firebase Console; al evaluarse dinámicamente en `getProjectConfig`, el cambio surtió efecto de inmediato sin redespliegue y se verificó en producción el salto limpio del popup de **Continuar con Google** hacia `accounts.google.com/v3/signin/accountchooser` (`prompt=select_account`, `0` errores de consola). Se conservaron `.node-version` (`22.23.4`) y `vercel.json` para portabilidad multi-CDN, quedando como acción externa futura el enlace DNS de `nutricionalcoach.com`.

### 4.13. Token semántico de contraste WCAG AA sobre superficies oscuras (`v1.4.1`)
- **Problema:** Tras alcanzar `100/100` en Performance, Best Practices y SEO en producción (`v1.4.0`), Lighthouse y el análisis matemático de luminancia detectaron que `primary` (`#8B0000`) funciona con contraste AAA (`10.01:1`) sobre fondos blancos (`#FFFFFF`) y como fondo de botones con texto blanco, pero cae a `1.89:1` cuando se usa como texto sobre `secondary` (`#111111`), afectando al enlace activo/hover de `Navbar.jsx` (`/` escritorio `a11y 95`, menú móvil y botón hamburguesa), al CTA *LEER MÁS →* en `/blog` (`a11y 96`), a las migas de pan de `/blog/[slug]`, al hover de `Footer.astro`, a las viñetas de `ServiceCard.astro` (`isDark`) y a las listas en las 6 subpáginas de `/servicios/*`. Además, probar `#EF4444` (`5.02:1` sobre `#111111`) reveló que desciende a `4.48:1` al superponer `hover:bg-white/5` (`#1D1D1D`) en el menú móvil, y `group-hover:text-opacity-80` en `/blog` atenuaba el rojo sobre `#111111` por debajo del umbral AA (`3.83:1`).
- **Solución:**
  1. **Separación de tokens por luminancia de fondo:** Se conservó `'primary': '#8B0000'` sin modificar en `tailwind.config.js` para fondos claros y superficies `bg-primary text-accent` (`10.01:1`), y se añadió `'primary-light': '#F05252'` exclusivamente para textos, bordes activos e indicadores de foco sobre superficies oscuras (`5.43:1` sobre `#111111`, `5.29:1` sobre `bg-primary/15` `#230E0E` y `4.84:1` sobre `hover:bg-white/5` `#1D1D1D`).
  2. **Sustitución selectiva y estado hover de máximo contraste:** Se aplicó `primary-light` en los 11 componentes/páginas afectados sobre `bg-secondary` (dejando intactos los enlaces sobre `bg-accent` en `/servicios/*` y `/blog/[slug]`) y se reemplazó `group-hover:text-opacity-80` por `group-hover:text-accent` (`18.88:1`) en `src/pages/blog/index.astro`. Tras redesplegar con `cf deploy ./dist`, todas las rutas auditadas en Lighthouse alcanzaron **100/100** en Accessibility (móvil y escritorio).

### 4.14. Alineación SEO canónica a coste 0 € y eliminación de redirecciones en `canonical` (`v1.4.2`)
- **Problema:** Al confirmar que el proyecto permanecería en la capa gratuita (`0 €/mes`) sobre `https://nutrition-blog.adevdam.workers.dev` sin adquirir el dominio `.com` (`nutricionalcoach.com` sin registro WHOIS/RDAP activo), surgieron dos incoherencias técnicas reales en producción:
  1. **Origen inexistente en metadatos y sitemap:** `astro.config.mjs`, `public/robots.txt` y cuatro respaldos duplicados en `BaseHead.astro`, `Layout.astro`, `sitemap.xml.js` y `blog/[slug].astro` seguían emitiendo `https://nutricionalcoach.com` en `<link rel="canonical">`, Open Graph, JSON-LD y las `19` URLs de `/sitemap.xml`.
  2. **Desajuste de barra final en `<link rel="canonical">`:** En Astro 7 (`trailingSlash: 'ignore'` por defecto), `Astro.url.pathname` devolvía `/blog/` y `/servicios/` con barra final en compilación estática, mientras que `sitemap.xml.js` y `cloudflare.config.ts` (`htmlHandling: 'drop-trailing-slash'`) operan sobre URLs sin barra final (`/blog`, `/servicios`), provocando que `<link rel="canonical">` y `og:url` apuntaran a rutas que devuelven redirección HTTP `307`.
- **Solución:**
  1. **Fuente única de verdad (`src/lib/site.js`):** Se centralizó `DEFAULT_SITE_URL = 'https://nutrition-blog.adevdam.workers.dev'`, `resolveSiteUrl(site)` y `resolveCanonicalUrl(pathname, site)` (eliminando la barra final en rutas no raíz), cubiertos con pruebas unitarias en `tests/site.test.js` (`node --test`, `7/7` en verde).
  2. **Sincronización integral y preservación de contacto:** `astro.config.mjs`, `Layout.astro`, `BaseHead.astro`, `sitemap.xml.js`, `blog/[slug].astro` y `public/robots.txt` consumen ahora el origen activo gratuito sin barra final (conservando `info@nutricionalcoach.com` únicamente como dirección de correo). Se verificó en producción paridad `1:1` entre `<link rel="canonical">`, `og:url`, `sitemap.xml` (`19/19` URLs), `robots.txt` y `HTTP 200` directo, manteniendo **100/100/100/100** en Lighthouse.

### 4.15. Alta en Google Search Console bajo `workers.dev` y bloqueo de autorización CI/CD (`v1.4.3`)
- **Problema:** Al dar de alta gratuitamente la propiedad pública en **Google Search Console** (`TODO 1B`) y conectar **Workers Builds** (`TODO 1A`) aparecieron tres restricciones reales del entorno:
  1. **Sin verificación DNS sobre `workers.dev`:** al utilizar el subdominio gratuito sin zona DNS propia (`cf zones list` → `0`), Search Console solo admite verificación por **prefijo de URL** (`https://nutrition-blog.adevdam.workers.dev/`), no por registro DNS de dominio.
  2. **Incompatibilidad de `Archivo HTML` con `htmlHandling: 'drop-trailing-slash'`:** Search Console propone como método predeterminado subir `google4280dcef29e034b0.html`, pero Cloudflare Workers Static Assets con `drop-trailing-slash` responde **HTTP `307`** en rutas `/*.html` hacia la URL sin extensión (`/*`), exponiendo la verificación automática a fallos por redirección.
  3. **Bloqueo OAuth + Turnstile en Workers Builds (`TODO 1A`):** `cf builds repos connections replace` falla con `404 [8000008]` y `cf builds workers get` con `404 [12040]` (`0` build tokens) hasta que un usuario humano supera el inicio de sesión con desafío **Turnstile** en Cloudflare Dashboard y autoriza la GitHub App para `Alvar0dev/nutrition-blog` (`gh auth status` local caducado).
- **Solución:**
  1. Se eligió verificación por **Etiqueta HTML** exportando `GOOGLE_SITE_VERIFICATION` en `src/lib/site.js` (cubierta en `tests/site.test.js`, `8/8`) y renderizando `<meta name="google-site-verification" ...>` en `src/components/BaseHead.astro` únicamente cuando `url === ${siteUrl.origin}/` (HTTP `200` directo en `/`, `0` exposición en `/login`).
  2. Tras redesplegar `v1.4.3` (Version ID `8abb99c8-f494-4bb7-a949-4213bfb2c6e3`), Search Console confirmó **Propiedad verificada automáticamente** y aceptó el envío de `/sitemap.xml` (comprobado `HTTP 200` `application/xml` simulando `Googlebot`, quedando en cola su lectura periódica). `TODO 1A` queda documentado como acción dependiente de sesión interactiva humana en Cloudflare + GitHub.

### 4.16. Diagnóstico en vivo de Googlebot y barrera `reCAPTCHA` en Search Console (`2026-12-09`)
- **Problema:** Pasadas 48 horas desde el alta en Search Console (`2026-12-07`), `/sitemap.xml` seguía figurando con `Última lectura` vacía y `Estado: No se ha podido obtener` (`0` páginas descubiertas), por lo que era necesario descartar un error de XML, cabecera CDN o bloqueo edge frente a Googlebot antes de modificar `src/pages/sitemap.xml.js` o `public/_headers`.
- **Diagnóstico y decisión:**
  1. Se auditó `dist/sitemap.xml` (sin BOM, `3,853` bytes, `19` etiquetas `<loc>`) y se consultaron las **19/19 URLs** en producción con `redirect: 'manual'` y `User-Agent: Googlebot/2.1`, obteniendo **`HTTP 200` directo en todas (`non-200: []`)**.
  2. Se ejecutó *Prueba en tiempo real* en Google Search Console sobre `https://nutrition-blog.adevdam.workers.dev/`, donde Googlebot devolvió **`La URL está disponible para Google`** (*La página se puede indexar*). Por ello se decidió **no alterar** `sitemap.xml.js` ni `public/_headers` (sin subida innecesaria de versión).
  3. Al solicitar indexación manual de `/` para acelerar el primer rastreo del sitemap, Search Console presentó un desafío **`reCAPTCHA`**, dejando ese paso y la revalidación final de `/sitemap.xml` pendientes de resolución humana en navegador (mientras Workers Builds mantiene los `3,000` min/mes libres sin usar).

### 4.17. Verificación multi-cuenta en Search Console y descarte de migración a AWS Amplify (`v1.4.4`)
- **Problema:** Al intentar verificar Search Console y conectar Workers Builds desde otra sesión/navegador de usuario (`2026-12-10`), Google solicitó una verificación propia para esa segunda cuenta proponiendo de nuevo descargar un archivo HTML (`307` bajo `drop-trailing-slash`). Además, se evaluó si portar o no el proyecto a **AWS Amplify** frente a Cloudflare Workers Static Assets.
- **Solución y decisión arquitectónica:**
  1. Se confirmó en vivo con *Prueba en tiempo real* que `/sitemap.xml` ya pasa `Obtención de página: Correcto` (`¿Se permite el rastreo?: Sí`, `¿Se permite la indexación?: Sí`) y se reenvió el `2026-12-10`.
  2. Para no revocar la propiedad anterior ni romper la verificación con redirecciones `/*.html`, se amplió `src/lib/site.js` con `GOOGLE_SITE_VERIFICATIONS` (manteniendo `GOOGLE_SITE_VERIFICATION`) y `BaseHead.astro` pasó a emitir ambas etiquetas meta en `/`, desplegado en `v1.4.4` (Version ID `b47a6c2c-fa6b-47f8-af0d-004983f0512c`, `2` etiquetas en `/` y `0` en `/login`) y sincronizado en `main` antes de activar CI/CD.
  3. **Descarte de AWS Amplify en favor de Cloudflare (`0 €/mes`):** tras contrastar la tarifa vigente (Amplify Basic `$0/mes`: `100 GB`/`1M` req CDN/mes con pausa al agotar cuota y tarjeta obligatoria en AWS), se decidió mantener Cloudflare Workers Static Assets (tráfico estático ilimitado sin tarjeta) salvo que en el futuro se incorpore base de datos backend (donde Amplify Basic incluye `1 GB` PostgreSQL + Auth).

### 4.18. Diagnóstico operativo en Search Console, Workers Builds y persistencia de navegador en Windows (`2026-12-11`)
- **Problema:** Al ejecutar la sesión conjunta de revisión en vivo sobre Search Console y Cloudflare Dashboard (`2026-12-11`) aparecieron tres fricciones operativas concretas:
  1. **Cierre efímero del navegador gestionado por CLI en Windows:** al invocar la CLI del navegador sin una ventana GUI principal ya en ejecución, Windows finalizaba el subárbol de procesos al terminar el comando de terminal, dejando la ventana oculta y perdiendo el espacio de pestañas entre rondas (`task space not found`).
  2. **Latencia inicial de rastreo y puerta `reCAPTCHA` en Search Console:** aunque la propiedad `https://nutrition-blog.adevdam.workers.dev/` figuraba verificada (`Propietario verificado` desde el `2026-12-07`, `robots.txt` `Válidas`) y `/sitemap.xml` había superado la *Prueba en tiempo real* (`2026-12-10`), *Estadísticas de rastreo* seguía en `0` solicitudes en los últimos `90` días, `/sitemap.xml` continuaba en `No se ha podido obtener` (`0` páginas descubiertas) y la portada `/` figuraba en *Inspección de URLs* como `La URL no está en Google` (`Último rastreo: N/D`), requiriendo pulsar `SOLICITAR INDEXACIÓN` y superar un `reCAPTCHA` humano.
  3. **Acceso interactivo con Turnstile en Cloudflare Workers Builds (`TODO 1A`):** `cf workers get nutrition-blog` confirmó el servicio en producción activo (`deployed_on: 2026-12-10`) y `cf builds limits get` confirmó cuota gratuita vigente hasta `2026-12-31`, pero `cf builds workers get nutrition-blog` continuó devolviendo `404 [12040]` (`0` build tokens en `cf builds tokens list`), mientras `dash.cloudflare.com/login` mostró el desafío **Turnstile** antes del inicio de sesión necesario para autorizar la GitHub App.
- **Solución y criterio aplicado:**
  1. **Retención explícita del proceso GUI en Windows:** se lanzó el binario GUI en un proceso en segundo plano retenido mediante `Wait-Process`, manteniendo visible el navegador y persistente el espacio multi-pestaña durante toda la sesión colaborativa y cerrando únicamente las pestañas gestionadas al concluir.
  2. **Respeto estricto de barreras humanas y arquitectura intacta (`0 €/mes`):** se documentó el estado verificado en vivo sin alterar código de aplicación ni intentar sortear `reCAPTCHA` o `Turnstile`, preservando la pila **Cloudflare Workers Static Assets** (`0.00 KiB` Worker JS) + **Firebase Spark** (`0 €/mes`) y dejando delimitadas las acciones manuales de navegador para la siguiente sesión.

### 4.19. Activación de Cloudflare Workers Builds (`0 €/mes`) y cuota de Search Console en `workers.dev` (`2026-12-14`)
- **Problema:** Al completar el alta CI/CD y cerrar el seguimiento de Search Console aparecieron cuatro detalles técnicos y operativos concretos:
  1. **Cuenta titular en Cloudflare Dashboard y formulario de Builds:** acceder con una sesión personal secundaria mostraba `No projects found`, por lo que fue necesario cerrar sesión e iniciar en la cuenta titular de `workers.dev` (donde ya estaba autorizada la GitHub App de `Alvar0dev`). En el modal *Connect to a repository*, la UI renombra dinámicamente los inputs de entorno al escribir la clave (`name-<KEY>-0` / `value-<KEY>-0`), deja el botón `Connect` parcialmente fuera de un viewport estándar de `653 px` tras desplegar opciones avanzadas y exige pulsar `Save` en la barra inferior `Unsaved changes` al configurar *Previews Base*.
  2. **Comandos por defecto de Wrangler frente a `cloudflare.config.ts`:** el asistente de Cloudflare Workers Builds pre-rellena `npx wrangler deploy` y `npx wrangler preview`, comandos incompatibles con un proyecto configurado exclusivamente con `cloudflare.config.ts` (`cf@^1.0.0-rc.6`, sin `wrangler.toml`/`wrangler.jsonc`). Además, en pruebas de CLI se comprobó que `cf builds workers get` espera el identificador `script_tag` del Worker en lugar del nombre legible (`nutrition-blog`).
  3. **Cuota diaria restringida de Search Console sobre `*.workers.dev`:** al reintentar `SOLICITAR INDEXACIÓN` tras 48 horas (`2026-12-12` y `2026-12-14`), Search Console devolvió `Cuota superada` sin mostrar `reCAPTCHA`, mientras que la *Prueba en tiempo real* confirmó `La URL está disponible para Google` (`La página se puede indexar`).
- **Solución y decisión arquitectónica:**
  1. **CI/CD nativo en Cloudflare Workers Builds (frente a GitHub Actions):** se eligió la integración nativa de Cloudflare (`Alvar0dev/nutrition-blog`, rama `main`, `3,000` min/mes gratuitos) para evitar mantener archivos `.github/workflows/*.yml` y secretos duplicados en GitHub. Se sustituyeron los comandos por defecto por `npm run build` + `npx cf deploy ./dist` (producción) y `npx cf previews deploy ./dist` (*Previews Base*), con `build_caching_enabled: true`, token dedicado y las `6` variables `PUBLIC_FIREBASE_*` cargadas en ambos entornos.
  2. **Validación real del primer build automático:** el `push` sobre `c326106` disparó el primer despliegue remoto en Node `22.23.4` (`21` páginas construidas en `6.22 s`, `22` archivos nuevos subidos, `72` reutilizados, `0.00 KiB` Worker JS, `Version ID: 6003ef31-caf6-48b5-9d93-cb76e712ec1f`, cachés guardadas y `build_outcome: success`), verificando en vivo `/` (`HTTP 200`, `2` etiquetas de verificación) y `/login` (hidratación real de `AuthIsland` sin avisos de configuración).
  3. **Cierre de Search Console con seguimiento pasivo:** con la propiedad verificada (`Propietario verificado`), `robots.txt` válido y pruebas en tiempo real en verde tanto en `/` como en `/sitemap.xml`, no procede forzar más solicitudes manuales sobre `workers.dev`; el sitemap queda en espera de rastreo periódico orgánico.

### 4.20. Evolución de `/login` a Portal Privado con Cloud Firestore bajo carga diferida y convivencia segura (`2026-12-15` → `2026-12-17`)
- **Problema y dificultades encontradas:** Sustituir el mensaje provisional de `/login` por un portal real de seguimiento nutricional (registro, restablecimiento de contraseña, metas de peso/estatura, check-ins semanales y exportación a WhatsApp) presentó cuatro fricciones técnicas y operativas concretas:
  1. **Aislamiento de bundle (~570 KB de Firestore) y pureza SSR:** importar `firebase/firestore` de forma estática o precargarlo vía Vite habría degradado `/login` sin sesión o filtrado dependencias a las 20 rutas públicas y a builds SSR sin `.env`.
  2. **Usabilidad móvil (`375 px`) e higiene de estado en `AuthIsland.jsx`:** en vista móvil estrecha la rejilla `grid-cols-2` comprimía el campo `<input type="date">` a ~97 px; además `handleSignOut` conservaba activo `showPassword` al volver al formulario y `updateProfile` necesitaba captura no bloqueante tras crear cuenta.
  3. **Firebase compartido (`blog-nutricion`) con *Nutricion Hub Center* (`pacientes`):** al inspeccionar Firebase Console (`2026-12-16`) se descubrió que Cloud Firestore `(default)` (`us-central1`) ya existía bajo plan **Blaze a `$0.00`** con reglas cerradas (`allow read, write: if false;`) protegiendo `pacientes` frente al cliente mientras una API Go en Cloud Run opera con Admin SDK. Pisar reglas a ciegas habría roto o debilitado el cierre de esas colecciones.
  4. **Operativa del editor y *Zona de pruebas de reglas* en Firebase Console (`2026-12-16` → `2026-12-17`):** en automatización Windows, `keyboard.paste` falló con `GetDataObject` (resuelto insertando con `insertText` en CodeMirror); y en la Zona de pruebas, el botón `Descartar` aparecía duplicado entre el aviso superior y `[role="tabpanel"]`, `Tipo de simulación` usa `mat-select` (`#input-method`) y los resultados refrescan bajo banner `(simulación desactualizada)` hasta que emiten `Se rechazó` / `Se autorizó`.
- **Solución y decisión arquitectónica:**
  1. **Aislamiento en dos capas (`React.lazy` + `import('firebase/firestore')`):** `AuthIsland.jsx` carga `ClientPortal.jsx` con `React.lazy` + `Suspense` solo cuando `status === 'authenticated' && user`, y `getFirebaseDb()` (`src/lib/firebase.js`) junto con `src/lib/clientPortalService.js` importan `firebase/firestore` de forma dinámica únicamente en navegador. En `./dist` y en producción sobre `workers.dev` se confirmó `0` referencias Firebase/Firestore en rutas públicas y cero `modulepreload` en `dist/login/index.html` hacia `ClientPortal.*.js` o el chunk diferido de Firestore (`570.2 KB`). Asimismo, en el re-check **Lighthouse `13.9.0`** (`2026-12-18`) sobre `/` y `/blog/*` se mantuvieron intactos `Layout.*.css` y la hidratación accesible de `Navbar.jsx` pese a insights menores (`100–150 ms` CSS y `22 KiB` React sin usar), al lograrse ya **100/100/100/100** con `TBT = 0 ms` y `0` peticiones a Firebase.
  2. **Pureza SSR, responsive móvil y fallback sin pérdida de borrador:** `src/lib/clientPortalHelpers.js` encapsula validaciones, cálculo de IMC/delta y resumen WhatsApp (`19/19` pruebas `node --test`, validando `await getFirebaseDb() === null` en SSR Node); en `ClientPortal.jsx` se cambió la fila fecha/peso a `grid-cols-1 sm:grid-cols-2` (`scrollWidth: 375` sin overflow) manteniendo los datos escritos en pantalla si falla Firestore para enviarlos por WhatsApp, y `AuthIsland.jsx` resetea `showPassword` al cerrar sesión.
  3. **Convivencia segura en Firestore compartido, CRUD en vivo y validación negativa (`2026-12-16` → `2026-12-17`):** tras leer primero las reglas previas, se publicó [`firestore.rules`](../firestore.rules) abriendo exclusivamente `clients/{userId}` y `checkins/{checkinId}` para su dueño autenticado (`request.auth.uid == userId`, `keys().hasOnly(...)` y verificación `request.time`) y conservando `match /{document=**} { allow read, write: if false; }` sobre `pacientes` y el resto del Hub. En *Uso y facturación* se verificó coste real `$0.00` dentro de la cuota gratuita (`50k` lecturas, `20k` escrituras y `20k` eliminaciones diarias), superando la prueba CRUD completa tanto en local como en vivo sobre `workers.dev/login` (`Version ID: f6b86196-5d43-4208-ad91-1dbb703356fe`). El `2026-12-17` en la **Zona de pruebas de reglas** se confirmó el rechazo explícito de lectura anónima en `clients/{uid}`, lectura/borrado cruzado entre UIDs autenticados (`clients/{otroUid}` y `checkins`) y lectura autenticada de `pacientes/{id}`, autorizando únicamente la lectura autenticada de `clients/{uid}` para su propietario.

---

## 5. Métricas consolidadas del sistema (`v1.5.0`)

| Métrica / Auditoría | Valor alcanzado | Estado |
|---|---|---|
| **URL pública en producción** | `https://nutrition-blog.adevdam.workers.dev` (Cloudflare Workers Static Assets, `0.00 KiB` Worker JS, HTTP/3, coste `0 €/mes`) | En vivo (`v1.5.0`, `5bf665f` / `f6b86196-5d43-4208-ad91-1dbb703356fe`) |
| **Lighthouse (4 categorías)** | **100/100** en Performance, Accessibility, Best Practices y SEO (re-check `v1.5.0` el `2026-12-18` en `/` móvil [`0.9 s` / `1.4 s` / `0 ms` / `0`], `/` escritorio [`0.3 s` / `0.3 s` / `0 ms` / `0.015`] y `/blog/la-importancia-del-desayuno` móvil [`0.9 s` / `1.5 s` / `0 ms` / `0.005`], más `v1.4.1` en `/blog`, `/servicios`, `/servicios/asesoramiento` y `/contacto`) | Verificado `100/100` (`v1.5.0`) |
| **TTFB Edge (Cloudflare)** | `40 ms – 310 ms` (`60 ms` en `/` escritorio y `220 ms` en `/` móvil el `2026-12-18`; `270 ms` en `/blog/la-importancia-del-desayuno`) | Óptimo |
| **First Contentful Paint (FCP)** | `0.3 s` en escritorio (`0.2 s` en `v1.4.1`) / `0.9 s` en móvil (`v1.5.0`) | Excelente |
| **Largest Contentful Paint (LCP)** | `0.3 s` (escritorio) / `1.4 s – 1.5 s` (móvil `v1.5.0`) | Excelente |
| **Total Blocking Time (TBT)** | `0 ms` en todas las rutas (móvil y escritorio) | Sin bloqueo |
| **Cumulative Layout Shift (CLS)** | `0 – 0.015` (`v1.5.0`) | Sin saltos visuales |
| **Cabeceras CDN (`_headers`)** | `max-age=31536000, immutable` + `CF-Cache-Status: HIT` en `/_astro/*`; `max-age=0, must-revalidate` en rutas limpias; `/_headers` → `404` | Verificado en vivo |
| **Aislamiento Firebase SDK** | **0 KB** en 20 rutas públicas/404; en `/login` (`noindex`), `ClientPortal.jsx` (`React.lazy`) y `firebase/firestore` se descargan únicamente tras autenticarse (sin `modulepreload` en `dist/login/index.html`) + reglas por UID validadas con CRUD en vivo y 4 pruebas negativas | Aislado y verificado |
| **Pruebas unitarias (`npm test`)** | **19/19** (`node --test`: `7` de Auth + `8` de Portal Cliente/SSR Firestore + `4` de origen/canonical/verificación, `0` dependencias extra) | En verde |
| **Identidad y JSON-LD (`sameAs`)** | `0` enlaces sociales placeholder en `dist/`; paridad 1:1 con WhatsApp en `Footer.astro` y `BaseHead.astro` | Verificado |
| **Páginas estáticas compiladas** | **21 páginas** (incluyendo `/404.html`, `0.00 KiB` Worker JS) | SSG de alta velocidad |
| **Recursos WebP optimizados** | **41 imágenes** generadas automáticamente en `dist/_astro/` (logo unificado 384×95, 5 KB) | Compresión máxima |
| **URLs públicas en Sitemap y Canonical** | **19 URLs** canónicas en `https://nutrition-blog.adevdam.workers.dev` sin barra final ni redirecciones `307` (`Cache-Control: max-age=3600`); Search Console verificado (`robots.txt` válido, *Prueba en tiempo real* OK; `/sitemap.xml` en espera orgánica al `2026-12-18`) | Rastreable y verificado |
| **CI/CD automático** | **Cloudflare Workers Builds** conectado a `Alvar0dev/nutrition-blog` (`main` + *Previews Base*, `npx cf deploy ./dist`, `build_caching_enabled: true`, `6` vars `PUBLIC_FIREBASE_*`, último build `5bf665f` en `success`, `0 €/mes`) | Activo |

