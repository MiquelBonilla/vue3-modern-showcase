import { describe, expect, it } from 'vitest'
import { ApiContractError, expectApiObject, parseApiPage } from './apiContract'

describe('apiContract', () => {
  it('applies pagination fallbacks without retaining envelope extras', () => {
    const page = parseApiPage(
      { data: [{ value: 'one' }], next: 2, debug: true },
      'sample page',
      (value, path) => expectApiObject(value, 'sample page', path).value,
    )

    expect(page).toEqual({ data: ['one'], items: 1, pages: 1 })
  })

  it.each([
    [{}, 'data', 'array'],
    [{ data: {}, items: 0 }, 'data', 'array'],
    [{ data: [], items: -1 }, 'items', 'non-negative integer'],
    [{ data: [], pages: 1.5 }, 'pages', 'non-negative integer'],
  ])('rejects invalid page contracts', (payload, path, expected) => {
    expect(() =>
      parseApiPage(payload, 'sample page', (value) => value),
    ).toThrow(new ApiContractError('sample page', path, expected))
  })
})
