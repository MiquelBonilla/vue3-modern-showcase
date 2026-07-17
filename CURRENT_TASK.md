Title: Evitar la exposición de contraseñas en la API simulada

Status: DONE

Plan:
- Separar en la semilla los perfiles públicos de las credenciales ficticias: el recurso persistido `users` contendrá únicamente `id`, `name`, `email` y `avatar`, mientras que las contraseñas demo quedarán disponibles solo para el proceso local de autenticación y nunca se incluirán en las respuestas REST de usuarios.
- Sustituir el arranque directo de `json-server` por un servidor TypeScript local que conserve sus recursos y comportamiento CRUD, pero añada `POST /auth/login`; este endpoint recibirá `{ username, password }` en el cuerpo, comparará las credenciales demo en el servidor y devolverá solo el perfil público o un error genérico de credenciales inválidas.
- Cambiar el adaptador de autenticación para usar `POST /auth/login`, eliminar la contraseña del DTO de respuesta y mantener el contrato de aplicación actual de sesión y token simulados sin incluir secretos en URLs ni respuestas.
- Mantener `GET /users` como contrato público para resolver autores y comprobar explícitamente que ni la colección completa ni los perfiles individuales contienen `password` u otro dato de autenticación.
- Añadir pruebas unitarias del adaptador y del flujo de sesión que verifiquen método, cuerpo, normalización y rechazo de credenciales, además de pruebas del servidor/contrato que cubran login válido, login inválido y ausencia de contraseñas en `/users`.
- Actualizar los scripts de desarrollo y la documentación para describir el nuevo endpoint, el carácter público de `/users` y los límites de seguridad: credenciales visibles y ficticias en el repositorio, HTTP local sin TLS, sin hashing robusto, rate limiting, autorización de recursos ni validación servidor del token; por tanto, sigue siendo una simulación no apta para producción.
- Verificar que la preparación y el reinicio de la base siguen siendo deterministas, que posts y comentarios conservan su funcionamiento, que la API arranca desde un estado limpio y que `npm run test`, `npm run typecheck` y `npm run build` finalizan correctamente.
- Pasar la implementación por el rol `validator`, confirmar que resuelve el hallazgo 2 sin convertir el mock en una falsa promesa de seguridad y presentar el resultado al usuario antes de crear cualquier commit.
