Title: Completar los metadatos y la entrada HTML

Status: DONE

Plan:
- Estado real: el hallazgo 14 sigue pendiente para idioma, título y entrada. `index.html` contiene `lang=""`, `<title>Vite App</title>` y referencia `/src/main.js`, mientras la entrada real y documentada es `src/main.ts`. El favicon sí está presente en `public/favicon.ico` (4286 bytes) y el enlace `/favicon.ico` es correcto; no necesita reemplazo. El build actual no detecta el problema porque Vite resuelve la referencia `.js` hacia TypeScript.
- Rama propuesta: `fix/complete-html-metadata`. Propietario de ejecución: `frontend-designer`, por tratarse de identidad visible, semántica HTML y accesibilidad básica; no requiere rediseño. El resultado deberá pasar por `validator`.
- Actualizar `index.html` con `lang="en"`, un título descriptivo y estable (`Vue 3 Modern Showcase`), una meta description breve acorde con la aplicación y la entrada explícita `/src/main.ts`. Mantener charset, viewport, mount point y el favicon existente sin modificar el binario.
- Añadir una comprobación de regresión pequeña sobre el HTML fuente o extender la cobertura E2E existente para verificar idioma, título, descripción, entrada TypeScript y que `/favicon.ico` responde correctamente. Evitar snapshots completos o introducir un parser/dependencia sólo para estas etiquetas.
- Archivos previstos: `index.html` y una spec existente o nueva de alcance mínimo (`e2e/showcase.spec.ts` o `scripts/index-html.spec.ts`); no se esperan cambios en `src/main.ts`, `vite.config.ts` ni `public/favicon.ico`.
- Criterios de aceptación: el documento declara inglés, presenta el título y descripción acordados, carga exactamente `/src/main.ts`, conserva un único `#app`, y el favicon enlazado existe y se sirve sin error; la app sigue montando tanto en desarrollo como en producción.
- Validación tras implementar: ejecutar la prueba focalizada, `npm run build` y `npm run quality`; servir el build o ejecutar `npm run test:e2e` para comprobar título, idioma, favicon y montaje en navegador; y pasar el resultado por `validator`.
- Riesgos: elegir un idioma que no coincida con el contenido, romper la entrada por una ruta incorrecta o convertir una corrección pequeña en trabajo de branding. Se mitiga usando `en`, coherente con toda la UI actual, el nombre del repositorio como título y la ruta TypeScript ya usada por la configuración/build.
- Fuera de alcance: títulos dinámicos por ruta, traducción/i18n, Open Graph/Twitter cards, canonical URL, manifest/PWA, analítica, SEO avanzado, rediseño del favicon o los hallazgos 15–16.
