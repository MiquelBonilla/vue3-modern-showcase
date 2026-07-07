Title: Definir la screaming architecture base del proyecto

Status: DONE

Plan:
- Definir la estructura base por features para `auth`, `posts`, `comments`, `shared` y `router`, aplicando la convención fija de capas `domain`, `application`, `infrastructure` y `ui` donde corresponda.
- Reorganizar el punto de entrada y reemplazar el scaffold inicial de Vue por una base mínima que arranque desde la nueva arquitectura sin adelantar aún router, autenticación ni lógica de datos.
- Dejar preparado un área compartida para componentes presentacionales y utilidades transversales, manteniendo una separación clara respecto a las features.
- Validar que la nueva base sea consistente con los estándares del repositorio y que siga compilando correctamente tras la reestructuración.
