# Auditoría técnica y arquitectónica

## Resultado general

El proyecto compila y funciona con los datos actuales, pero la arquitectura declarada no coincide del todo con la implementada. Los principales riesgos son la exposición de contraseñas, la falta del mock API en Git y la concentración de lógica en vistas demasiado grandes.

## Validaciones realizadas

- `npm run typecheck`: correcto.
- `npm run test`: 7 pruebas correctas, todas de autenticación.
- `npm run build`: correcto.
- Integración real con `json-server`: búsqueda, autenticación y paginación responden correctamente.

## Errores y mejoras prioritarias

### 1. [Crítico] El backend simulado no está versionado

`mock-api/` está ignorado en `.gitignore` y `git ls-files` confirma que `db.json` no pertenece al repositorio. Un clon limpio no puede ejecutar `npm run dev:api`, aunque README y `package.json` dependen de él.

Debe versionarse una base inicial o generarse mediante un script o seed reproducible.

Evidencias:

- `.gitignore:49`
- `package.json:9`
- `README.md:68`

### 2. [Crítico si sale de un entorno demo] Las contraseñas están expuestas

El login envía usuario y contraseña en una query GET en `authApi.ts`, por lo que la contraseña queda en la URL, logs y herramientas de red.

Además, `fetchUsersCollection()` descarga `/users` completo para resolver autores. La respuesta real contiene las contraseñas de todos los usuarios, aunque el tipo TypeScript utilizado por el frontend no declare ese campo.

Evidencias:

- `src/features/auth/infrastructure/authApi.ts:12`
- `src/shared/lib/usersApi.ts:26`

### 3. [Alto] Las vistas pertenecen al feature equivocado

Login, Home y detalle están dentro de `features/router/ui`. Esto convierte al router en un feature central que conoce auth, posts y comments.

En una arquitectura screaming deberían estar aproximadamente en:

- `features/auth/ui/LoginView.vue`
- `features/posts/ui/HomeView.vue`
- `features/posts/ui/PostDetailView.vue`
- El router debería limitarse a composición de rutas y guards.

### 4. [Alto] El dominio depende de infraestructura compartida

`post.ts` y `comment.ts` importan `UserProfile` desde `shared/lib/usersApi.ts`. Una entidad de dominio no debería depender de un archivo de acceso a API.

El perfil debe vivir en un contrato de dominio compartido o en un feature `users`.

Evidencias:

- `src/features/posts/domain/post.ts:1`
- `src/features/comments/domain/comment.ts:1`
- `src/shared/lib/usersApi.ts`

### 5. [Alto] `PostDetailView` concentra demasiadas responsabilidades

`PostDetailView.vue` tiene 1.063 líneas y administra:

- Carga de post y comentarios.
- Paginación.
- Sesión y ownership.
- Creación, edición y borrado.
- Concurrencia mediante IDs manuales.
- Validación, errores, foco y presentación.

Conviene extraer composables o controladores como:

- `usePostDetail`
- `useCommentsPagination`
- `useCommentComposer`
- `useCommentManagement`

Evidencia:

- `src/features/router/ui/views/PostDetailView.vue`

### 6. [Alto] No está implementada la carga infinita requerida

`TASKS.md` pide utilizar `IntersectionObserver`, pero la vista utiliza botones Previous/Next. Es una desviación funcional, no sólo arquitectónica.

Evidencias:

- `TASKS.md:91`
- `src/features/router/ui/views/PostDetailView.vue:653`

### 7. [Medio-alto] La búsqueda remota tampoco pagina realmente en la UI

`searchPosts()` solicita secuencialmente todas las páginas del servidor y después Home vuelve a paginar localmente. El contrato funciona con los datos actuales, pero escala mal.

La página actual debería formar parte de la consulta remota.

Evidencia:

- `src/features/posts/application/searchPosts.ts:8`

### 8. [Medio] Falta el debounce especificado

La búsqueda sólo se ejecuta al enviar el formulario. Tampoco se deshabilita el botón mientras hay una búsqueda activa.

Los IDs de petición evitan pintar respuestas antiguas, pero no cancelan ni reducen peticiones. Sería mejor utilizar debounce y `AbortController`.

Evidencias:

- `TASKS.md:71`
- `src/features/router/ui/views/HomeView.vue:70`
- `src/features/router/ui/views/HomeView.vue:213`

### 9. [Medio] No hay validación de respuestas en runtime

`requestJson<T>` hace un cast directo a `T`. Si el servidor devuelve una estructura inesperada, el fallo aparece posteriormente como un error genérico.

