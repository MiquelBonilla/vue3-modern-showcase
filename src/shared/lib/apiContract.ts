export type ApiObject = Record<string, unknown>

export class ApiContractError extends Error {
  constructor(contract: string, path: string, expected: string) {
    const location = path ? ` at ${path}` : ''
    super(
      `Invalid API response for ${contract}${location}: expected ${expected}.`,
    )
    this.name = 'ApiContractError'
  }
}

function fail(contract: string, path: string, expected: string): never {
  throw new ApiContractError(contract, path, expected)
}

export function expectApiObject(
  value: unknown,
  contract: string,
  path = '',
): ApiObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return fail(contract, path, 'object')
  }

  return value as ApiObject
}

export function expectApiArray(
  value: unknown,
  contract: string,
  path = '',
): unknown[] {
  if (!Array.isArray(value)) {
    return fail(contract, path, 'array')
  }

  return value
}

function fieldPath(path: string, field: string): string {
  return path ? `${path}.${field}` : field
}

export function expectStringField(
  object: ApiObject,
  field: string,
  contract: string,
  path = '',
): string {
  const value = object[field]

  if (typeof value !== 'string') {
    return fail(contract, fieldPath(path, field), 'string')
  }

  return value
}

export function expectIdentifierField(
  object: ApiObject,
  field: string,
  contract: string,
  path = '',
): string | number {
  const value = object[field]
  const validString = typeof value === 'string' && value.trim().length > 0
  const validNumber = typeof value === 'number' && Number.isSafeInteger(value)

  if (!validString && !validNumber) {
    return fail(
      contract,
      fieldPath(path, field),
      'non-empty string or safe integer',
    )
  }

  return value as string | number
}

export function expectStringArrayField(
  object: ApiObject,
  field: string,
  contract: string,
  path = '',
): string[] {
  const arrayPath = fieldPath(path, field)
  const values = expectApiArray(object[field], contract, arrayPath)

  return values.map((value, index) => {
    if (typeof value !== 'string') {
      return fail(contract, `${arrayPath}[${index}]`, 'string')
    }

    return value
  })
}

function expectOptionalPaginationInteger(
  object: ApiObject,
  field: 'items' | 'pages',
  fallback: number,
  contract: string,
): number {
  const value = object[field]

  if (value === undefined) {
    return fallback
  }

  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    return fail(contract, field, 'non-negative integer')
  }

  return value
}

export interface ParsedApiPage<T> {
  data: T[]
  items: number
  pages: number
}

export function parseApiPage<T>(
  value: unknown,
  contract: string,
  parseItem: (value: unknown, path: string) => T,
): ParsedApiPage<T> {
  const object = expectApiObject(value, contract)
  const data = expectApiArray(object.data, contract, 'data').map(
    (item, index) => parseItem(item, `data[${index}]`),
  )

  return {
    data,
    items: expectOptionalPaginationInteger(
      object,
      'items',
      data.length,
      contract,
    ),
    pages: expectOptionalPaginationInteger(object, 'pages', 1, contract),
  }
}
