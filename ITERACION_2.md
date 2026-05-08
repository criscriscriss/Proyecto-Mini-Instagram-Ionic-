# Iteración 2 — Documentación Técnica

## Qué se implementó

Esta iteración añadió tres grandes funcionalidades sobre la base existente:

1. **Barra de Stories** con visor a pantalla completa
2. **Sistema de mensajería** entre amigos con polling de notificaciones
3. **Búsqueda de usuarios** por nombre con sugerencias en dropdown

---

## 1. Backend

### 1.1 Nueva tabla: `messages`

**Archivo:** `Backend/insta-api/database/migrations/2026_05_07_000001_create_messages_table.php`

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | bigint PK | Identificador |
| `sender_id` | FK → users | Quien envía |
| `receiver_id` | FK → users | Quien recibe |
| `content` | text | Texto del mensaje |
| `read_at` | timestamp nullable | Nulo = no leído. Se llena al abrir el chat |

Se añadieron índices compuestos en `(sender_id, receiver_id)` y en `receiver_id` para acelerar las consultas de historial y conteo de no leídos.

**Para aplicar:** `php artisan migrate`

---

### 1.2 Modelo `Message`

**Archivo:** `Backend/insta-api/app/Models/Message.php`

- `$fillable`: `sender_id`, `receiver_id`, `content`, `read_at`
- `$casts`: `read_at` se castea a `datetime` para serialización ISO correcta
- Relaciones: `sender()` → `User` (FK sender_id), `receiver()` → `User` (FK receiver_id)

---

### 1.3 `MessageController`

**Archivo:** `Backend/insta-api/app/Http/Controllers/MessageController.php`

| Método | Ruta | Qué hace |
|---|---|---|
| `conversations()` | `GET /api/messages/conversations` | Agrupa todos los mensajes del usuario por interlocutor. Para cada conversación retorna: el objeto `friend` (con profile), el `last_message` y el `unread_count` (mensajes recibidos con `read_at = null`). Ordena por mensaje más reciente. |
| `unreadCount()` | `GET /api/messages/unread` | Cuenta total de mensajes no leídos del usuario actual. Usado por el badge global en la toolbar. |
| `history()` | `GET /api/messages/{user}` | Retorna el historial completo entre el usuario actual y `{user}`, ordenado por `created_at` ASC. Al llamarlo, marca como leídos (`read_at = now()`) todos los mensajes recibidos de ese usuario. |
| `send()` | `POST /api/messages/{user}` | Envía un mensaje. Primero verifica que ambos sean amigos (friendship status = accepted en cualquier dirección). Si no lo son, retorna 403. |
| `markRead()` | `POST /api/messages/{user}/read` | Marca como leída la conversación con ese usuario (todos los mensajes recibidos). |

---

### 1.4 `UserController`

**Archivo:** `Backend/insta-api/app/Http/Controllers/UserController.php`

| Método | Ruta | Qué hace |
|---|---|---|
| `search()` | `GET /api/users/search?q=texto` | Busca usuarios cuyo `name` en la tabla `users` o `username` en `profiles` contenga el término (LIKE %texto%). Excluye al usuario autenticado. Devuelve máximo 10 resultados con `id`, `name`, `username`, `avatar`. |

Se usa `orWhereHas('profile', ...)` para cruzar la búsqueda entre las dos tablas sin un JOIN manual.

---

### 1.5 Método `friendsPosts()` en `PostController`

**Archivo:** `Backend/insta-api/app/Http/Controllers/PostController.php`

**Ruta:** `GET /api/posts/friends`

Busca los IDs de amigos del usuario actual en la tabla `friendships` en ambas direcciones (como `user_id` o como `friend_id`) con status `accepted`. Luego trae los posts de esos IDs y los agrupa por `user_id`, devolviendo un array de objetos `{ user, posts[] }`. Esta estructura es exactamente lo que consume la barra de stories.

> **Nota de orden de rutas:** En `api.php`, la ruta `/posts/friends` se declaró **antes** de `/posts/{post}` para evitar que Laravel interprete "friends" como un ID de post.

---

### 1.6 Rutas actualizadas

**Archivo:** `Backend/insta-api/routes/api.php`

Rutas nuevas añadidas dentro del grupo `auth:sanctum`:

```
GET  /posts/friends              → PostController@friendsPosts
GET  /users/search               → UserController@search
GET  /messages/conversations     → MessageController@conversations
GET  /messages/unread            → MessageController@unreadCount
GET  /messages/{user}            → MessageController@history
POST /messages/{user}            → MessageController@send
POST /messages/{user}/read       → MessageController@markRead
```