Los DTO externos deberían validarse y normalizarse en infraestructura.

Evidencia:

- `src/shared/lib/http.ts:57`

### 10. [Medio] El cliente HTTP carece de cancelación, timeout y manejo consistente de parsing

Una respuesta declarada como JSON pero inválida lanza un `SyntaxError`, no un `HttpError`. Tampoco hay timeout ni señal de cancelación.

Además, fusionar `options.headers` mediante spread no preservaría correctamente una instancia de `Headers`.

Evidencias:

- `src/shared/lib/http.ts:33`
- `src/shared/lib/http.ts:57`

### 11. [Medio] La cobertura de pruebas es insuficiente

Sólo existe `manageAuthSession.spec.ts`. Faltan pruebas para:

- Router guards y expiración.
- Cliente HTTP y errores.
- Normalización y paginación.
- Búsqueda y filtros.
- Ownership y mutaciones.
- Componentes y flujos completos.
- Integración con el contrato de `json-server`.

Evidencia:

- `src/features/auth/application/manageAuthSession.spec.ts`

### 12. [Medio] Faltan controles automáticos de calidad

No hay ESLint, Prettier, comprobación de arquitectura, cobertura mínima, pruebas E2E ni configuración CI.

El build verde sólo garantiza tipado y compilación.

### 13. [Bajo] La sesión expirada no se refleja proactivamente

`AppShell.vue` sincroniza al cambiar de ruta o recibir un evento `storage`. Si la sesión expira mientras el usuario permanece en la misma página, el header puede seguir mostrándolo como autenticado hasta otra acción.

Evidencia:

- `src/core/ui/AppShell.vue:44`

### 14. [Bajo] Metadatos HTML incompletos

`index.html` tiene `lang=""`, el título sigue siendo `Vite App` y la entrada apunta a `main.js` aunque el archivo fuente es `main.ts`.

Vite consigue resolver la entrada, pero debería corregirse por claridad, SEO y accesibilidad.

Evidencias:

- `index.html:2`
- `index.html:7`
- `index.html:11`

### 15. [Bajo] Hay código de scaffold y caminos alternativos sin uso

Los siguientes elementos no participan en la aplicación actual:

- `ArchitectureOverviewView`
- `FeatureModuleCard`
- `loadPostsPreview`
- `loadPostsPage`
- `fetchPostsPreview`

También quedan numerosos `.gitkeep` en directorios que ya contienen archivos. Conviene eliminar el código muerto o integrarlo conscientemente.

### 16. [Bajo] README está desactualizado

README afirma que la integración carga una preview de posts, pero Home descarga toda la colección.

Tampoco documenta suficientemente las limitaciones de seguridad del token, las credenciales y la autorización simulada.

Evidencia:

- `README.md:69`

## Aspectos positivos

- TypeScript está configurado en modo estricto.
- El proyecto compila y supera el typecheck.
- Los casos de uso están separados de los adaptadores HTTP en buena parte del código.
- Los accesos a `json-server` están centralizados.
- Existe normalización de IDs entre números y strings.
- Se controlan varias condiciones de carrera mediante identificadores de petición.
- Las vistas contemplan estados de carga, vacío y error.
- La gestión de foco y los atributos ARIA muestran atención a la accesibilidad.
- La recuperación y limpieza de sesiones inválidas tiene pruebas unitarias.

## Orden recomendado de actuación

1. Versionar o generar `mock-api/db.json`.
2. Evitar descargar o exponer contraseñas.
3. Mover las vistas a sus features y extraer la lógica de `PostDetailView`.
4. Mejorar la búsqueda remota e implementar debounce, cancelación e infinite scroll.
5. Separar contratos de dominio de DTOs y APIs.
6. Añadir pruebas de infraestructura, router, UI y flujos E2E.
7. Incorporar lint, formato, cobertura y CI.
8. Limpiar código muerto, metadatos y documentación.

## Propuesta de estructura objetivo

```text
src/
├── core/
│   ├── config/
│   ├── router/
│   ├── styles/
│   └── ui/
├── features/
│   ├── auth/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   └── ui/
│   ├── posts/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   └── ui/
│   ├── comments/
│   │   ├── domain/
│   │   ├── application/
│   │   ├── infrastructure/
│   │   └── ui/
│   └── users/
│       ├── domain/
│       ├── application/
│       └── infrastructure/
└── shared/
    ├── lib/
    └── ui/
```

El router se trataría como infraestructura de composición de la aplicación, no como propietario de las vistas de negocio.
