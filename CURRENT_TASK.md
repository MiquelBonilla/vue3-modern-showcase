Title: Anadir cabecera autenticada y cierre de sesion

Status: DONE

Plan:
- Convertir `AppShell` en el contenedor de navegacion de la zona protegida, mostrando la cabecera solo en rutas autenticadas y manteniendo la pantalla de login libre de contenido privado.
- Incorporar una identidad de producto enlazada al listado y un resumen accesible del usuario activo con avatar y nombre, reutilizando los datos de la sesion recuperada.
- Anadir una accion visible de cierre de sesion que use `logout` y reemplace la ruta actual por login, sin permitir volver a contenido protegido mediante el historial.
- Mantener sincronizados cabecera, ruta y sesion tras login, navegacion directa, expiracion detectada y logout, evitando duplicar estado global innecesario.
- Ajustar la cabecera para movil y escritorio con navegacion por teclado y foco visible, y validar rutas publicas/protegidas, persistencia y cierre de sesion en el navegador junto con `npm run typecheck` y `npm run build`.
