import { computed, ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../../../auth/domain/authSession'
import { useCommentComposer } from './useCommentComposer'

const session: AuthSession = {
  token: 'token', issuedAt: '2026-01-01T00:00:00.000Z', expiresAt: '2027-01-01T00:00:00.000Z',
  user: { id: '7', username: 'alice', email: 'alice@example.com', avatar: '' },
}

describe('useCommentComposer', () => {
  it('validates empty bodies and reports an expired session', async () => {
    const composer = useCommentComposer({
      postId: computed(() => 'post-1'), activeUserId: ref('7'), totalItems: ref(0), totalPages: ref(1),
      isManagementBusy: () => false, reloadPage: vi.fn(), recoverSession: () => null,
    })

    await composer.submit()
    expect(composer.validationMessage.value).toBe('Write a comment before publishing.')
    composer.body.value = 'Hello'
    await composer.submit()
    expect(composer.submissionError.value).toContain('session has expired')
    expect(composer.isSessionExpired.value).toBe(true)
  })

  it('creates a normalized comment and reloads its final page', async () => {
    const totalItems = ref(5)
    const totalPages = ref(1)
    const createComment = vi.fn().mockResolvedValue(undefined)
    const reloadPage = vi.fn().mockResolvedValue(true)
    const composer = useCommentComposer({
      postId: computed(() => 'post-1'), activeUserId: ref(''), totalItems, totalPages,
      isManagementBusy: () => false, reloadPage, createComment, recoverSession: () => session,
    })
    composer.body.value = '  New comment  '

    await composer.submit()

    expect(createComment).toHaveBeenCalledWith({ postId: 'post-1', userId: '7', body: 'New comment' })
    expect(reloadPage).toHaveBeenCalledWith('post-1', 2)
    expect(totalItems.value).toBe(6)
    expect(composer.successMessage.value).toBe('Comment published.')
  })

  it('ignores a creation result after the composer is reset', async () => {
    let finishCreation!: () => void
    const creation = new Promise<void>((resolve) => { finishCreation = resolve })
    const reloadPage = vi.fn()
    const composer = useCommentComposer({
      postId: computed(() => 'post-1'), activeUserId: ref(''), totalItems: ref(0), totalPages: ref(1),
      isManagementBusy: () => false, reloadPage,
      createComment: () => creation, recoverSession: () => session,
    })
    composer.body.value = 'Pending'
    const submission = composer.submit()
    composer.reset()
    finishCreation()
    await submission

    expect(reloadPage).not.toHaveBeenCalled()
    expect(composer.successMessage.value).toBe('')
    expect(composer.isSubmitting.value).toBe(false)
  })
})
