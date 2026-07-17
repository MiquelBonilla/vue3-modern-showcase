import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiContractError } from '../../../shared/lib/apiContract'
import { requestJson } from '../../../shared/lib/http'
import {
  createComment,
  deleteComment,
  fetchCommentsByPostId,
  updateComment,
} from './commentsApi'

vi.mock('../../../shared/lib/http', () => ({ requestJson: vi.fn() }))

const comment = {
  id: 1,
  postId: '2',
  userId: 3,
  body: 'A useful comment.',
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('commentsApi', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sanitizes paginated comments and keeps metadata', async () => {
    vi.mocked(requestJson).mockResolvedValue({
      data: [{ ...comment, private: true }],
      items: 8,
      pages: 2,
    })
    await expect(fetchCommentsByPostId({ postId: '2' })).resolves.toEqual({
      items: [comment],
      totalItems: 8,
      totalPages: 2,
    })
  })

  it.each([
    [{}, 'data', 'array'],
    [
      { data: [{ ...comment, postId: null }] },
      'data[0].postId',
      'non-empty string or safe integer',
    ],
    [{ data: [{ ...comment, body: false }] }, 'data[0].body', 'string'],
    [{ data: [], pages: '2' }, 'pages', 'non-negative integer'],
  ])('rejects malformed comment pages', async (payload, path, expected) => {
    vi.mocked(requestJson).mockResolvedValue(payload)
    await expect(fetchCommentsByPostId({ postId: '2' })).rejects.toEqual(
      new ApiContractError('comments page', path, expected),
    )
  })

  it('validates and sanitizes create and update responses', async () => {
    vi.mocked(requestJson).mockResolvedValue({ ...comment, extra: 'discarded' })
    await expect(
      createComment({
        postId: '2',
        userId: 3,
        body: comment.body,
        createdAt: comment.createdAt,
      }),
    ).resolves.toEqual(comment)
    await expect(updateComment('1', 'changed')).resolves.toEqual(comment)
  })

  it('rejects malformed mutation responses', async () => {
    vi.mocked(requestJson).mockResolvedValue({ ...comment, createdAt: 123 })
    await expect(updateComment('1', 'changed')).rejects.toEqual(
      new ApiContractError('comment', 'createdAt', 'string'),
    )
  })

  it('accepts an empty or valid delete response and returns void', async () => {
    vi.mocked(requestJson)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(comment)
    await expect(deleteComment('1')).resolves.toBeUndefined()
    await expect(deleteComment('1')).resolves.toBeUndefined()
  })

  it('rejects an unexpected successful delete response', async () => {
    vi.mocked(requestJson).mockResolvedValue(true)
    await expect(deleteComment('1')).rejects.toEqual(
      new ApiContractError('deleted comment', '', 'object'),
    )
  })
})
