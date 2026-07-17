Title: Desacoplar el dominio del acceso compartido a usuarios

Status: DONE

Plan:
- Propietario: `vue-architect`, porque el cambio afecta a límites de dominio, dependencias y organización TypeScript sin alterar la interfaz visual.
- Rama propuesta: `refactor/extract-user-profile-contract`.
- Extraer `UserProfile` desde `src/shared/lib/usersApi.ts` a un contrato puro en `src/shared/domain/userProfile.ts`, sin funciones, estado ni dependencias de infraestructura; no crear un feature `users`, ya que el perfil solo es un tipo compartido usado por `posts`, `comments` y el adaptador existente.
- Actualizar `src/features/posts/domain/post.ts` y `src/features/comments/domain/comment.ts` para importar `UserProfile` desde el nuevo contrato de dominio compartido, eliminando así toda dependencia de sus entidades hacia `usersApi.ts`.
- Actualizar `src/shared/lib/usersApi.ts` para importar el tipo desde el contrato compartido y conservar sin cambios `ApiUserRecord`, la normalización, las peticiones y `resolveUsersDirectory`; mantener los casos de uso actuales apuntando a este servicio para no mezclar el hallazgo con caché, consultas por ID u otras mejoras de acceso a datos.
- Documentar de forma breve en `README.md` y `AGENTS.md` que los contratos de dominio reutilizados entre features viven en `src/shared/domain/`, al tratarse de una nueva carpeta compartida, sin ampliar la reorganización a otros modelos.
- Archivos previstos: crear `src/shared/domain/userProfile.ts`; modificar `src/shared/lib/usersApi.ts`, `src/features/posts/domain/post.ts`, `src/features/comments/domain/comment.ts`, `README.md`, `AGENTS.md` y `CURRENT_TASK.md`. No se prevén cambios en componentes, casos de uso, API, mock ni dependencias.
- Riesgos: imports relativos incorrectos; dejar una definición duplicada o una referencia residual a `UserProfile` desde `usersApi.ts`; convertir accidentalmente un cambio solo de tipos en una refactorización de comportamiento. Mitigarlos con búsqueda global, una única fuente del contrato y revisión del diff.
- Validar que ningún archivo de `features/*/domain` importe desde `shared/lib/usersApi.ts`, que `UserProfile` tenga una única definición y que no cambien las firmas ni el comportamiento observable; ejecutar `npm run test`, `npm run typecheck`, `npm run build` y una comprobación del servidor con `npm run dev`.
- Pasar el resultado por el rol `validator` para confirmar que sigue el plan aprobado, resuelve el punto 4 sin abstracciones innecesarias y no incorpora los hallazgos pendientes ni el punto de caché eliminado.
