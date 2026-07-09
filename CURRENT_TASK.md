Title: Implementar flujo de login

Status: DONE

Plan:
- Sustituir el placeholder actual de `login` por una vista real con formulario accesible para usuario y contrasena, manteniendo el estilo visual ya introducido por el router.
- Conectar la vista con el caso de uso `loginWithCredentials` del modulo `auth`, gestionando estado de envio, bloqueo del formulario durante la peticion y mensajes de error legibles cuando las credenciales no sean validas o la API no responda.
- Resolver la redireccion tras login usando el parametro `redirect` del router cuando exista, con fallback a `home`, para que el guard y el flujo de autenticacion queden coherentes.
- Mostrar informacion de apoyo minima con credenciales demo del mock API sin mezclar esa ayuda con la logica del formulario.
- Validar el resultado con `npm run typecheck` y `npm run build`, dejando la base lista para las siguientes tareas de posts y comentarios ya autenticados.
