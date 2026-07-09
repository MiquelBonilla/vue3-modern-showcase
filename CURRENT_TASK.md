Title: Implementar la Home con listado de posts

Status: DONE

Plan:
- Reemplazar la vista provisional actual de `home` por una vista orientada a producto que cargue el listado inicial de posts desde la capa de aplicacion creada en la tarea 6.
- Mostrar para cada post la informacion resumen util para navegacion, incluyendo titulo, extracto, autor y tags, manteniendo un layout limpio y funcional como en el login.
- Conectar cada item con la ruta de detalle para que la navegacion al `post-detail` quede lista desde la home sin introducir todavia filtros, busqueda o paginacion avanzada.
- Mantener estados explicitos de carga, error y vacio con mensajes breves y presentacion consistente, eliminando cualquier resto de interfaz tipo scaffold o demostracion tecnica.
- Validar el resultado con `npm run typecheck` y `npm run build`, dejando la home preparada para las tareas 8, 9 y 10.
