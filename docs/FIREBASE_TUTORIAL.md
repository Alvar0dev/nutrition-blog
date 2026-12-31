# Tutorial de Configuración de Firebase Auth y Cloud Firestore (Plan Gratuito Spark)

Guía paso a paso para crear una cuenta gratuita en **Firebase** (sin tarjeta de crédito), habilitar **Authentication** (Correo/Contraseña y Google), activar **Cloud Firestore** para el seguimiento del cliente y publicar las reglas de seguridad de `/login` en **Nutricional Coach**.

> **Resumen de coste y alcance:** El plan gratuito **Spark** cubre hasta **50.000 usuarios activos mensuales (MAU)** en Authentication y **1 GiB de almacenamiento, 50.000 lecturas/día y 20.000 escrituras/día** en Cloud Firestore sin requerir método de pago ni tarjeta de crédito. Este portal utiliza exclusivamente autenticación y base de datos bajo demanda en el navegador tras iniciar sesión (`0 KB` en rutas públicas).

---

## Ruta rápida

1. Crear el proyecto en Firebase Console dentro del **Plan Spark (Gratis)**.
2. Registrar una aplicación **Web (`</>`)** y obtener el bloque `firebaseConfig`.
3. Activar los proveedores **Correo electrónico / Contraseña** y **Google** en **Authentication**.
4. Crear un usuario de prueba y revisar los **Dominios autorizados** (`localhost` y futuro dominio en producción).
5. Copiar `.env.example` a `.env`, rellenar las 6 variables `PUBLIC_FIREBASE_*` y probar `/login`.
6. Activar **Cloud Firestore** en plan Spark y publicar [`firestore.rules`](../firestore.rules) para aislar la ficha `clients/{uid}` por usuario.

---

## Paso 1: Crear el proyecto gratuito en Firebase

