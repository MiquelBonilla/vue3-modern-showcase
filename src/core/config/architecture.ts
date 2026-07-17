export interface ArchitectureLayer {
  id: string
  title: string
  description: string
}

export interface ModuleSummary {
  id: string
  title: string
  summary: string
}

export type FeatureModule = ModuleSummary

export const architectureLayers: ArchitectureLayer[] = [
  {
    id: 'domain',
    title: 'domain',
    description:
      'Entidades, reglas de negocio puras y contratos estables del feature.',
  },
  {
    id: 'application',
    title: 'application',
    description:
      'Casos de uso y coordinacion del flujo entre dominio e infraestructura.',
  },
  {
    id: 'infrastructure',
    title: 'infrastructure',
    description: 'Acceso a API, persistencia y adaptadores tecnicos externos.',
  },
  {
    id: 'ui',
    title: 'ui',
    description:
      'Vistas, componentes de feature y estado estrictamente orientado a presentacion.',
  },
]

export const rootModules: ModuleSummary[] = [
  {
    id: 'core',
    title: 'core',
    summary:
      'Bootstrap de la aplicacion, configuracion base y piezas globales de arranque.',
  },
  {
    id: 'features',
    title: 'features',
    summary:
      'Modulos funcionales aislados que siguen la convencion `domain/application/infrastructure/ui`.',
  },
  {
    id: 'shared',
    title: 'shared',
    summary:
      'Componentes presentacionales y utilidades transversales reutilizables.',
  },
]

export const featureModules: FeatureModule[] = [
  {
    id: 'auth',
    title: 'auth',
    summary:
      'Gestionara el inicio de sesion, la persistencia local de la sesion y el cierre de sesion.',
  },
  {
    id: 'posts',
    title: 'posts',
    summary:
      'Centralizara listado, detalle, filtros, busqueda y paginacion de publicaciones.',
  },
  {
    id: 'comments',
    title: 'comments',
    summary:
      'Alojara la carga incremental y la gestion de comentarios asociados a cada post.',
  },
  {
    id: 'router',
    title: 'router',
    summary:
      'Encapsulara definicion de rutas, guards y redirecciones basadas en sesion.',
  },
]

export const sharedAreas: ModuleSummary[] = [
  {
    id: 'ui',
    title: 'shared/ui',
    summary:
      'Componentes presentacionales reutilizables sin logica de negocio propia.',
  },
  {
    id: 'lib',
    title: 'shared/lib',
    summary:
      'Utilidades tecnicas puras y helpers transversales desacoplados del dominio.',
  },
]
