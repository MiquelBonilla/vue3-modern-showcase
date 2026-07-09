Title: Construir la capa de datos de posts y comments

Status: DONE

Plan:
- Reorganizar el acceso a datos de `posts` para separar claramente listados, busqueda remota y detalle, definiendo contratos de dominio y adaptadores de infraestructura que no dejen formatos crudos de `json-server` filtrarse a la UI.
- Crear la base del modulo `comments` con tipos, servicios y mapeos necesarios para cargar comentarios por post, incluyendo autor y ordenacion coherente para las siguientes tareas.
- Incorporar operaciones de creacion, actualizacion y borrado de comentarios en la capa de infraestructura, dejandolas listas para que las futuras vistas solo coordinen estados de UI.
- Resolver autores alli donde haga falta mediante acceso al recurso `users`, de forma que posts y comentarios puedan exponer datos de presentacion utiles sin obligar a la UI a componer relaciones manualmente.
- Validar la nueva capa de datos con `npm run typecheck` y `npm run build`, manteniendo la implementacion simple y preparada para las tareas 7 a 14.