1. Inicia sesión con una cuenta de Google en [Firebase Console](https://console.firebase.google.com/).
2. Haz clic en **Crear un proyecto** (o **Agregar proyecto**).
3. Introduce un nombre identificativo, por ejemplo `nutricional-coach`, y pulsa **Continuar**.
4. **Google Analytics (opcional):** Puedes desactivar Google Analytics para simplificar el alta inicial (no es necesario para Firebase Auth) y pulsar **Crear proyecto**.
5. Espera unos segundos a que finalice el aprovisionamiento y pulsa **Continuar**.
6. Verifica en la esquina inferior izquierda (junto al nombre del proyecto) que el plan activo indica **Spark** (gratuito, sin facturación asociada).

---

## Paso 2: Registrar la aplicación Web y copiar `firebaseConfig`

1. En la vista general del proyecto (**Project Overview**), pulsa el icono **Web (`</>`)** para añadir una aplicación web.
2. Escribe un apodo interno para la app, por ejemplo `nutricional-coach-web`.
3. **No marques** la casilla *"También configura Firebase Hosting para esta app"* (el portal se despliega en Cloudflare Workers Static Assets, Cloudflare Pages o Vercel).
4. Pulsa **Registrar app**.
5. En pantalla aparecerá un bloque JavaScript llamado `firebaseConfig` similar a este:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "nutricional-coach.firebaseapp.com",
  projectId: "nutricional-coach",
  storageBucket: "nutricional-coach.firebasestorage.app",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

6. Guarda estos 6 valores (los necesitarás en el **Paso 5**) y pulsa **Ir a la consola**.
   *(Nota: un `appId` aislado no basta para inicializar el cliente porque `isFirebaseConfigComplete()` exige las claves completas del bloque `firebaseConfig`. Además, si dejaste Google Analytics activado al crear el proyecto, Firebase incluirá un séptimo campo opcional `measurementId`; **se omite deliberadamente** en `.env` porque este portal solo utiliza `firebase/auth` y `firebase/firestore`, evitando cargar telemetría adicional o afectar el rendimiento).*

*(Si en cualquier momento necesitas volver a ver estas claves, entra en **Configuración del proyecto** mediante el icono de engranaje en el menú izquierdo → pestaña **General** → sección **Tus apps**).*

---

## Paso 3: Activar Correo/Contraseña y Acceso con Google

1. En el menú lateral izquierdo, abre **Compilación** (o **Build**) → **Authentication**.
2. Pulsa **Comenzar** (*Get started*).
3. Entra en la pestaña **Sign-in method** (*Método de inicio de sesión*).

### 3.1. Habilitar Correo electrónico / Contraseña
1. Selecciona el proveedor **Correo electrónico / Contraseña** (*Email/Password*).
2. Activa el primer interruptor **Habilitar** (*Enable*).
3. Deja **desactivado** el segundo interruptor (*Vínculo de correo electrónico sin contraseña*), ya que el plan Spark limita ese flujo secundario a 5 correos/día y el portal usa contraseña clásica.
4. Pulsa **Guardar**.

### 3.2. Habilitar Google
1. En la misma pestaña **Sign-in method**, pulsa **Agregar un proveedor nuevo** (*Add new provider*).
2. Elige **Google** y activa el interruptor **Habilitar**.
3. En **Correo electrónico de asistencia del proyecto**, selecciona tu dirección de correo de Google en el desplegable.
4. Pulsa **Guardar**.

---

## Paso 4: Dominios autorizados y usuarios de prueba

### 4.1. Revisar dominios autorizados
Firebase bloquea por seguridad el inicio de sesión con Google desde dominios que no figuren en su lista blanca:

1. Dentro de **Authentication**, ve a la pestaña **Settings** (*Configuración*) → **Authorized domains** (*Dominios autorizados*).
2. Comprueba que `localhost` ya aparece en la lista (permite probar en local sin cambios).
3. **Cuando publiques la web en producción**, recuerda volver aquí y pulsar **Agregar dominio** para añadir:
   - Tu dominio definitivo (por ejemplo, `nutricionalcoach.com` y `www.nutricionalcoach.com`).
   - El subdominio temporal que asigne tu hosting si pruebas antes de apuntar las DNS (por ejemplo, `nutrition-blog.adevdam.workers.dev`, `*.pages.dev` o `*.vercel.app`), introducido sin `https://` ni barra final. *(Este cambio surte efecto de inmediato sin necesidad de recompilar ni redesplegar el sitio, ya que el SDK de Firebase consulta dinámicamente la lista de dominios autorizados vía `getProjectConfig`).*

### 4.2. Dar de alta un cliente / usuario de prueba
1. Ve a **Authentication** → pestaña **Users** (*Usuarios*).
2. Pulsa **Agregar usuario** (*Add user*).
3. Introduce un correo y una contraseña de al menos 6 caracteres y confirma.
   *(Los usuarios que accedan con el botón **Continuar con Google** se crearán automáticamente en esta lista tras su primer acceso).*

---

## Paso 5: Conectar las credenciales en el proyecto local

En la raíz del repositorio existe la plantilla [`.env.example`](../.env.example). El archivo real `.env` está excluido en [`.gitignore`](../.gitignore) para no subir configuraciones locales al repositorio.

### 5.1. Tabla de correspondencia

| Propiedad en `firebaseConfig` | Variable en `.env` | Uso en el proyecto |
|---|---|---|
| `apiKey` | `PUBLIC_FIREBASE_API_KEY` | Identificador público del proyecto web |
| `authDomain` | `PUBLIC_FIREBASE_AUTH_DOMAIN` | Dominio OAuth para popups de Google |
| `projectId` | `PUBLIC_FIREBASE_PROJECT_ID` | Identificador único del proyecto |
| `storageBucket` | `PUBLIC_FIREBASE_STORAGE_BUCKET` | Bucket de almacenamiento asociado (en proyectos nuevos usa el formato `*.firebasestorage.app`) |
| `messagingSenderId` | `PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | ID de mensajería del proyecto |
| `appId` | `PUBLIC_FIREBASE_APP_ID` | Identificador de la app web registrada |

*(Si tu bloque `firebaseConfig` incluye `measurementId`, no hace falta copiarlo a `.env`: el portal prescinde de Firebase Analytics para conservar 0 sobrecarga de tracking y mantener Lighthouse en 100/100).*

### 5.2. Crear `.env` y probar en local

1. Copia la plantilla en la raíz del proyecto:
   ```bash
   cp .env.example .env
   ```
   *(En Windows PowerShell: `Copy-Item .env.example .env`)*
2. Abre `.env` y sustituye los valores de ejemplo por los 6 valores reales del **Paso 2** (sin comillas ni espacios extra). Verifica que Git sigue ignorando el archivo con `git check-ignore -v .env` y que `git status` permanece limpio.
3. Arranca el servidor de desarrollo o genera el build de previsualización:
   ```bash
   npm run dev
   ```
   *(Nota: Astro incrusta las variables `PUBLIC_*` durante el build estático. Si editas `.env` mientras `npm run dev` está abierto, reinicia el servidor; si usas `npm run preview` o deseas confirmar en estático que `dist/login/index.html` pasa a mostrar `Comprobando sesión...` sin el aviso pendiente, ejecuta antes `npm run build` y lee el HTML en UTF-8 para evitar falsos negativos de codificación con tildes en Windows PowerShell 5.1. Si en Windows aparece `listen EACCES: permission denied ::1:4321` por exclusión de puertos Hyper-V/WinNAT, arranca en otro puerto libre como `npm run dev -- --port 5173`; Firebase valida el hostname `localhost`, no el puerto).*
4. Abre `http://localhost:4321/login` (o `http://localhost:5173/login`) en tu navegador:
   - El aviso de *"Configuración de Firebase pendiente (.env)"* habrá desaparecido.
   - Puedes alternar entre **Iniciar sesión**, **Crear cuenta** y **¿Has olvidado tu contraseña?**.
   - Prueba el acceso con el usuario creado en el **Paso 4.2** o con el botón **Continuar con Google**.
   - Verifica que se carga el panel privado de seguimiento (`TU OBJETIVO Y PERFIL`, `NUEVO CHECK-IN SEMANAL`, `HISTORIAL RECIENTE` y botón **CERRAR SESIÓN**).

---

## Paso 6: Activar Cloud Firestore (Plan Spark) y publicar `firestore.rules`

Para que los clientes guarden y consulten su perfil nutricional (`clients/{uid}`) y check-ins semanales (`clients/{uid}/checkins/{id}`) en la nube manteniendo un coste de **`0 €/mes`**:

1. En el menú lateral izquierdo de Firebase Console, abre **Compilación** → **Firestore Database**.
   - **Si ya existe una base de datos `(default)`** (por ejemplo compartida con un backend Admin SDK como *Nutricion Hub Center*): **no** crees otra base de datos ni sustituyas reglas a ciegas; entra directamente en la pestaña **Reglas**, revisa qué colecciones están protegidas y asegúrate de conservar `match /{document=**} { allow read, write: if false; }` junto al bloque `clients/{userId}`.
2. Si el proyecto es nuevo y no tiene Firestore creado, pulsa **Crear base de datos** (*Create database*), selecciona la edición **Standard** (incluida en el plan gratuito **Spark**, o dentro de la cuota sin coste de `$0.00` hasta `50k` lecturas / `20k` escrituras y eliminaciones diarias / `1 GiB`), elige una ubicación cercana en Europa (`eur3` o `europe-southwest1`), selecciona **Iniciar en modo de producción** y pulsa **Crear**.
3. En la pestaña **Reglas** (*Rules*), aplica el contenido de [`firestore.rules`](../firestore.rules) de este repositorio (o despliégalo con Firebase CLI: `firebase deploy --only firestore:rules`), verificando que las reglas exigen:
   - Autenticación obligatoria y coincidencia estricta de propietario (`request.auth != null && request.auth.uid == userId`).
   - Validación de tipos, longitudes máximas y rangos (`targetWeightKg` y `weightKg` entre `30` y `300`, `heightCm` entre `100` y `250`, `adherence` entero `1..10`, `energy` entero `1..5`, fechas `AAAA-MM-DD`).
   - Reglas separadas de `create` y `update` en `checkins/{checkinId}` exigiendo inmutabilidad de `createdAt`/`createdAtMs` y marca temporal de servidor (`updatedAt == request.time`) al editar un registro existente (recuerda volver a pulsar **Publicar** cada vez que modifiques `firestore.rules`).
   - Denegación explícita para cualquier otra colección (`match /{document=**}`).
4. Pulsa **Publicar**. Desde ese momento, el panel `/login` sincroniza perfiles y check-ins al instante en Firestore sin necesidad de recompilar el sitio estático.
   *(Nota de degradación elegante: si Firestore aún no está inicializado en consola o el usuario pierde conexión temporalmente, `ClientPortal.jsx` conserva los datos escritos en pantalla, muestra un aviso contextual en español y permite enviar el check-in completo por WhatsApp con un solo clic).*

---

## Paso 7: Configuración al desplegar en producción (Cloudflare Workers Static Assets / Pages / Vercel)

- **Despliegue directo desde CLI (`npm run deploy` → Cloudflare Workers Static Assets):** `npm run build` lee las 6 variables `PUBLIC_FIREBASE_*` del archivo `.env` local y Vite las incrusta estáticamente en el bundle aislado de `/login` antes de que `cf deploy ./dist` suba los activos. Basta con añadir el subdominio `*.workers.dev` (y el dominio propio cuando se enlace) en **Authentication → Settings → Authorized domains** (efectivo al instante, sin redesplegar).
- **Despliegue automático por Git (Cloudflare Workers Builds / Pages / Vercel):**
  1. Entra en **Settings → Environment Variables** (o *Build variables*) dentro del panel del proveedor.
  2. Añade las mismas 6 variables `PUBLIC_FIREBASE_*` con sus valores reales (para producción y preview).
  3. Lanza un nuevo despliegue (*redeploy*) para que Vite compile el bundle de `/login` con esas variables embebidas.
  4. Verifica que tu dominio público figura en **Authentication → Settings → Authorized domains** en Firebase Console.

---

## Resolución de errores frecuentes

| Síntoma / Error | Causa habitual | Solución |
|---|---|---|
| Sigue apareciendo el aviso `Configuración de Firebase pendiente (.env)` | Alguna clave obligatoria (`API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `APP_ID`) está vacía, conserva valores de plantilla (`tu_api_key`, `tu_app_id`) o no se reinició el build | Revisa `.env`, elimina comillas innecesarias y reinicia `npm run dev` (o vuelve a ejecutar `npm run build`). |
| `La autenticación aún no está activada en la configuración de Firebase` (`auth/configuration-not-found` / HTTP `CONFIGURATION_NOT_FOUND`) | Se registró la app web (`firebaseConfig`), pero aún no se ha inicializado **Authentication** en Firebase Console | Abre **Compilación → Authentication → Comenzar** y habilita los proveedores del **Paso 3**. |
| `Este método de acceso no está habilitado` (`auth/operation-not-allowed`) | Falta activar el proveedor Email/Password o Google en Firebase Console | Completa el **Paso 3** en *Authentication → Sign-in method*. |
| `Este dominio no está autorizado` (`auth/unauthorized-domain`) | Estás probando desde una URL pública (como `*.workers.dev`, `*.pages.dev` o dominio propio) que no figura en la lista blanca | Añade el hostname exacto sin protocolo ni barra final en **Paso 4.1** (*Authorized domains*); se aplica al instante tras recargar `/login` sin necesidad de redesplegar. |
| El navegador bloquea la ventana de Google (`auth/popup-blocked`) | Bloqueador de ventanas emergentes activo | Permite los popups para ese dominio en el navegador e inténtalo de nuevo. |
| `No tienes permisos en Firestore...` (`permission-denied`) o Firestore no inicializado (`failed-precondition`) | Cloud Firestore no se ha creado en Firebase Console o sigue en modo denegado sin publicar [`firestore.rules`](../firestore.rules) | Completa el **Paso 6** publicando `firestore.rules` (o utiliza temporalmente **ENVIAR POR WHATSAPP** sin perder los datos escritos). |

---

## Checklist de verificación

- [ ] Proyecto creado en Firebase Console bajo el **Plan Spark** (gratuito).
- [ ] App Web (`</>`) registrada y 6 valores copiados.
- [ ] Proveedores **Correo electrónico / Contraseña** y **Google** habilitados en *Sign-in method*.
- [ ] **Cloud Firestore** creado en Spark y reglas [`firestore.rules`](../firestore.rules) publicadas.
- [ ] Archivo `.env` creado en local a partir de `.env.example` (sin modificar `.gitignore`).
- [ ] Registro, recuperación de contraseña, creación/edición/exportación CSV de check-ins y cierre de sesión verificados en `/login`.
- [ ] Variables `PUBLIC_FIREBASE_*` y dominio autorizados contemplados para el despliegue en producción.
