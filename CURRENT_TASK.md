Title: Mover las vistas a sus features propietarios

Status: DONE

Plan:
- Mover `LoginView.vue` a `src/features/auth/ui/` y `HomeView.vue` y `PostDetailView.vue` a `src/features/posts/ui/`, conservando sin cambios su comportamiento, marcado y estilos `scoped`.
- Ajustar únicamente los imports relativos internos de las vistas para que sigan apuntando a los casos de uso, contratos, componentes compartidos y nombres de ruta actuales desde sus nuevas ubicaciones.
- Actualizar `appRouter.ts` para componer las rutas con las vistas de `auth` y `posts`, manteniendo en el router solo la definición de rutas, metadatos, redirecciones y guards existentes.
- Retirar los placeholders `.gitkeep` de los directorios `ui` directamente ocupados o eliminados por el movimiento y comprobar que no queden copias, imports ni archivos de vista bajo `features/router/ui`; no limpiar otros placeholders ni código muerto ajeno a este hallazgo.
- Verificar que login, Home y detalle conservan sus rutas y guards, y ejecutar `npm run test`, `npm run typecheck`, `npm run build` y una comprobación del servidor de desarrollo, sin añadir refactorizaciones internas ni nuevas abstracciones.
- Pasar el cambio por el rol `validator` para confirmar que cumple el alcance aprobado, mantiene el router como infraestructura de composición y no mezcla los hallazgos pendientes sobre tamaño de `PostDetailView`, paginación, búsqueda o cobertura.
