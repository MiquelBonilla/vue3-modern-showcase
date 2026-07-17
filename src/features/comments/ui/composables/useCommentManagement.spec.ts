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
  const onUpdated = vi.fn()
  const onDeleted = vi.fn().mockResolvedValue(true)
  const management = useCommentManagement({
    postId: computed(() => 'post-1'), activeUserId: ref('7'), isComposerSubmitting: () => false,
    commentsRequestId: () => 1, onUpdated, onDeleted,
    recoverSession: () => session, focusElement: () => true,
    ...overrides,
  })
  return { management, onUpdated, onDeleted }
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

  it('applies the returned updated record without reloading pages', async () => {
    const updated = { ...comment, body: 'Changed' }
    const updateComment = vi.fn().mockResolvedValue(updated)
    const { management, onUpdated } = setup({ updateComment })
    management.editingCommentId.value = comment.id
    management.editBody.value = '  Changed  '

    await management.saveEdit(comment)
    await nextTick()

    expect(updateComment).toHaveBeenCalledWith({ commentId: '10', body: 'Changed' })
    expect(onUpdated).toHaveBeenCalledWith(updated)
    expect(management.editingCommentId.value).toBeNull()
  })

  it('delegates deletion and accumulated-page resynchronization', async () => {
    const deleteComment = vi.fn().mockResolvedValue(undefined)
    const { management, onDeleted } = setup({ deleteComment })

    await management.confirmDeletion(comment)

    expect(deleteComment).toHaveBeenCalledWith('10')
    expect(onDeleted).toHaveBeenCalledWith('post-1', '10')
    expect(management.pendingDeleteCommentId.value).toBeNull()
  })

  it('ignores an update result after management is reset', async () => {
    let finishUpdate!: (value: CommentRecord) => void
    const update = new Promise<CommentRecord>((resolve) => { finishUpdate = resolve })
    const onUpdated = vi.fn()
    const { management } = setup({ updateComment: () => update, onUpdated })
    management.editingCommentId.value = comment.id
    management.editBody.value = 'Pending change'
    const mutation = management.saveEdit(comment)
    management.reset()
    finishUpdate({ ...comment, body: 'Pending change' })
    await mutation

    expect(onUpdated).not.toHaveBeenCalled()
    expect(management.activeMutation.value).toBeNull()
  })
})
