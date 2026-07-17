import { readFile, readdir } from 'node:fs/promises'
import { dirname, extname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface SourceModule {
  path: string
  content: string
}

export interface ArchitectureViolation {
  importer: string
  dependency: string
  rule: string
}

const importPattern =
  /(?:import|export)\s+(?:type\s+)?(?:[^'";]+?\s+from\s+)?['"]([^'"]+)['"]/g
const sourceExtensions = new Set(['.ts', '.vue'])

function normalizePath(path: string): string {
  return path.replaceAll('\\', '/')
}

function resolveDependency(importer: string, specifier: string): string | null {
  if (specifier.startsWith('@/')) {
    return `src/${specifier.slice(2)}`
  }

  if (specifier.startsWith('.')) {
    return normalizePath(resolve(dirname(importer), specifier))
  }

  return null
}

function moduleLayer(
  path: string,
): 'domain' | 'application' | 'infrastructure' | 'ui' | null {
  const match = normalizePath(path).match(
    /\/(domain|application|infrastructure|ui)(?:\/|$)/,
  )
  return (match?.[1] as ReturnType<typeof moduleLayer>) ?? null
}

export function findArchitectureViolations(
  modules: readonly SourceModule[],
): ArchitectureViolation[] {
  const violations: ArchitectureViolation[] = []

  for (const module of modules) {
    const importer = normalizePath(module.path)
    const importerLayer = moduleLayer(`/${importer}`)
    const isCompositionRoot =
      importer === 'src/features/router/infrastructure/appRouter.ts'

    for (const match of module.content.matchAll(importPattern)) {
      const dependency = resolveDependency(importer, match[1])

      if (!dependency) {
        continue
      }

      const normalizedDependency = normalizePath(dependency)
      const dependencyLayer = moduleLayer(`/${normalizedDependency}`)
      const addViolation = (rule: string) => {
        violations.push({ importer, dependency: normalizedDependency, rule })
      }

      if (
        /\.(?:spec|test)(?:\.|\/)|\/shared\/test(?:\/|$)/.test(
          normalizedDependency,
        )
      ) {
        addViolation('Production modules must not import test code.')
      }

      if (
        importerLayer === 'domain' &&
        ['application', 'infrastructure', 'ui'].includes(dependencyLayer ?? '')
      ) {
        addViolation(
          'Domain must not depend on application, infrastructure, or UI.',
        )
      }

      if (
        !isCompositionRoot &&
        ['application', 'infrastructure'].includes(importerLayer ?? '') &&
        dependencyLayer === 'ui'
      ) {
        addViolation('Application and infrastructure must not depend on UI.')
      }

      if (
        importer.startsWith('src/shared/domain/') &&
        /src\/(?:features\/|.*\/infrastructure\/)/.test(normalizedDependency)
      ) {
        addViolation('Shared domain must not depend on features or adapters.')
      }
    }
  }

  return violations
}

async function collectSourceModules(
  directory: string,
  projectRoot: string,
): Promise<SourceModule[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const modules: SourceModule[] = []

  for (const entry of entries) {
    const absolutePath = resolve(directory, entry.name)

    if (entry.isDirectory()) {
      modules.push(...(await collectSourceModules(absolutePath, projectRoot)))
      continue
    }

    if (
      !sourceExtensions.has(extname(entry.name)) ||
      /\.(?:spec|test)\.ts$/.test(entry.name)
    ) {
      continue
    }

    modules.push({
      path: normalizePath(relative(projectRoot, absolutePath)),
      content: await readFile(absolutePath, 'utf8'),
    })
  }

  return modules
}

async function run(): Promise<void> {
  const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const modules = await collectSourceModules(
    resolve(projectRoot, 'src'),
    projectRoot,
  )
  const violations = findArchitectureViolations(modules)

  if (violations.length > 0) {
    for (const violation of violations) {
      console.error(
        `${violation.importer} -> ${violation.dependency}: ${violation.rule}`,
      )
    }

    process.exitCode = 1
    return
  }

  console.log(
    `Architecture check passed for ${modules.length} production modules.`,
  )
}

const isDirectExecution = process.argv[1]
  ? resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  : false

if (isDirectExecution) {
  await run()
}
