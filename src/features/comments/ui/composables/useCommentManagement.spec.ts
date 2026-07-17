import { computed, nextTick, ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../../../auth/domain/authSession'
import type { CommentRecord } from '../../domain/comment'
import { useCommentManagement } from './useCommentManagement'

const session: AuthSession = {
  token: 'token', issuedAt: '2026-01-01T00:00:00.000Z', expiresAt: '2027-01-01T00:00:00.000Z',
  user: { id: '7', username: 'alice', email: 'alice@example.com', avatar: '' },
}
const comment: CommentRecord = {
  id: '10', postId: 'post-1', userId: '7', body: 'Original', author: null, createdAt: '2026-01-01T00:00:00.000Z',
}

function setup(overrides: Record<string, unknown> = {}) {
  const totalItems = ref(6)
  const totalPages = ref(2)
  const reloadPage = vi.fn().mockResolvedValue(true)
  const management = useCommentManagement({
    postId: computed(() => 'post-1'), activeUserId: ref('7'), commentsPage: ref(2),
    commentsTotalItems: totalItems, commentsTotalPages: totalPages,
    isComposerSubmitting: () => false, commentsRequestId: () => 1,
    reloadPage, recoverSession: () => session, focusElement: () => true,
    ...overrides,
  })
  return { management, totalItems, totalPages, reloadPage }
}

describe('useCommentManagement', () => {
  it('enforces ownership before updating', async () => {
    const updateComment = vi.fn()
    const { management } = setup({
      updateComment,
      recoverSession: () => ({ ...session, user: { ...session.user, id: '8' } }),
    })
    management.editBody.value = 'Changed'

    await management.saveEdit(comment)

    expect(updateComment).not.toHaveBeenCalled()
    expect(management.actionErrors.value[comment.id]).toBe('You can only manage your own comments.')
  })

  it('updates then reloads the current page', async () => {
    const updateComment = vi.fn().mockResolvedValue(undefined)
    const { management, reloadPage } = setup({ updateComment })
    management.editingCommentId.value = comment.id
    management.editBody.value = '  Changed  '

    await management.saveEdit(comment)
    await nextTick()

    expect(updateComment).toHaveBeenCalledWith({ commentId: '10', body: 'Changed' })
    expect(reloadPage).toHaveBeenCalledWith('post-1', 2)
    expect(management.editingCommentId.value).toBeNull()
  })

  it('deletes, updates totals and moves back from an empty final page', async () => {
    const deleteComment = vi.fn().mockResolvedValue(undefined)
    const { management, totalItems, totalPages, reloadPage } = setup({ deleteComment })

    await management.confirmDeletion(comment)

    expect(deleteComment).toHaveBeenCalledWith('10')
    expect(totalItems.value).toBe(5)
    expect(totalPages.value).toBe(1)
    expect(reloadPage).toHaveBeenCalledWith('post-1', 1)
  })

  it('ignores an update result after management is reset', async () => {
    let finishUpdate!: () => void
    const update = new Promise<void>((resolve) => { finishUpdate = resolve })
    const reloadPage = vi.fn()
    const { management } = setup({ updateComment: () => update, reloadPage })
    management.editingCommentId.value = comment.id
    management.editBody.value = 'Pending change'
    const mutation = management.saveEdit(comment)
    management.reset()
    finishUpdate()
    await mutation

    expect(reloadPage).not.toHaveBeenCalled()
    expect(management.activeMutation.value).toBeNull()
    expect(management.editingCommentId.value).toBeNull()
  })
})
