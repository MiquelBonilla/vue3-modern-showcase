Title: Formalizar TypeScript como estandar y migrar la base actual

Status: DONE

Plan:
- Actualizar `AGENTS.md` para dejar explicito que la aplicacion debe desarrollarse en TypeScript y que los nuevos modulos deben seguir el estandar ECMAScript modules.
- Revisar la base actual para identificar los archivos JavaScript y de configuracion afectados por una migracion inicial proporcional al estado del proyecto.
- Migrar la aplicacion base a TypeScript con el menor cambio estructural posible, incluyendo entrypoint, modulos compartidos y piezas de infraestructura ya creadas.
- Ajustar la configuracion de Vite y del proyecto para que el tipado y la resolucion funcionen de forma consistente sin introducir complejidad innecesaria.
- Validar la migracion con `npm run build` y una comprobacion manual de arranque para confirmar que la base queda lista para continuar las siguientes tareas en TypeScript.
