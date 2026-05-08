# Documentación del Proyecto Instagram Clone

## Tabla de Contenidos

1. [Visión General](#1-visión-general)
2. [Arquitectura del Sistema](#2-arquitectura-del-sistema)
3. [Backend — Laravel 12 API REST](#3-backend--laravel-12-api-rest)
   - 3.1 [Tecnologías](#31-tecnologías)
   - 3.2 [Base de Datos](#32-base-de-datos)
   - 3.3 [Modelos y Relaciones](#33-modelos-y-relaciones)
   - 3.4 [Endpoints de la API](#34-endpoints-de-la-api)
   - 3.5 [Autenticación](#35-autenticación)
   - 3.6 [Almacenamiento de Archivos](#36-almacenamiento-de-archivos)
4. [Frontend — Angular 20 + Ionic 8](#4-frontend--angular-20--ionic-8)
   - 4.1 [Tecnologías](#41-tecnologías)
   - 4.2 [Estructura de Navegación](#42-estructura-de-navegación)
   - 4.3 [Servicios](#43-servicios)
   - 4.4 [Páginas](#44-páginas)
5. [Flujos Principales](#5-flujos-principales)
   - 5.1 [Registro e Inicio de Sesión](#51-registro-e-inicio-de-sesión)
   - 5.2 [Crear un Post](#52-crear-un-post)
   - 5.3 [Interactuar con el Feed](#53-interactuar-con-el-feed)
   - 5.4 [Sistema de Amistades](#54-sistema-de-amistades)
6. [Configuración y Despliegue Local](#6-configuración-y-despliegue-local)

---

## 1. Visión General

Este proyecto es un clon simplificado de Instagram compuesto por dos aplicaciones separadas:

- **Backend:** API REST desarrollada con Laravel 12 (PHP). Maneja toda la lógica de negocio, acceso a base de datos y almacenamiento de archivos.
- **Frontend:** Aplicación móvil/web desarrollada con Angular 20 e Ionic 8. Consume la API y presenta la interfaz de usuario.

La comunicación entre ambas capas se realiza exclusivamente mediante **peticiones HTTP** usando **JSON** como formato de datos, excepto para subir imágenes donde se usa `multipart/form-data`.

---

## 2. Arquitectura del Sistema

```
┌──────────────────────────────────────────────────────────┐
│                     FRONTEND                             │
│              Angular 20 + Ionic 8                        │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │  Login   │  │   Feed   │  │ New Post │  │ Friends │ │
│  │  Page    │  │   Page   │  │   Page   │  │  Page   │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬────┘ │
│       │              │              │              │      │
│  ┌────▼──────────────▼──────────────▼──────────────▼───┐ │
│  │          Auth Service  |  API Service               │ │
│  └──────────────────────────────────────────────────┬──┘ │
└─────────────────────────────────────────────────────┼────┘
                                                      │
                              HTTP (JSON / FormData)  │
                              Autenticación: Bearer Token
                                                      │
┌─────────────────────────────────────────────────────┼────┐
│                     BACKEND                         │    │
│                   Laravel 12                        │    │
│                                                     │    │
│  ┌────────────────────────────────────────────────┐ │    │
│  │                  routes/api.php                │◄┘    │
│  └────────────────────────┬───────────────────────┘      │
│                           │                              │
│  ┌────────────────────────▼───────────────────────┐      │
│  │              HTTP Controllers                  │      │
│  │  Auth | Post | Comment | Like | Friendship     │      │
│  └────────────────────────┬───────────────────────┘      │
│                           │                              │
│  ┌────────────────────────▼───────────────────────┐      │
│  │              Eloquent Models                   │      │
│  │  User | Profile | Post | Comment | Like |      │      │
│  │  Friendship                                    │      │
│  └────────────────────────┬───────────────────────┘      │
│                           │                              │
│         ┌─────────────────┴────────────┐                 │
│         │                             │                  │
│  ┌──────▼───────┐          ┌──────────▼──────────┐       │
│  │   SQLite DB  │          │  storage/app/public  │       │
│  │  (database)  │          │   (imágenes posts)   │       │
│  └──────────────┘          └─────────────────────┘       │
└──────────────────────────────────────────────────────────┘
```

---

## 3. Backend — Laravel 12 API REST

**Ubicación:** `Backend/insta-api/`  
**URL local:** `http://127.0.0.1:8000`

### 3.1 Tecnologías

| Tecnología | Versión | Uso |
|---|---|---|
| PHP | 8.2+ | Lenguaje del servidor |
| Laravel | 12 | Framework MVC |
| Laravel Sanctum | 4.2 | Autenticación con tokens |
| Eloquent ORM | — | Interacción con la base de datos |
| SQLite | — | Base de datos |

### 3.2 Base de Datos

El proyecto usa **SQLite** por defecto. La base de datos vive en un archivo local en `Backend/insta-api/database/database.sqlite`.

#### Diagrama Entidad-Relación

```
users
  id (PK)
  name
  email (unique)
  password
  email_verified_at
  remember_token
  created_at / updated_at

  ├──1:1──► profiles
  │           id (PK)
  │           user_id (FK → users)
  │           username (unique)
  │           avatar (nullable)
  │           bio (nullable)
  │           website (nullable)
  │           created_at / updated_at
  │
  ├──1:N──► posts
  │           id (PK)
  │           user_id (FK → users)
  │           image       ← ruta al archivo en storage
  │           caption (nullable)
  │           created_at / updated_at
  │
  │           ├──1:N──► comments
  │           │           id (PK)
  │           │           user_id (FK → users)
  │           │           post_id (FK → posts)
  │           │           content
  │           │           created_at / updated_at
  │           │
  │           └──1:N──► likes
  │                       id (PK)
  │                       user_id (FK → users)
  │                       post_id (FK → posts)
  │                       created_at / updated_at
  │
  └──N:M──► friendships
              id (PK)
              user_id (FK → users)    ← quien envía
              friend_id (FK → users)  ← quien recibe
              status (pending | accepted | blocked)
              created_at / updated_at
              UNIQUE(user_id, friend_id)
```

### 3.3 Modelos y Relaciones

#### User
- `hasOne(Profile)` — cada usuario tiene un perfil
- `hasMany(Post)` — cada usuario puede tener muchos posts
- `hasMany(Like)`
- `hasMany(Comment)`
- `hasMany(Friendship, 'user_id')` — amistades que envió
- `hasMany(Friendship, 'friend_id')` — amistades que recibió

#### Post
- `belongsTo(User)`
- `hasMany(Comment)`
- `hasMany(Like)`

#### Comment
- `belongsTo(User)`
- `belongsTo(Post)`

#### Like
- `belongsTo(User)`
- `belongsTo(Post)`

#### Friendship
- `belongsTo(User, 'user_id')` — el remitente
- `belongsTo(User, 'friend_id')` — el receptor

### 3.4 Endpoints de la API

Prefijo base: `/api`

#### Rutas Públicas (sin autenticación)

| Método | Ruta | Controlador | Descripción |
|---|---|---|---|
| POST | `/register` | `AuthController@register` | Crear cuenta nueva |
| POST | `/login` | `AuthController@login` | Iniciar sesión |

#### Rutas Protegidas (requieren `Authorization: Bearer {token}`)

**Sesión**

| Método | Ruta | Controlador | Descripción |
|---|---|---|---|
| POST | `/logout` | `AuthController@logout` | Cerrar sesión |
| GET | `/me` | `AuthController@me` | Obtener usuario actual |

**Posts**

| Método | Ruta | Controlador | Descripción |
|---|---|---|---|
| GET | `/posts` | `PostController@index` | Feed paginado (20 por página) |
| POST | `/posts` | `PostController@store` | Crear nuevo post |
| GET | `/posts/{post}` | `PostController@show` | Obtener un post |
| DELETE | `/posts/{post}` | `PostController@destroy` | Eliminar post (solo propietario) |

**Comentarios**

| Método | Ruta | Controlador | Descripción |
|---|---|---|---|
| GET | `/posts/{post}/comments` | `CommentController@index` | Listar comentarios |
| POST | `/posts/{post}/comments` | `CommentController@store` | Crear comentario |

**Likes**

| Método | Ruta | Controlador | Descripción |
|---|---|---|---|
| POST | `/posts/{post}/like` | `LikeController@like` | Dar like |
| DELETE | `/posts/{post}/like` | `LikeController@unlike` | Quitar like |

**Amistades**

| Método | Ruta | Controlador | Descripción |
|---|---|---|---|
| POST | `/users/{user}/friend` | `FriendshipController@send` | Enviar solicitud |
| GET | `/friends` | `FriendshipController@myFriends` | Listar amigos aceptados |
| POST | `/friendships/{friendship}/accept` | `FriendshipController@accept` | Aceptar solicitud |
| GET | `/friendships/pending` | `FriendshipController@pending` | Solicitudes recibidas pendientes |

#### Ejemplos de Payloads

**POST `/register`**
```json
{
  "name": "Juan Pérez",
  "email": "juan@email.com",
  "password": "secreto123",
  "username": "juanperez"
}
```

**POST `/login`**
```json
{
  "email": "juan@email.com",
  "password": "secreto123"
}
```

**Respuesta de login/register**
```json
{
  "token": "1|abc123...",
  "user": {
    "id": 1,
    "name": "Juan Pérez",
    "email": "juan@email.com",
    "profile": {
      "username": "juanperez",
      "avatar": null,
      "bio": null
    }
  }
}
```

**POST `/posts`** (multipart/form-data)
```
image:   [archivo binario]
caption: "Descripción del post"
```

**GET `/posts`** (respuesta)
```json
{
  "current_page": 1,
  "data": [
    {
      "id": 5,
      "user_id": 1,
      "image": "posts/foto.jpg",
      "caption": "Mi foto",
      "created_at": "2026-05-07T12:00:00.000000Z",
      "user": {
        "id": 1,
        "name": "Juan Pérez",
        "profile": { "username": "juanperez", "avatar": null }
      },
      "likes": [...],
      "comments": [...]
    }
  ],
  "last_page": 3,
  "total": 50
}
```

### 3.5 Autenticación

El backend usa **Laravel Sanctum** con tokens de acceso personal (no sesiones de cookie).

**Flujo:**
1. El usuario hace `POST /login` → el backend crea y retorna un token (`1|abc123...`).
2. El frontend guarda ese token en `localStorage`.
3. Cada petición protegida incluye el header: `Authorization: Bearer 1|abc123...`.
4. El backend valida el token con el middleware `auth:sanctum`.
5. Al hacer `POST /logout`, el token se elimina de la base de datos.

### 3.6 Almacenamiento de Archivos

Las imágenes de los posts se guardan en `Backend/insta-api/storage/app/public/posts/`.

Para que las imágenes sean accesibles desde el navegador, Laravel crea un enlace simbólico: `public/storage` → `storage/app/public`.

La URL pública de una imagen es:
```
http://127.0.0.1:8000/storage/{post.image}
```
Ejemplo: `http://127.0.0.1:8000/storage/posts/foto.jpg`

---

## 4. Frontend — Angular 20 + Ionic 8

**Ubicación:** `Frontend/instaIonic/`  
**URL local:** `http://localhost:8100` (por defecto en Ionic)

### 4.1 Tecnologías

| Tecnología | Versión | Uso |
|---|---|---|
| Angular | 20 | Framework SPA |
| Ionic | 8 | Componentes UI móvil |
| TypeScript | — | Tipado estático |
| RxJS | 7.8 | Programación reactiva (Observables) |
| Capacitor | 7 | Acceso a APIs nativas (cámara) |

### 4.2 Estructura de Navegación

```
/                 → redirige a /login
/login            → LoginPage (también maneja registro)
/feed             → FeedPage (pantalla principal)
/new-post         → NewPostPage (crear publicación)
/friends          → FriendsPage (gestión de amistades)
/home             → HomePage
```

No existe guardia de ruta implementada actualmente. El token se comprueba manualmente en cada servicio.

### 4.3 Servicios

Los servicios viven en `Frontend/instaIonic/src/app/services/`.

#### Auth Service (`auth.ts`)

Gestiona la autenticación del usuario.

```typescript
// URL base
http://127.0.0.1:8000/api/

// Métodos disponibles
login(email: string, password: string): Observable<any>
  → POST /login

register(data: object): Observable<any>
  → POST /register

logout(): void
  → Elimina el token de localStorage

logoutRemote(): Observable<any>
  → POST /logout (invalida el token en el servidor)

setToken(token: string): void
  → Guarda token en localStorage bajo la clave 'token'

getToken(): string | null
  → Lee token de localStorage
```

#### API Service (`api.ts`)

Gestiona todas las peticiones a recursos de la app. Añade automáticamente el header de autorización usando el token guardado.

```typescript
// URL base
http://127.0.0.1:8000/api/

// Posts
getFeed(): Observable<any>
  → GET /posts

createPost(file: File, caption: string): Observable<any>
  → POST /posts (FormData)

// Likes
likePost(postId: number): Observable<any>
  → POST /posts/{id}/like

// Comentarios
getComments(postId: number): Observable<any>
  → GET /posts/{id}/comments

commentPost(postId: number, content: string): Observable<any>
  → POST /posts/{id}/comments

// Amistades
sendFriendRequest(userId: number): Observable<any>
  → POST /users/{id}/friend

getFriends(): Observable<any>
  → GET /friends

getPendingFriendRequests(): Observable<any>
  → GET /friendships/pending

acceptFriendship(friendshipId: number): Observable<any>
  → POST /friendships/{id}/accept
```

### 4.4 Páginas

#### LoginPage (`pages/login/`)

**Propósito:** Pantalla de entrada a la app.

**Funcionalidad:**
- Segmento de alternancia entre "Login" y "Register"
- **Login:** campos email y password
- **Register:** campos email, password, name, username
- Al éxito → guarda token → navega a `/feed`
- Muestra mensajes de error en caso de fallo

#### FeedPage (`pages/feed/`)

**Propósito:** Pantalla principal con el feed de publicaciones.

**Funcionalidad:**
- Carga y muestra todos los posts paginados al inicializar
- Cada post muestra: avatar + username del autor, imagen, caption, contador de likes, comentarios
- Botón de like/unlike por post
- Sección de comentarios por post (carga bajo demanda)
- Input para agregar amigos ingresando su ID de usuario
- Botones de navegación: "Crear Post" → `/new-post`, "Amigos" → `/friends`
- Botón de logout (invalida token en servidor y redirige a `/login`)
- La URL base de imágenes es `http://127.0.0.1:8000/storage/`

#### NewPostPage (`pages/new-post/`)

**Propósito:** Crear una nueva publicación.

**Funcionalidad:**
- Selección de imagen mediante:
  - `<input type="file">` para elegir desde galería (web)
  - Capacitor Camera API para abrir cámara nativa (móvil)
- Preview de la imagen seleccionada antes de publicar
- Campo de caption (descripción)
- Al confirmar → `POST /posts` con FormData → navega a `/feed`
- Convierte DataURL (Capacitor) a `File` antes de enviar

#### FriendsPage (`pages/friends/`)

**Propósito:** Gestión del sistema de amistades.

**Funcionalidad:**
- Al inicializar carga en paralelo:
  - Lista de amigos aceptados (`GET /friends`)
  - Lista de solicitudes pendientes recibidas (`GET /friendships/pending`)
- Muestra ambas listas separadas
- Botón "Aceptar" en cada solicitud pendiente → `POST /friendships/{id}/accept`

---

## 5. Flujos Principales

### 5.1 Registro e Inicio de Sesión

```
Usuario                    Frontend                        Backend
   │                          │                               │
   │── Ingresa datos ─────────►│                               │
   │                          │── POST /register ────────────►│
   │                          │   { name, email,              │
   │                          │     password, username }      │
   │                          │                               │──► Crea User + Profile
   │                          │                               │──► Crea token Sanctum
   │                          │◄── { token, user } ──────────│
   │                          │                               │
   │                          │── localStorage.setItem(token) │
   │                          │── navega a /feed ─────────────│
   │◄── Pantalla Feed ────────│                               │
```

### 5.2 Crear un Post

```
Usuario                    Frontend                        Backend
   │                          │                               │
   │── Selecciona imagen ─────►│                               │
   │── Escribe caption ───────►│                               │
   │── Pulsa Publicar ────────►│                               │
   │                          │── POST /posts ───────────────►│
   │                          │   FormData:                   │
   │                          │   { image: File,              │
   │                          │     caption: string }         │
   │                          │   Header: Bearer {token}      │
   │                          │                               │──► Guarda imagen en storage/posts/
   │                          │                               │──► Crea registro en posts
   │                          │◄── { post } ─────────────────│
   │                          │                               │
   │                          │── navega a /feed              │
   │◄── Feed actualizado ─────│                               │
```

### 5.3 Interactuar con el Feed

```
Usuario                    Frontend                        Backend
   │                          │                               │
   │── Abre Feed ─────────────►│                               │
   │                          │── GET /posts ────────────────►│
   │                          │   Header: Bearer {token}      │
   │                          │                               │──► Retorna posts con user.profile,
   │                          │                               │    likes, comments (paginado 20)
   │                          │◄── { data: [...posts] } ─────│
   │◄── Lista de posts ───────│                               │
   │                          │                               │
   │── Pulsa ♥ en post X ────►│                               │
   │                          │── POST /posts/X/like ────────►│
   │                          │                               │──► Crea Like (firstOrCreate)
   │                          │◄── { message: "liked" } ─────│
   │◄── Contador +1 ──────────│                               │
   │                          │                               │
   │── Escribe comentario ────►│                               │
   │── Pulsa Comentar ────────►│                               │
   │                          │── POST /posts/X/comments ────►│
   │                          │   { content: "..." }          │
   │                          │                               │──► Crea Comment
   │                          │◄── { comment } ──────────────│
   │◄── Comentario aparece ───│                               │
```

### 5.4 Sistema de Amistades

```
Usuario A                  Frontend                        Backend                  Usuario B
   │                          │                               │                          │
   │── Ingresa ID de B ───────►│                               │                          │
   │── Pulsa Agregar ─────────►│                               │                          │
   │                          │── POST /users/B/friend ──────►│                          │
   │                          │   Header: Bearer {tokenA}     │                          │
   │                          │                               │──► Crea Friendship       │
   │                          │                               │    { user_id: A,         │
   │                          │                               │      friend_id: B,       │
   │                          │                               │      status: pending }   │
   │                          │◄── { friendship } ───────────│                          │
   │◄── Solicitud enviada ────│                               │                          │
   │                          │                               │                          │
   │                          │          [Usuario B revisa sus solicitudes]              │
   │                          │                               │◄─ GET /friendships/pending │
   │                          │                               │──► Retorna solicitudes   │
   │                          │                               │    de A a B              │
   │                          │                               │─────────────────────────►│
   │                          │                               │                          │
   │                          │                               │◄─ POST /friendships/X/accept│
   │                          │                               │──► status = accepted     │
   │                          │                               │─────────────────────────►│
   │                          │                               │          ✓ Ahora son amigos│
```

---

## 6. Configuración y Despliegue Local

### Requisitos Previos

- PHP 8.2+
- Composer
- Node.js 18+
- npm
- Ionic CLI (`npm install -g @ionic/cli`)

### Iniciar el Backend

```bash
cd Backend/insta-api

# Instalar dependencias PHP
composer install

# Configurar entorno
cp .env.example .env
php artisan key:generate

# Crear base de datos y ejecutar migraciones
php artisan migrate

# Crear enlace simbólico para imágenes
php artisan storage:link

# Iniciar servidor
php artisan serve
# → API disponible en http://127.0.0.1:8000
```

### Iniciar el Frontend

```bash
cd Frontend/instaIonic

# Instalar dependencias Node
npm install

# Iniciar servidor de desarrollo
ionic serve
# → App disponible en http://localhost:8100
```

### Variables de Entorno (Backend)

El archivo `.env` ya viene preconfigurado para desarrollo local con SQLite. Los valores más relevantes:

```env
APP_URL=http://localhost
DB_CONNECTION=sqlite
FILESYSTEM_DISK=local
```

No se requiere base de datos externa (MySQL, PostgreSQL) para el desarrollo local.

### Notas Importantes

- Las URLs del backend (`http://127.0.0.1:8000`) están **hardcodeadas** en los servicios del frontend. Si cambias el puerto del servidor Laravel, debes actualizar los archivos `src/app/services/auth.ts` y `src/app/services/api.ts`.
- El CORS está configurado en el backend via `config/cors.php` para permitir peticiones desde el frontend local.
- Las imágenes se sirven desde `http://127.0.0.1:8000/storage/posts/{nombre_archivo}`. El comando `php artisan storage:link` debe ejecutarse una sola vez para que esto funcione.
