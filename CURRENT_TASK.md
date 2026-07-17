Title: Configurar pruebas unitarias del ciclo de sesion

Status: DONE

Plan:
- Incorporar Vitest como herramienta de pruebas compatible con Vite y TypeScript, con un comando `npm run test` que pueda ejecutarse de forma no interactiva.
- Crear una suite junto a `manageAuthSession` que aisle API y almacenamiento, usando reloj y generadores deterministas para no depender de red, JSON Server ni datos reales del navegador.
- Cubrir login correcto con normalizacion y persistencia, credenciales invalidas, recuperacion de sesiones validas, invalidacion de datos malformados o expirados, y limpieza mediante logout.
- Mantener cada caso independiente restaurando mocks, tiempo y almacenamiento, y documentar unicamente el nuevo flujo de pruebas en README y las guias del repositorio afectadas por la incorporacion del framework.
- Validar la suite con `npm run test`, y confirmar que la nueva configuracion conserva `npm run typecheck` y `npm run build`.
