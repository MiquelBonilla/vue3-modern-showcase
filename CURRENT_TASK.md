Title: Implementar detalle de post y comentarios de solo lectura

Status: DONE

Plan:
- Reemplazar el scaffold de `PostDetailView` por un flujo basado en el `postId` de la ruta que cargue el detalle y la primera pagina de comentarios mediante las capas de aplicacion existentes, reiniciando el estado si cambia el parametro.
- Presentar el post completo con estructura semantica, autor, fecha, tags, contenido y una navegacion clara de vuelta al listado.
- Incorporar una seccion de comentarios de solo lectura con autor, fecha, contenido, recuento y paginacion, sin incluir aun creacion, edicion ni borrado.
- Resolver explicitamente los estados de carga, error, post inexistente y comentarios vacios, evitando que respuestas obsoletas de una ruta o pagina anterior sustituyan el estado actual.
- Ajustar la vista para movil y escritorio con foco y nombres accesibles, y validar detalle, comentarios y paginacion en el navegador junto con `npm run typecheck` y `npm run build`.
