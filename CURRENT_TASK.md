Title: Configurar router y proteccion de rutas

Status: DONE

Plan:
- Instalar `vue-router` y preparar la estructura base del modulo `features/router` para centralizar rutas, redirecciones y guards sin mezclar esa logica en `main.ts`.
- Definir las rutas base `login`, `home` y `post-detail`, junto con vistas placeholder minimas cuando haga falta, para que el arbol de navegacion quede operativo antes de desarrollar la UI final.
- Integrar la recuperacion de sesion simulada en el router para proteger todas las rutas salvo `login`, redirigir usuarios no autenticados al login y evitar que una sesion activa vuelva a entrar en la ruta publica.
- Conectar el router al arranque de la aplicacion y adaptar `AppShell` al nuevo flujo de navegacion sin romper la vista actual mas de lo necesario.
- Validar la configuracion con `npm run typecheck` y `npm run build`, y dejar listos los puntos de extension para la futura implementacion del login real y las vistas protegidas.
