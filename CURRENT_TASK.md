Title: Hacer reproducible y versionado el backend simulado

Status: DONE

Plan:
- Crear una semilla versionada y determinista para `json-server` con los 4 usuarios de demostración, los 40 posts y los 200 comentarios canónicos, descartando las mutaciones locales añadidas durante pruebas y usando únicamente credenciales ficticias claramente documentadas.
- Mantener `mock-api/db.json` como base mutable ignorada por Git y añadir un script TypeScript que la genere desde la semilla solo cuando no exista, evitando sobrescribir datos locales al iniciar el servidor.
- Integrar la preparación automática en `npm run dev:api` y ofrecer un comando explícito de reinicio para restaurar la base desde la semilla cuando el desarrollador lo solicite.
- Ajustar `.gitignore` para versionar la semilla sin incluir la base mutable, y actualizar `README.md` con el flujo de creación/reinicio, las credenciales exclusivamente demo y la advertencia de no introducir datos reales ni secretos.
- Añadir pruebas unitarias del generador para comprobar la creación desde cero, la conservación de una base existente y el reinicio explícito, sin depender del estado local de `mock-api/db.json`.
- Verificar que un entorno equivalente a un clon limpio puede preparar y arrancar la API, que los recursos esperados responden y que `npm run test`, `npm run typecheck` y `npm run build` finalizan correctamente.
- Pasar la implementación por el rol `validator`, comprobar que resuelve el hallazgo 1 sin introducir datos sensibles ni complejidad innecesaria y presentar el resultado al usuario antes de crear cualquier commit.