El `POST /logout` se movió dentro del grupo `auth:sanctum` para simplificar.

---

## 2. Frontend — Servicios

### 2.1 `Api` service — nuevos métodos

**Archivo:** `Frontend/instaIonic/src/app/services/api.ts`

| Método | HTTP | Descripción |
|---|---|---|
| `getMe()` | GET /me | Obtiene el usuario autenticado actual (necesario en ChatPage para saber el ID propio) |
| `getFriendsPosts()` | GET /posts/friends | Lista de grupos `{user, posts[]}` para la stories bar |
| `searchUsers(query)` | GET /users/search?q= | Búsqueda por nombre/username con parcial |
| `getConversations()` | GET /messages/conversations | Lista de chats con último mensaje y no leídos |
| `getUnreadCount()` | GET /messages/unread | Badge global de mensajes |
| `getMessageHistory(userId)` | GET /messages/{id} | Historial del chat |
| `sendMessage(userId, content)` | POST /messages/{id} | Enviar mensaje |
| `markMessagesRead(userId)` | POST /messages/{id}/read | Marcar como leído |

---

## 3. Frontend — Nuevas páginas

### 3.1 `StoryViewerPage`

**Archivos:** `Frontend/instaIonic/src/app/pages/story-viewer/`

**¿Cómo llega la data?** El FeedPage pasa el array `stories` y el `groupIndex` seleccionado a través del Router state (`router.navigateByUrl('/story-viewer', { state: { stories, groupIndex } })`). No se hace ninguna petición HTTP adicional al abrir el visor.

**Componentes Ionic usados:**
- `IonContent [fullscreen]="true"` — para que la imagen ocupe toda la pantalla incluyendo status bar
- `IonButton fill="clear" color="light"` — botones semitransparentes de navegación y retroceso
- `IonModal [breakpoints] [initialBreakpoint]` — modal de comentarios con bottom sheet al 60% de altura

**Lógica de navegación:**
- `groupIndex` y `postIndex` son índices que se mueven con `prev()` / `next()`
- Al llegar al último post de un grupo, `next()` salta al siguiente grupo
- Al llegar al primer post de un grupo, `prev()` vuelve al grupo anterior en su último post

**Elementos visuales:**
- Fondo: `div.story-bg` con `background-image` y `filter: brightness(0.85)`
- Header: gradiente negro→transparente desde arriba. Muestra back button, avatar, username y puntos indicadores de posición
- Overlay inferior: gradiente transparente→negro desde abajo. Muestra caption, botón like y botón comentar
- Flechas `<` `>`: posicionadas absolutas a los lados, centradas verticalmente

---

### 3.2 `ChatListPage`

**Archivos:** `Frontend/instaIonic/src/app/pages/chat-list/`

**Componentes Ionic usados:**
- `IonSkeletonText [animated]` — placeholders animados mientras carga la lista
- `IonBadge color="danger"` — muestra el número de mensajes no leídos por conversación
- `IonNote` — texto informativo cuando no hay conversaciones
- `IonItem button detail="false"` — ítem clickeable sin la flecha derecha por defecto

**Polling:** En `ngOnInit` se arranca un `setInterval` de 15 segundos que vuelve a llamar a `getConversations()`. En `ngOnDestroy` se limpia con `clearInterval` para no crear memory leaks.

**Navegar al chat:** Al hacer tap en una conversación, navega a `/chat` pasando el objeto `friend` por Router state.

**`formatTime()`:** Función utilitaria que convierte una fecha ISO a texto legible: "ahora", "5m", "2h", o "07/05".

---

### 3.3 `ChatPage`

**Archivos:** `Frontend/instaIonic/src/app/pages/chat/`

**Componentes Ionic usados:**
- `IonContent` con `@ViewChild` — para llamar `scrollToBottom(200)` automáticamente al cargar mensajes o enviar uno nuevo
- `IonFooter` + `IonToolbar` — barra inferior fija para el input de mensaje
- `IonInput` con `(keyup.enter)` — permite enviar con la tecla Enter

**Determinación del ID propio:** Al inicializar llama `api.getMe()` y guarda el `id` en `currentUserId`. Esto permite que `isMine(msg)` compare `msg.sender_id === currentUserId` para saber qué burbuja alinear a la derecha.

**Burbujas:** Dos clases CSS: `.bubble-mine` (color primario, alineado derecha) y `.bubble-theirs` (blanco con sombra, alineado izquierda).

**Polling:** `setInterval` cada 5 segundos llama `getMessageHistory()`. Al abrir el chat, el backend automáticamente marca los mensajes como leídos (en el método `history()` del controller).

---

## 4. Frontend — Feed actualizado

