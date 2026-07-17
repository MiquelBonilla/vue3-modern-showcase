import { computed, ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../../../auth/domain/authSession'
import type { CommentRecord } from '../../domain/comment'
import { useCommentComposer } from './useCommentComposer'

const session: AuthSession = {
  token: 'token',
  issuedAt: '2026-01-01T00:00:00.000Z',
  expiresAt: '2027-01-01T00:00:00.000Z',
  user: { id: '7', username: 'alice', email: 'alice@example.com', avatar: '' },
}
const created: CommentRecord = {
  id: '10',
  postId: 'post-1',
  userId: '7',
  body: 'New comment',
  author: null,
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('useCommentComposer', () => {
  it('validates empty bodies and reports an expired session', async () => {
    const composer = useCommentComposer({
      postId: computed(() => 'post-1'),
      activeUserId: ref('7'),
      isManagementBusy: () => false,
      onCreated: vi.fn(),
      recoverSession: () => null,
    })

    await composer.submit()
    expect(composer.validationMessage.value).toBe(
      'Write a comment before publishing.',
    )
    composer.body.value = 'Hello'
    await composer.submit()
    expect(composer.submissionError.value).toContain('session has expired')
  })

  it('delivers the normalized created record to the incremental controller', async () => {
    const createComment = vi.fn().mockResolvedValue(created)
    const onCreated = vi.fn()
    const composer = useCommentComposer({
      postId: computed(() => 'post-1'),
      activeUserId: ref(''),
      isManagementBusy: () => false,
      onCreated,
      createComment,
      recoverSession: () => session,
    })
    composer.body.value = '  New comment  '

    await composer.submit()

    expect(createComment).toHaveBeenCalledWith({
      postId: 'post-1',
      userId: '7',
      body: 'New comment',
    })
    expect(onCreated).toHaveBeenCalledWith(created)
    expect(composer.successMessage.value).toBe('Comment published.')
  })

  it('ignores a creation result after reset', async () => {
    let finishCreation!: (value: CommentRecord) => void
    const creation = new Promise<CommentRecord>((resolve) => {
      finishCreation = resolve
    })
    const onCreated = vi.fn()
    const composer = useCommentComposer({
      postId: computed(() => 'post-1'),
      activeUserId: ref(''),
      isManagementBusy: () => false,
      onCreated,
      createComment: () => creation,
      recoverSession: () => session,
    })
    composer.body.value = 'Pending'
    const submission = composer.submit()
    composer.reset()
    finishCreation(created)
    await submission

    expect(onCreated).not.toHaveBeenCalled()
    expect(composer.isSubmitting.value).toBe(false)
  })
})
