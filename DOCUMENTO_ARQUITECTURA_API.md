# Especificación de Arquitectura y Contrato de API: Portafolio & Blog CMS (`blog-cms-frontend` / `cms.core-api`)

Este documento formaliza la arquitectura de interfaz y el contrato de comunicación real del proyecto **Brandon.dev | Portafolio & Blog CMS**, integrado por los repositorios **`blog-cms-frontend`** (cliente en **React 19 + Vite 8**) y **`cms.core-api`** (backend en **FastAPI** con integración de sincronización estática **SSG / API #2** y persistencia en **PostgreSQL (Neon)** en producción con respaldo local en **SQLite**).

Su estructura y rigor metodológico siguen los seis bloques secuenciales, modelos de madurez y directrices de la *Guía Metodológica y Especificación de Arquitectura de APIs: Del Diseño API-First al Contrato de Interfaz*, conservando íntegramente los datos reales observados en el código fuente del proyecto: **6 endpoints exactos**, los estados reales de documento (`BORRADOR` y `PUBLICADO`, más el estado local de editor `NUEVO`), los **5 tipos de bloque** del lienzo, las opciones de estilo y las reglas reales de autenticación y renderizado.

---

## 1. Orientación y Marco Metodológico: El Enfoque API-First y la Anatomía del Contrato

En este proyecto, el frontend desacoplado (`blog-cms-frontend`, desplegado en Vercel: https://blog-cms-frontend-six.vercel.app/) consume la capa de servicios HTTP centralizada en `src/services/api.js`, la cual actúa como la frontera formal entre la interfaz de usuario (`AdminPanel.jsx`, `BlogPage.jsx`) y el servidor backend en FastAPI (`cms.core-api`, desplegado en Render: https://cms-core-api-7vfi.onrender.com/docs, o configurado localmente vía `VITE_API_URL` / `http://127.0.0.1:8000`). En cuanto a almacenamiento, la persistencia en producción corre sobre **PostgreSQL (Neon)** con respaldo local en **SQLite**.

### 1.1 El Dilema Arquitectónico y la Soberanía del Contrato

La separación entre la aplicación React (`blog-cms-frontend`) y el backend FastAPI (`cms.core-api`) evita que la estructura interna de la base de datos o las vistas del navegador dicten acoplamientos rígidos. El CMS adopta una arquitectura desacoplada (*Headless Block CMS*): el backend almacena y entrega documentos como estructuras JSON compuestas por bloques (`canvas_blocks`), mientras el frontend decide su presentación tanto en el editor visual de 3 columnas como en el lector público.

| Dimensión de Diseño | Enfoque Tradicional (Code-First / UI-Driven) | Enfoque API-First Aplicado al Proyecto (`blog-cms-frontend` / `cms.core-api`) |
| :--- | :--- | :--- |
| **Punto de Partida** | Esquema de tablas SQL o vistas HTML acopladas al servidor. | Contrato JSON de documentos, bloques (`canvas_blocks`), estilos (`style_config`) y endpoints bajo `/api/v1/`. |
| **Jerarquía de Desarrollo** | Base de datos $\rightarrow$ Servidor $\rightarrow$ Interfaz de Usuario. | Contrato de API (`/api/v1/documents`, `/api/v1/ssg/*`) $\rightarrow$ Backend FastAPI $\rightarrow$ Consumidores React (`BlogPage`, `AdminPanel`). |
| **Gobernanza de Cambios** | Modificaciones en base de datos rompen endpoints y vistas. | Normalización explícita en cliente (`getDocumentId`, `normalizeDocument`, `normalizeBlockType`) y versionado de ruta `/api/v1/`. |
| **Independencia de Equipos** | Frontend bloqueado hasta existir el backend completo. | La vista pública (`LandingPage`, `BlogPage`) y la consola (`AdminPanel`) operan contra un contrato fijo y manejan errores HTTP uniformemente (`parseResponse`). |

### 1.2 La Anatomía del Contrato de Interfaz

Para gobernar correctamente las transacciones entre el cliente React y el backend FastAPI, el contrato del proyecto se articula en dos niveles normativos:

1. **Invariantes de Entidad (Datos en Reposo o Tránsito):** Reglas obligatorias sobre la estructura del documento (`title`, `slug`, `status`), el orden secuencial de `canvas_blocks` (`order_index`), la presencia de `block_id` y la configuración visual (`DEFAULT_STYLE_CONFIG`).
2. **Condiciones Operativas de Endpoint (Comportamiento en el Tiempo):** Reglas concretas de invocación, tales como métodos HTTP permitidos, requerimiento de cabecera `Authorization` para mutaciones, parámetros de consulta (`?status=`, `?motivo=`), códigos de éxito esperados (`200 OK`, `204 No Content`) y extracción estandarizada de errores (`detail` / `message`).

---

## 2. Paso a Paso de la Construcción del Contrato de Interfaz (Los 6 Bloques Secuenciales)

### 2.1 Bloque 1: Contexto y Objetivo General del Servicio

* **Nombre del Servicio:** API del Headless Block CMS & Pipeline SSG (`cms.core-api` integrado con `blog-cms-frontend` / `Brandon.dev`).
* **Despliegue y Persistencia en Producción:**
  * **Frontend (Vercel):** https://blog-cms-frontend-six.vercel.app/
  * **Backend API / OpenAPI Docs (Render):** https://cms-core-api-7vfi.onrender.com/docs (entorno local por defecto: `VITE_API_URL` o `http://127.0.0.1:8000`)
  * **Base de Datos:** Persistencia en producción sobre **PostgreSQL (Neon)** con respaldo local en **SQLite**.
* **Objetivo Central:** Administrar la creación, lectura, edición y eliminación de artículos técnicos estructurados mediante un lienzo modular por bloques JSON (`canvas_blocks`) con personalización visual (`style_config`), exponer los artículos con estado `PUBLICADO` hacia el portal público de publicaciones, y coordinar el monitoreo y disparo manual de sincronización con el servicio de generación estática (`Sincronización Web - API #2`).
* **Límites Explícitos (¿Qué NO hace?):**
  * **No sirve el contenido estático del portafolio:** Las secciones *Sobre mí*, *Lenguajes & Tecnologías* (`C`, `C++`, `Java`, `Python`, `React`, `FastAPI`, `MySQL`) y *Proyectos Destacados* viven directamente en `src/pages/LandingPage.jsx`.
  * **No renderiza HTML ni estilos visuales:** La API entrega y recibe objetos JSON (`content_payload` y `style_config`); el renderizado visual ocurre en el cliente mediante `src/components/BlockRenderer.jsx`.
  * **No gestiona plantillas independientes (`Template`) ni contratos de metadatos dinámicos.**
  * **No ejecuta flujos de revisión por agente (`EN_REVISION`), archivado terminal (`ARCHIVADO`), WebSockets de previsualización en vivo ni consulta de métricas analíticas.**
* **Consumidores Autorizados / Actores del Sistema:**
  * **Consola de Administración Web (`AdminPanel.jsx`):** Accesible en el cliente mediante el hash `#admin` (o el botón 🔒 en el footer de `LandingPage.jsx`). Realiza lectura completa, creación, edición, eliminación y sincronización SSG.
  * **Portal Público de Publicaciones (`BlogPage.jsx`):** Accesible desde la barra de navegación (`Publicaciones`) o desde la landing. Consume únicamente artículos filtrados por estado `PUBLICADO`.
  * **Servidor / Servicio de Sincronización Web (`API #2` / SSG):** Integrado a través de los endpoints `/api/v1/ssg/status` y `/api/v1/ssg/build` para reflejar los cambios publicados en el sitio estático.

### 2.2 Bloque 2: Glosario de Sustantivos del Dominio

En el código fuente actual del proyecto se identifican exactamente los siguientes sustantivos de dominio:

| Entidad / Sustantivo | Definición en este Contexto | Identificador Primario |
| :--- | :--- | :--- |
| **`Document`** | Unidad de artículo técnico gestionada por el CMS. Contiene título, slug URL, estado operativo (`BORRADOR` o `PUBLICADO`) y una lista ordenada de bloques de contenido. | `id` (normalizado desde `doc.id ?? doc._id ?? doc.document_id` por `getDocumentId`) |
| **`CanvasBlock`** | Componente estructural atómico (`h1`, `h2`, `paragraph`, `code`, `image`) que conforma la secuencia ordenada del lienzo dinámico dentro de un `Document`. | `block_id` |
| **`StyleConfig`** | Objeto de configuración visual embebido en cada `CanvasBlock` que define tipografía, tamaño, espaciado superior e inferior, alineación y color del texto. | Embebido dentro de `CanvasBlock` |
| **`SsgSyncStatus` / Build SSG** | Estado y registro de sincronización del servidor público estático (`Sincronización Web - API #2`), que reporta el conteo de actualizaciones y la marca temporal de la última ejecución. | No posee ID obligatorio en contrato cliente (usa marca temporal y conteo) |

### 2.3 Bloque 3: Gobernanza de Operaciones e Invariantes

**Regla de Oro de la Invarianza:** Todo dato enviado desde la interfaz de administración o recibido desde FastAPI debe respetar las reglas estructurales y operativas del CMS. Si el título o el slug están vacíos en el cliente, la operación se bloquea antes de invocar la API; si el servidor devuelve un código HTTP distinto de `2xx`, `parseResponse()` lanza una excepción con el código de estado y el detalle (`detail` o `message`).

#### Invariantes Reales de la Entidad `Document`

1. **Estados Operativos Reales (`BORRADOR` y `PUBLICADO`):** En la persistencia de la API, un documento opera únicamente con los estados `BORRADOR` o `PUBLICADO`. En `AdminPanel.jsx`, el estado `NUEVO` existe solamente en memoria local antes de guardar por primera vez un artículo en blanco.
2. **Clasificación de Listas en Consola:** Al listar documentos en el panel administrativo:
   * Los documentos publicados son estrictamente aquellos donde `(doc.status || '').toUpperCase() === 'PUBLICADO'`.
   * Cualquier documento cuyo estado sea distinto de `'PUBLICADO'` (por ejemplo `'BORRADOR'`) se agrupa en la sección **Borradores**.
3. **Transición Bidireccional (`BORRADOR` $\leftrightarrow$ `PUBLICADO`):** El editor permite abrir tanto un borrador como un documento ya publicado, editar su título, slug o bloques, y guardarlo indistintamente como `BORRADOR` (*Guardar Borrador*) o como `PUBLICADO` (*Publicar Ahora*) mediante `PUT /api/v1/documents/{documentId}`.
4. **Eliminación Física Permitida en Ambos Estados:** Tanto los documentos en `BORRADOR` como los documentos en `PUBLICADO` cuentan con acción de borrado permanente en `AdminPanel.jsx` mediante `DELETE /api/v1/documents/{documentId}`, previa confirmación explícita (`window.confirm`).
5. **Obligatoriedad de Título y Slug Normalizado:** No se puede crear ni actualizar un documento si `title.trim()` está vacío o si `slug` resulta vacío. Si el usuario no modifica manualmente el slug, este se genera automáticamente mediante `slugify(title)` (minúsculas, sin acentos NFD, solo caracteres `a-z0-9-` y guiones colapsados).
6. **Ordenamiento Determinista y Completitud de Bloques:** Al recibir documentos de la API, `normalizeDocument` ordena `canvas_blocks` ascendentemente por `order_index`. Al guardar (`POST` o `PUT`), cada bloque se reindexa de `0` a `N - 1`, recibe un `block_id` si careciera de él, y fusiona `style_config` con `DEFAULT_STYLE_CONFIG`.
7. **Aislamiento de Lectura Pública:** `BlogPage.jsx` solicita exclusivamente `GET /api/v1/documents?status=PUBLICADO`, garantizando que los documentos en `BORRADOR` no se muestren al lector público.

#### Invariantes de Autorización y Transporte

1. **Lecturas Públicas sin Token:** `GET /api/v1/documents` y `GET /api/v1/ssg/status` se ejecutan con `includeAuth = false` (sin cabecera `Authorization`).
2. **Mutaciones con Bearer Token:** `POST /api/v1/documents`, `PUT /api/v1/documents/{documentId}`, `DELETE /api/v1/documents/{documentId}` y `POST /api/v1/ssg/build` envían desde el frontend `Authorization: Bearer token_admin_123`; no obstante, en el `main.py` actual del backend, `webhook_ssg_build` (`POST /api/v1/ssg/build`) no valida dicha cabecera en el servidor.

### 2.4 Bloque 4: Modelado de Datos, Transiciones de Estado y Estructuras Compuestas

Para describir los campos del proyecto se utiliza la notación estandarizada de la guía:
* `!` Obligatorio (presente siempre en la estructura).
* `?` Opcional (puede omitirse o ser nulo).
* `#` Solo lectura (generado y controlado por el servidor).
* `@` Inmutable tras su creación (si aplica).

#### Ciclo Real de Transición de Estados

$$\text{NUEVO (solo UI local)} \longrightarrow \text{BORRADOR} \longleftrightarrow \text{PUBLICADO} \longrightarrow \text{Eliminado vía DELETE}$$

#### Estructura Interna de las Entidades Reales

1. **Entidad `Document`**
   * `id` / `_id` / `document_id` (`!#` String — normalizado en cliente a `id` mediante `getDocumentId`)
   * `title` (`!` String)
   * `slug` (`!` String — normalizado con `slugify`, formato `a-z0-9-`)
   * `status` (`!` Enum real: `BORRADOR`, `PUBLICADO`)
   * `canvas_blocks` (`!` Array `0..N` de objetos `CanvasBlock`, ordenados por `order_index`)

2. **Entidad `CanvasBlock`**
   * `block_id` (`!` String — UUID v4 vía `crypto.randomUUID()` o fallback `blk_<timestamp>_<random>`)
   * `block_type` (`!` Enum real en creación: `h1`, `h2`, `paragraph`, `code`, `image`; el renderizador también normaliza alias: `heading`, `titulo`, `subheading`, `subtitulo`, `codigo`, `imagen`, `img`, `text`, `p`)
   * `order_index` (`!` Int — índice entero secuencial base `0`)
   * `content_payload` (`!` Object polimórfico según `block_type`):
     * Para `h1` y `h2`: `{ text (! String) }` *(en lectura acepta fallback `content` o `title`)*
     * Para `paragraph`: `{ text (! String) }` *(en lectura acepta fallback `content`)*
     * Para `code`: `{ language (! Enum: python, javascript, jsx, cpp, c, java, sql, bash, json), code (! String) }` *(en lectura acepta fallback `text`)*
     * Para `image`: `{ url (! String URL), alt (? String), caption (? String) }` *(en lectura acepta fallback `src`)*
   * `style_config` (`!` Object `StyleConfig`):
     * `fontFamily` (`!` Enum: `'Inter, sans-serif'`, `'Merriweather, serif'`, `'Fira Code, monospace'`)
     * `fontSize` (`!` String en píxeles, rango en UI `14px`–`42px`, default `'16px'`)
     * `paddingTop` (`!` String en píxeles, rango en UI `0px`–`64px`, paso `2`, default `'12px'`)
     * `paddingBottom` (`!` String en píxeles, rango en UI `0px`–`64px`, paso `2`, default `'12px'`)
     * `textAlign` (`!` Enum: `'left'`, `'center'`, `'right'`, default `'left'`)
     * `color` (`!` Enum hexadecimal en paleta UI: `'#e6f1ff'` Blanco, `'#38bdf8'` Cian, `'#8892b0'` Gris, default `'#e6f1ff'`)

3. **Estructura de Estado / Respuesta SSG (`Sincronización Web - API #2`)**
   * Respuesta flexible soportada por `formatLatestSyncSummary` en `AdminPanel.jsx`:
     * Puede ser un `Array` de registros de sincronización (donde el conteo es `statusData.length` y se toma el último elemento), o
     * Un `Object` con propiedades opcionales: `total` (`? Int`), `timestamp` (`? String`), `created_at` (`? String`), `fecha` (`? String`), `built_at` (`? String`), `motivo` (`? String`), `message` (`? String`).

### 2.5 Bloque 5: Catálogo Centralizado y Diccionario de Tipos de Datos

Para garantizar consistencia entre `src/services/api.js`, `src/pages/AdminPanel.jsx`, `src/pages/BlogPage.jsx` y `src/components/BlockRenderer.jsx`, el diccionario real de campos del sistema es el siguiente:

| Campo | Tipo / Formato | Regla / Restricción Real | Ejemplo Real del Proyecto |
| :--- | :--- | :--- | :--- |
| `id` / `_id` / `document_id` | `string` | Identificador único del documento resuelto en cascada por `getDocumentId`. | `"6750a1b2c3d4e5f678901234"` |
| `title` | `string` | Obligatorio, no vacío tras `.trim()`. | `"Arquitectura limpia con FastAPI y React"` |
| `slug` | `string` | Obligatorio, normalizado por `slugify()` (minúsculas, sin diacríticos, `a-z0-9-`). | `"arquitectura-limpia-fastapi-react"` |
| `status` | `string` | Enumerador real persistido: `BORRADOR` o `PUBLICADO` (`NUEVO` solo en estado local antes de guardar). | `"PUBLICADO"` |
| `canvas_blocks` | `array` | Lista de objetos `CanvasBlock` ordenada ascendentemente por `order_index`. | `[{"block_id": "...", "block_type": "h1", "order_index": 0, ...}]` |
| `block_id` | `string` | UUID generado por `crypto.randomUUID()` o `blk_<ts>_<rand>`. | `"550e8400-e29b-41d4-a716-446655440000"` |
| `block_type` | `string` | Enumerador de presets: `h1`, `h2`, `paragraph`, `code`, `image`. | `"code"` |
| `order_index` | `integer` | Entero $\ge 0$, reindexado secuencialmente `0..N-1` al guardar. | `0` |
| `content_payload` | `object` | Carga útil variable según `block_type` (`text`, `language`/`code`, o `url`/`alt`/`caption`). | `{"language": "python", "code": "app = FastAPI(title=\"Blog CMS API\")"}` |
| `style_config` | `object` | Objeto con 6 propiedades CSS en línea; si faltan, se rellenan con `DEFAULT_STYLE_CONFIG`. | `{"fontFamily": "Inter, sans-serif", "fontSize": "16px", "paddingTop": "12px", "paddingBottom": "12px", "textAlign": "left", "color": "#e6f1ff"}` |
| `fontFamily` | `string` | Fuentes soportadas en inspector: `Inter, sans-serif`, `Merriweather, serif`, `Fira Code, monospace`. | `"Fira Code, monospace"` |
| `fontSize` | `string` | Valor en píxeles (`14px` a `42px`). | `"34px"` |
| `paddingTop` / `paddingBottom` | `string` | Espaciado vertical en píxeles (`0px` a `64px`, incrementos de `2px`). | `"12px"` |
| `textAlign` | `string` | Enumerador: `left`, `center`, `right`. | `"center"` |
| `color` | `string` | Color hexadecimal en UI: `#e6f1ff`, `#38bdf8`, `#8892b0`. | `"#38bdf8"` |
| `motivo` | `string` | Parámetro de consulta en `POST /api/v1/ssg/build`. | `"Sincronización manual desde Consola"` |
| `total` | `integer` | Total de sincronizaciones reportadas por `GET /api/v1/ssg/status` (cuando retorna objeto). | `3` |
| `timestamp` / `created_at` / `fecha` / `built_at` | `string` | Marca temporal devuelta por los endpoints de SSG (`API #2`). | `"2026-12-03T20:30:00Z"` |

### 2.6 Bloque 6: Especificación Estricta de Endpoints y Operaciones

El proyecto consume **exactamente 6 endpoints** definidos en `src/services/api.js`, apuntando en producción al servicio de Render (`https://cms-core-api-7vfi.onrender.com`, documentación interactiva en https://cms-core-api-7vfi.onrender.com/docs) o en desarrollo local a `VITE_API_URL || 'http://127.0.0.1:8000'`, con almacenamiento en **PostgreSQL (Neon)** en producción y respaldo local en **SQLite**. No existen endpoints adicionales implementados en el cliente.

#### Catálogo Completo de Endpoints Reales (`6` Operaciones)

##### 1. Consulta y Listado de Documentos
* **Ruta:** `GET /api/v1/documents`
* **Función cliente:** `getDocuments(status = null)`
* **Actor:** Consola de Administración Web (`AdminPanel.jsx`, sin filtro) y Portal Público (`BlogPage.jsx`, con `?status=PUBLICADO`).
* **Condiciones Operativas:** Sin cabecera `Authorization`, sin cuerpo (`hasBody = false`). Parámetro de consulta opcional `?status=<status>`.
* **Reglas de Negocio:** Si se envía `status=PUBLICADO`, retorna solo los artículos publicados para la vista pública. Si se omite `status`, retorna todos los documentos (`BORRADOR` y `PUBLICADO`) para agruparlos en la barra lateral de `AdminPanel.jsx`.
* **Salida:** `200 OK` con un arreglo JSON de documentos o un objeto envolvente con la clave `documents` o `items`; cada documento es normalizado por `normalizeDocument()`.

##### 2. Creación de Documento
* **Ruta:** `POST /api/v1/documents`
* **Función cliente:** `createDocument(payload)`
* **Actor:** Consola de Administración Web (`AdminPanel.jsx`).
* **Condiciones Operativas:** Cabeceras `Content-Type: application/json` y `Authorization: Bearer token_admin_123`.
* **Payload de Entrada:**
  ```json
  {
    "title": "string",
    "slug": "string",
    "status": "BORRADOR | PUBLICADO",
    "canvas_blocks": [
      {
        "block_id": "string",
        "block_type": "h1 | h2 | paragraph | code | image",
        "order_index": 0,
        "content_payload": {},
        "style_config": {}
      }
    ]
  }
  ```
* **Reglas de Negocio:** Se invoca cuando `currentDocId` es `null`. Puede crear el documento directamente en estado `BORRADOR` (*Guardar Borrador*) o `PUBLICADO` (*Publicar Ahora*). Requiere `title` y `slug` no vacíos.
* **Salida:** `200 OK` o `201 Created` con el documento creado (normalizado por `normalizeDocument()` para obtener `id` y actualizar `currentDocId` en el editor).

##### 3. Actualización de Documento, Lienzo y Estado
* **Ruta:** `PUT /api/v1/documents/{documentId}`
* **Función cliente:** `updateDocument(documentId, payload)`
* **Actor:** Consola de Administración Web (`AdminPanel.jsx`).
* **Condiciones Operativas:** Parámetro de ruta `documentId` codificado con `encodeURIComponent(documentId)`. Cabeceras `Content-Type: application/json` y `Authorization: Bearer token_admin_123`.
* **Payload de Entrada:** Mismo esquema completo `{ title, slug, status, canvas_blocks }` con bloques reindexados secuencialmente.
* **Reglas de Negocio:** Se invoca cuando `currentDocId` ya existe. Permite modificar título, slug, contenido y estilos de `canvas_blocks`, así como cambiar el estado bidireccionalmente entre `BORRADOR` y `PUBLICADO`.
* **Salida:** `200 OK` con el documento actualizado y normalizado.

##### 4. Eliminación Física de Documento
* **Ruta:** `DELETE /api/v1/documents/{documentId}`
* **Función cliente:** `deleteDocument(documentId)`
* **Actor:** Consola de Administración Web (`AdminPanel.jsx`).
* **Condiciones Operativas:** Parámetro de ruta `documentId` codificado con `encodeURIComponent(documentId)`. Cabecera `Authorization: Bearer token_admin_123`, sin cuerpo (`hasBody = false`).
* **Reglas de Negocio:** Disponible tanto para documentos en `BORRADOR` como en `PUBLICADO`. La UI solicita confirmación previa mediante `window.confirm()`. Si el documento eliminado estaba abierto en el lienzo, se reinicia el editor (`resetEditor()`).
* **Salida:** `204 No Content` (interpretado como `null` en `parseResponse`) o `200 OK`.

##### 5. Consulta de Estado de Sincronización Web (API #2)
* **Ruta:** `GET /api/v1/ssg/status`
* **Función cliente:** `getSsgStatus()`
* **Actor:** Consola de Administración Web (`AdminPanel.jsx`).
* **Condiciones Operativas:** Sin cabecera `Authorization`, sin cuerpo. Se invoca automáticamente al montar `AdminPanel` y manualmente mediante el botón *Comprobar Conexión*.
* **Reglas de Negocio:** Permite determinar si el servicio de sincronización estática está `En línea` (verde) o `Sin conexión` (rojo), así como calcular el número de actualizaciones registradas y la marca temporal de la última ejecución.
* **Salida:** `200 OK` con arreglo de sincronizaciones o un objeto con `total` y marca temporal (`timestamp` / `created_at` / `fecha`). En caso de fallo, la barra superior muestra el badge `Sin conexión`.

##### 6. Disparo de Sincronización Estática SSG (API #2)
* **Ruta:** `POST /api/v1/ssg/build`
* **Función cliente:** `triggerSsgBuild(motivo = 'Disparo manual desde Consola')`
* **Actor:** Consola de Administración Web (`AdminPanel.jsx`).
* **Condiciones Operativas:** El cliente envía la cabecera `Authorization: Bearer token_admin_123`, sin cuerpo JSON (`hasBody = false`), con el parámetro de consulta opcional `?motivo=<texto>` (por ejemplo `"Sincronización desde Editor: <título>"` o `"Sincronización manual desde Consola"`). *Nota de implementación:* en el `main.py` actual del backend, la función `webhook_ssg_build` no valida dicha cabecera `Authorization` en el servidor.
* **Reglas de Negocio:** Se ejecuta al pulsar el botón *Sincronizar Sitio Público*. Tras completarse exitosamente, el cliente almacena la última respuesta en `lastSsgBuild` y vuelve a consultar `GET /api/v1/ssg/status`.
* **Salida:** `200 OK` (u otro `2xx`) con metadatos del build (`timestamp`, `created_at`, `fecha`, `built_at`, `motivo` o mensaje).

---

## 3. Matriz de Relevo, Integración y Priorización de Componentes

Aunque el proyecto opera como una arquitectura Frontend React + Backend FastAPI con enlace a un servicio SSG (`API #2`), el flujo de responsabilidades entre componentes sigue la siguiente matriz de relevo:

| Componente / Sistema | Rol en la Arquitectura | Obligación Contractual | Prioridad Operativa |
| :--- | :--- | :--- | :--- |
| **Backend Principal CMS (`cms.core-api` / FastAPI)** | Fuente de Verdad / Servidor de Recursos | Exponer los 4 endpoints de `/api/v1/documents` (validando `Bearer token_admin_123` en escrituras), persistir documentos `BORRADOR` / `PUBLICADO` en PostgreSQL (Neon) o SQLite local y servir `/api/v1/ssg/*` (`webhook_ssg_build` sin validación de cabecera en el `main.py` actual). | **Prioridad 1** |
| **Consola de Administración (`AdminPanel.jsx`)** | Productor y Editor (UI Privada `#admin`) | Construir y reindexar `canvas_blocks`, normalizar `slug`, adjuntar `Authorization` en mutaciones, gestionar `BORRADOR` / `PUBLICADO` y disparar la sincronización SSG. | **Prioridad 2** |
| **Portal Público y Renderizador (`BlogPage.jsx` + `BlockRenderer.jsx`)** | Consumidor de Solo Lectura (UI Pública) | Consultar exclusivamente `?status=PUBLICADO`, interpretar los 5 tipos de bloque (`h1`, `h2`, `paragraph`, `code`, `image`) y aplicar `style_config` de forma segura sin mutar datos. | **Prioridad 2** |
| **Servicio de Sincronización Web (`API #2` / SSG)** | Worker / Servicio Público Estático | Reportar su estado y conteo de builds vía `GET /api/v1/ssg/status` y procesar solicitudes de reconstrucción estática disparadas vía `POST /api/v1/ssg/build?motivo=...`. | **Prioridad 3** |

---

## 4. Patrones de Implementación en Código y Modelos de Madurez

### 4.1 El Modelo de Madurez de Richardson para APIs REST

Evaluando los **6 endpoints reales** implementados en `src/services/api.js`, la API del proyecto se sitúa en el **Nivel 2 (Verbos HTTP y Códigos de Estado)** del Modelo de Madurez de Richardson:

* **Nivel 0 (Superado):** No concentra todas las operaciones en una única ruta con un solo verbo.
* **Nivel 1 (Superado):** Separa los recursos por URI semántica (`/api/v1/documents`, `/api/v1/documents/{documentId}`, `/api/v1/ssg/status`, `/api/v1/ssg/build`).
* **Nivel 2 (Nivel Actual del Proyecto):** Utiliza adecuadamente múltiples métodos HTTP (`GET`, `POST`, `PUT`, `DELETE`) sobre los recursos y códigos de estado HTTP estándar (`200 OK`, `204 No Content`, y manejo de errores `4xx`/`5xx` en `parseResponse`).
* **Nivel 3 - HATEOAS (No Implementado):** Las respuestas JSON no incluyen controles de hipermedios (`_links`) para autodescubrimiento de transiciones; la navegación entre acciones está codificada en los componentes React.

### 4.2 Propiedades Técnicas de los Métodos HTTP en el Proyecto

1. **Seguridad (*Safety*):** `GET /api/v1/documents` y `GET /api/v1/ssg/status` son operaciones seguras de solo lectura que no modifican el estado del servidor ni requieren token de administrador.
2. **Idempotencia (*Idempotency*):**
   * `GET` y `PUT /api/v1/documents/{documentId}` son idempotentes por semántica HTTP (el `PUT` envía la representación completa `{ title, slug, status, canvas_blocks }`, sobrescribiendo el recurso de forma determinista).
   * `DELETE /api/v1/documents/{documentId}` es idempotente en el estado final del recurso (maneja `204 No Content` en el cliente).
   * `POST /api/v1/documents` y `POST /api/v1/ssg/build` **no son idempotentes** en la implementación actual, ya que el cliente todavía no envía cabeceras `Idempotency-Key`.
3. **Caché (*Caching*):** El cliente ejecuta `fetch` directo sin caché local persistente; `BlogPage.jsx` y `AdminPanel.jsx` proveen botones explícitos (*Actualizar* / `↻` y *Comprobar Conexión*) para refrescar el estado desde FastAPI.

### 4.3 Validación de Esquemas, Cliente API y Serialización

En el frontend, `src/services/api.js` encapsula toda la comunicación HTTP y aplica normalización defensiva para garantizar estabilidad entre React y FastAPI:

* `buildHeaders(includeAuth, hasBody)`: Inyecta `Content-Type: application/json` cuando existe payload y `Authorization: Bearer token_admin_123` en operaciones de escritura.
* `parseResponse(response)`: Retorna `null` ante `204 No Content`; para otras respuestas parsea JSON (o texto plano como respaldo) y si `!response.ok`, extrae `data.detail` o `data.message` lanzando `Error("Error <status>: <detail>")`.
* `getDocumentId(doc)` y `normalizeDocument(doc)`: Toleran variantes de clave primaria (`id`, `_id`, `document_id`) y aseguran que `canvas_blocks` sea un arreglo ordenado por `order_index`.

El contrato JSON que el cliente React envía y espera recibir corresponde en el backend FastAPI/Pydantic a la siguiente estructura de esquemas *(inferida directamente del payload real enviado por `AdminPanel.jsx` en líneas 538–552 y consumido por `BlockRenderer.jsx`)*:

```python
from typing import Literal, Any
from pydantic import BaseModel

class StyleConfig(BaseModel):
    fontFamily: str = "Inter, sans-serif"
    fontSize: str = "16px"
    paddingTop: str = "12px"
    paddingBottom: str = "12px"
    textAlign: Literal["left", "center", "right"] = "left"
    color: str = "#e6f1ff"

class CanvasBlock(BaseModel):
    block_id: str
    block_type: Literal["h1", "h2", "paragraph", "code", "image"]
    order_index: int
    content_payload: dict[str, Any]
    style_config: StyleConfig

class DocumentoEntrada(BaseModel):
    title: str
    slug: str
    status: Literal["BORRADOR", "PUBLICADO"]
    canvas_blocks: list[CanvasBlock] = []
```

#### Arquitectura de Presentación que Consume el Contrato (`src/`)

* **`src/App.jsx`:** Enrutador de vistas sin librería externa que alterna entre `landing` (`LandingPage.jsx`), `blog` (`BlogPage.jsx`) y `admin` (`AdminPanel.jsx`, sincronizado con `window.location.hash === '#admin'`).
* **`src/pages/AdminPanel.jsx`:** Estudio de edición visual de 3 columnas:
  1. *Columna Izquierda:* Paleta de 5 bloques (`H1`, `H2`, `Párrafo`, `Código`, `Imagen`) y gestor de archivos dividido en **Borradores** y **Publicados**.
  2. *Columna Central (Live Canvas):* Barra de estado (`NUEVO`, `BORRADOR`, `PUBLICADO`), botones *Guardar Borrador*, *Publicar Ahora*, *Restablecer borrador*, campos de `title` y `slug`, y lienzo interactivo con reordenamiento por botones (`↑`/`↓`) y *Drag & Drop* más edición *inline*.
  3. *Columna Derecha (Inspector de Estilos):* Panel colapsable para ajustar `fontFamily`, `fontSize` (`14px`–`42px`), `paddingTop`/`paddingBottom` (`0px`–`64px`), `textAlign` y `color`, más restauración de estilo por bloque.
* **`src/components/BlockRenderer.jsx`:** Componente compartido entre el *Live Canvas* (sin botón copiar) y el lector de `BlogPage.jsx` (con botón *Copiar* en bloques `code` y manejo de error visual en `image`).

### 4.4 Cuadro Comparativo: REST vs. GraphQL

El proyecto adopta **REST** sobre HTTP por su simplicidad operativa y alineación nativa con FastAPI y OpenAPI:

| Dimensión de Análisis | Enfoque REST Adoptado (`blog-cms-frontend` / `cms.core-api`) | Paradigma GraphQL (Alternativa no usada) |
| :--- | :--- | :--- |
| **Punto de Entrada** | **6 rutas fijas** segmentadas por recurso (`/api/v1/documents`, `/api/v1/ssg/*`). | Un único endpoint centralizado (`/graphql`). |
| **Organización de Datos** | Centrada en el recurso `Document` con bloques JSON embebidos (`canvas_blocks`). | Modelada como grafo declarativo de nodos y aristas. |
| **Control del Dato** | El servidor FastAPI entrega el documento completo; `BlogPage.jsx` filtra únicamente por `?status=PUBLICADO`. | El cliente declara los campos exactos requeridos en cada consulta. |
| **Optimización de Red** | Listado completo de documentos en memoria en `BlogPage` y `AdminPanel`; simple para catálogos medianos, aunque susceptible a *over-fetching* si el volumen crece. | Elimina el *over-fetching* solicitando solo título y resumen en listados y `canvas_blocks` al abrir un artículo. |

---

## 5. Directrices de Gobierno, Mantenimiento y Brechas Observadas

Siguiendo las recomendaciones de gobierno de la guía metodológica y contrastándolas con el estado actual del repositorio, se establecen los siguientes lineamientos:

1. **Inviolabilidad de la Versión `/api/v1/`:** Todas las rutas actuales viven bajo el prefijo `/api/v1/`. Cualquier cambio que altere la estructura obligatoria de `canvas_blocks`, `style_config` o los valores `BORRADOR` / `PUBLICADO` debe mantener compatibilidad hacia atrás o publicarse bajo `/api/v2/`.
2. **Pruebas de Contrato Automatizadas:** Se recomienda incorporar pruebas en el pipeline de CI/CD que validen que los esquemas OpenAPI/Pydantic de FastAPI coincidan exactamente con las estructuras procesadas por `normalizeDocument()` y `BlockRenderer.jsx`.
3. **Resiliencia, Seguridad y Evolución (Brechas Reales Detectadas):**
   * **Gestión de Credenciales:** Actualmente `ADMIN_TOKEN = 'Bearer token_admin_123'` está definido como constante en el código fuente del cliente (`src/services/api.js`). En entornos productivos debe sustituirse por autenticación dinámica con tokens de sesión o JWT emitidos al usuario administrador.
   * **Idempotencia y Concurrencia:** El cliente no envía aún cabeceras `Idempotency-Key` en los `POST` (`/api/v1/documents`, `/api/v1/ssg/build`). Añadirlas evitaría duplicación de documentos o builds ante reintentos de red.
   * **Escalabilidad de Lectura:** Actualmente no se consume un endpoint individual `GET /api/v1/documents/{documentId}` ni paginación por cursor; tanto `BlogPage.jsx` como `AdminPanel.jsx` obtienen la colección completa mediante `GET /api/v1/documents`. Si el número de artículos crece significativamente, incorporar paginación y consulta individual reducirá el consumo de ancho de banda.
   * **Gobernanza de Publicaciones (Opcional a Futuro):** Actualmente los artículos con estado `PUBLICADO` pueden editarse libremente, devolverse a `BORRADOR` o eliminarse con `DELETE`. Si el flujo editorial llegara a requerir trazabilidad histórica, podría introducirse un estado terminal `ARCHIVADO` o restricciones de borrado sin romper el contrato `v1` actual mientras se documente explícitamente.
