Title: Permitir editar y eliminar comentarios propios

Status: DONE

Plan:
- Hacer explicita y estable la identidad propietaria en el modelo normalizado de comentario, y mostrar acciones de gestion solo cuando coincida con el usuario de la sesion activa.
- Incorporar edicion inline con cancelar, validacion del contenido y guardado mediante `updateCommentBody`, manteniendo el texto original hasta que la operacion termine correctamente.
- Incorporar una confirmacion accesible antes de eliminar y ejecutar el borrado mediante `deleteCommentById`, sin aplicar cambios optimistas.
- Reconciliar tras cada mutacion la lista, el recuento y la pagina actual; si al borrar desaparece la ultima pagina, cargar la pagina valida anterior.
- Gestionar por comentario los estados de proceso, error y sesion expirada, evitar acciones duplicadas o respuestas obsoletas, y validar permisos visibles, persistencia y bordes de paginacion en el navegador junto con `npm run typecheck` y `npm run build`.
