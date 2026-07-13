Title: Anadir busqueda remota de posts en Home

Status: DONE

Plan:
- Incorporar en Home un campo de busqueda con envio explicito y accion para limpiarlo, separando el texto en edicion del termino confirmado para evitar peticiones por cada pulsacion.
- Ejecutar la busqueda confirmada sobre titulo y contenido mediante un unico criterio textual remoto `_where`, usando solo `_page` y `_per_page` como parametros adicionales; al vaciarla, restaurar la coleccion completa ya cargada sin enviar orden, autor o tag al servidor.
- Mantener autor y tag como filtros exclusivamente locales sobre la coleccion activa completa, conservando opciones estables derivadas de la carga completa y combinando ambos criterios con el resultado de busqueda.
- Recorrer las paginas remotas de coincidencias antes de aplicar los filtros locales, y gestionar de forma diferenciada la carga, los errores y el estado sin resultados evitando que respuestas antiguas sobrescriban una busqueda mas reciente.
- Incorporar un paginador visible sobre la coleccion final buscada y filtrada, reiniciando la pagina cuando cambien la busqueda o los filtros y sin enviar estos filtros locales al servidor.
- Ajustar la interfaz de forma accesible y responsive, y validar el flujo en red junto con `npm run typecheck` y `npm run build`.
