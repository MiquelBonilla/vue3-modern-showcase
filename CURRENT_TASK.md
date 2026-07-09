Title: Preparar la infraestructura del proyecto

Status: DONE

Plan:
- Revisar la base actual de `json-server` y del directorio `mock-api` para definir una configuración única y coherente de API local, incluyendo puerto, middlewares y convención de errores.
- Completar los scripts de `package.json` para poder levantar frontend y mock API de forma predecible durante el desarrollo, sin introducir todavía lógica de negocio de autenticación o router.
- Crear la infraestructura compartida de acceso HTTP y configuración de API dentro de la arquitectura actual, dejando una base reutilizable para futuras features.
- Conectar la aplicación existente al `mock-api` con una primera integración mínima que valide el flujo de lectura desde frontend y permita comprobar que la infraestructura funciona de extremo a extremo.
- Verificar la solución con `npm run build` y una revisión manual de arranque para confirmar que la nueva base queda lista para las siguientes tareas.
