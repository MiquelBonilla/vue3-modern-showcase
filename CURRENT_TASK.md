Title: Anadir filtros locales en Home

Status: DONE

Plan:
- Cargar en la home las colecciones completas de posts y usuarios sin parametros de filtrado, y derivar de esa base local los autores y tags disponibles sin mezclar aun la futura busqueda remota.
- Incorporar controles de filtro simples y orientados a producto para autor y tags, manteniendo la interfaz limpia y coherente con el enfoque visual aplicado en login y home.
- Aplicar ambos filtros exclusivamente sobre la coleccion completa ya cargada, asegurando que puedan combinarse entre si y que los estados vacios reflejen correctamente cuando no haya coincidencias.
- Anadir una accion clara para resetear filtros y volver rapidamente al listado completo sin recargar datos.
- Validar el resultado con `npm run typecheck` y `npm run build`, dejando la home lista para encadenar la tarea 9 de busqueda remota.
