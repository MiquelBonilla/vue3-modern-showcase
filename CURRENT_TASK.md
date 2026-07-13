Title: Anadir creacion de comentarios autenticados

Status: DONE

Plan:
- Incorporar en la seccion de comentarios un formulario accesible para que el usuario autenticado escriba y envie un comentario, obteniendo su identidad desde la sesion existente.
- Validar y normalizar el contenido antes del envio, bloquear envios duplicados y crear el comentario exclusivamente mediante `createCommentForPost` con el `postId` actual.
- Reconciliar tras el exito el recuento y la coleccion paginada, llevando al usuario a la pagina que contiene el nuevo comentario para que el resultado sea visible sin recargar la vista completa.
- Gestionar estados de envio, error y confirmacion sin perder el texto cuando falle la peticion, y limpiar el formulario solo cuando la creacion termine correctamente.
- Mantener el formulario coherente, responsive y navegable por teclado, y validar autoria, persistencia y limites de paginacion en el navegador junto con `npm run typecheck` y `npm run build`.