**Archivos:** `Frontend/instaIonic/src/app/pages/feed/`

### 4.1 Stories Bar

Al cargar el feed, además de `getFeed()`, se llama `getFriendsPosts()` y el resultado se guarda en `stories[]`. La barra horizontal se renderiza solo si `stories.length > 0`.

Cada ítem tiene un anillo con gradiente Instagram (naranja→rosa→violeta) usando `background: linear-gradient(...)` sobre `.story-ring`, y adentro `.story-circle` con `border: 2px solid white` para crear el efecto de separación.

Al hacer tap en un ítem, `openStory(i)` navega al StoryViewer pasando el array completo y el índice.

### 4.2 Búsqueda por nombre

Reemplazó el campo numérico "ID usuario". Usa `IonInput` con el evento `(ionInput)` para capturar cada keystroke.

El método `onSearchInput()` emite el valor por un `Subject<string>`. El pipe `.pipe(debounceTime(400), distinctUntilChanged())` espera 400ms sin cambios antes de llamar al backend, y cancela si el valor es igual al anterior. Esto evita llamadas innecesarias mientras el usuario escribe.

Los resultados se muestran en un `div.search-dropdown` posicionado absolutamente debajo del input. Al seleccionar un usuario, se envía la solicitud de amistad automáticamente con `sendFriendRequest()`.

### 4.3 Badge de mensajes

En la toolbar, junto al botón de mensajes, aparece un `IonBadge color="danger"` con el conteo. El polling llama `getUnreadCount()` cada 15 segundos. El badge está oculto con `@if (unreadMessages > 0)`.

### 4.4 Modal de comentarios

El panel de comentarios que era un `div` con `position:fixed` fue reemplazado por `IonModal` con `[breakpoints]="[0, 0.65]"` e `[initialBreakpoint]="0.65"`. Esto da el efecto de bottom sheet nativo de iOS/Android que sube desde abajo al 65% de altura.

### 4.5 Sintaxis moderna de Angular 20

Todos los `*ngIf` y `*ngFor` fueron reemplazados por la nueva sintaxis de control de flujo:
- `*ngIf="condición"` → `@if (condición) { ... }`
- `*ngFor="let x of lista"` → `@for (x of lista; track x.id) { ... }`

El `track` es equivalente al `trackBy` y es obligatorio en Angular 20 con `@for`.

---

## 5. Rutas Angular actualizadas

**Archivo:** `Frontend/instaIonic/src/app/app.routes.ts`

Rutas añadidas:

| Path | Componente | Cómo se llega |
|---|---|---|
| `/story-viewer` | `StoryViewerPage` | Tap en story del feed |
| `/chat-list` | `ChatListPage` | Botón 💬 en toolbar del feed |
| `/chat` | `ChatPage` | Tap en conversación del chat-list |

Todas usan `loadComponent` con import dinámico (lazy loading).

---

## 6. Pasos para levantar después de esta iteración

```bash
# Backend — aplicar la nueva migración
cd Backend/insta-api
php artisan migrate

# Iniciar backend
php artisan serve

# Frontend — no requiere pasos extras, solo levantar
cd Frontend/instaIonic
ionic serve
```

---

## 7. Resumen de archivos nuevos/modificados

### Nuevos
| Archivo | Descripción |
|---|---|
| `Backend/.../migrations/2026_05_07_000001_create_messages_table.php` | Migración tabla messages |
| `Backend/.../Models/Message.php` | Modelo Eloquent de mensajes |
| `Backend/.../Controllers/MessageController.php` | CRUD de mensajes |
| `Backend/.../Controllers/UserController.php` | Búsqueda de usuarios |
| `Frontend/.../pages/story-viewer/story-viewer.page.ts/html/scss` | Visor de stories |
| `Frontend/.../pages/chat-list/chat-list.page.ts/html/scss` | Lista de chats |
| `Frontend/.../pages/chat/chat.page.ts/html/scss` | Conversación individual |

### Modificados
| Archivo | Qué cambió |
|---|---|
| `Backend/.../Controllers/PostController.php` | +`friendsPosts()` |
| `Backend/.../routes/api.php` | +7 rutas nuevas, logout movido al grupo auth |
| `Frontend/.../services/api.ts` | +8 métodos nuevos |
| `Frontend/.../pages/feed/feed.page.ts` | Stories, búsqueda, badge, polling |
| `Frontend/.../pages/feed/feed.page.html` | UI completa rediseñada con @if/@for |
| `Frontend/.../pages/feed/feed.page.scss` | Estilos para stories bar, búsqueda, posts |
| `Frontend/.../app.routes.ts` | +3 rutas nuevas |
