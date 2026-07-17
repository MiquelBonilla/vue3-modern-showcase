import { nextTick, ref, type Ref } from 'vue'
import { recoverAuthSession } from '../../../auth/application/manageAuthSession'
import { getErrorMessage } from '../../../../shared/lib/http'
import { deleteCommentById, updateCommentBody } from '../../application/mutateComment'
import type { CommentRecord, UpdateCommentInput } from '../../domain/comment'
import { COMMENTS_PER_PAGE } from './useCommentsPagination'

interface CommentManagementOptions {
  postId: Ref<string>
  activeUserId: Ref<string>
  commentsPage: Ref<number>
  commentsTotalItems: Ref<number>
  commentsTotalPages: Ref<number>
  isComposerSubmitting: () => boolean
  commentsRequestId: () => number
  reloadPage: (postId: string, page: number) => Promise<boolean>
  updateComment?: (input: UpdateCommentInput) => Promise<unknown>
  deleteComment?: (commentId: string) => Promise<void>
  recoverSession?: typeof recoverAuthSession
  focusElement?: (id: string) => boolean
}

export type ActiveCommentMutation = { commentId: string, type: 'delete' | 'update' }

export function useCommentManagement(options: CommentManagementOptions) {
  const editingCommentId = ref<string | null>(null)
  const editBody = ref('')
  const editValidationMessage = ref('')
  const pendingDeleteCommentId = ref<string | null>(null)
  const activeMutation = ref<ActiveCommentMutation | null>(null)
  const actionErrors = ref<Record<string, string>>({})
  const actionSessionExpired = ref<Record<string, boolean>>({})
  const updateComment = options.updateComment ?? updateCommentBody
  const deleteComment = options.deleteComment ?? deleteCommentById
  const recoverSession = options.recoverSession ?? recoverAuthSession
  const focusElement = options.focusElement ?? ((id: string) => {
    const element = document.getElementById(id)
    element?.focus()
    return Boolean(element)
  })
  let mutationId = 0

  function clearActionFeedback(commentId: string) {
    const nextErrors = { ...actionErrors.value }
    const nextExpired = { ...actionSessionExpired.value }
    delete nextErrors[commentId]
    delete nextExpired[commentId]
    actionErrors.value = nextErrors
    actionSessionExpired.value = nextExpired
  }

  function setActionError(commentId: string, message: string, sessionExpired = false) {
    actionErrors.value = { ...actionErrors.value, [commentId]: message }
    actionSessionExpired.value = { ...actionSessionExpired.value, [commentId]: sessionExpired }
  }

  function reset() {
    mutationId += 1
    editingCommentId.value = null
    editBody.value = ''
    editValidationMessage.value = ''
    pendingDeleteCommentId.value = null
    activeMutation.value = null
    actionErrors.value = {}
    actionSessionExpired.value = {}
  }

  function isOwnComment(comment: CommentRecord): boolean {
    return Boolean(options.activeUserId.value && comment.userId === options.activeUserId.value)
  }

  function startEditing(comment: CommentRecord) {
    if (activeMutation.value || options.isComposerSubmitting()) return
    editingCommentId.value = comment.id
    editBody.value = comment.body
    editValidationMessage.value = ''
    pendingDeleteCommentId.value = null
    clearActionFeedback(comment.id)
    void nextTick(() => focusElement(`edit-comment-${comment.id}`))
  }

  function cancelEditing() {
    const commentId = editingCommentId.value
    editingCommentId.value = null
    editBody.value = ''
    editValidationMessage.value = ''
    if (commentId) void nextTick(() => focusElement(`edit-comment-action-${commentId}`))
  }

  function requestDeletion(comment: CommentRecord) {
    if (activeMutation.value || options.isComposerSubmitting()) return
    pendingDeleteCommentId.value = comment.id
    cancelEditing()
    clearActionFeedback(comment.id)
    void nextTick(() => focusElement(`confirm-delete-comment-${comment.id}`))
  }

  function cancelDeletion() {
    const commentId = pendingDeleteCommentId.value
    pendingDeleteCommentId.value = null
    if (commentId) void nextTick(() => focusElement(`delete-comment-action-${commentId}`))
  }

  function resolveSession(comment: CommentRecord) {
    const session = recoverSession()
    options.activeUserId.value = session?.user.id ?? ''
    if (!session) {
      setActionError(comment.id, 'Your session has expired. Sign in again to continue.', true)
      return null
    }
    if (session.user.id !== comment.userId) {
      setActionError(comment.id, 'You can only manage your own comments.')
      return null
    }
    return session
  }

  async function saveEdit(comment: CommentRecord) {
    if (activeMutation.value || options.isComposerSubmitting()) return
    const normalizedBody = editBody.value.trim()
    if (!normalizedBody) {
      editValidationMessage.value = 'The comment cannot be empty.'
      return
    }
    if (!resolveSession(comment)) return

    const currentMutationId = ++mutationId
    const requestedPostId = options.postId.value
    const commentsRequestId = options.commentsRequestId()
    let shouldRestoreFocus = false
    activeMutation.value = { commentId: comment.id, type: 'update' }
    editValidationMessage.value = ''
    clearActionFeedback(comment.id)

    try {
      await updateComment({ commentId: comment.id, body: normalizedBody })
      if (currentMutationId !== mutationId || requestedPostId !== options.postId.value || commentsRequestId !== options.commentsRequestId()) return
      editingCommentId.value = null
      editBody.value = ''
      shouldRestoreFocus = await options.reloadPage(requestedPostId, options.commentsPage.value)
    }
    catch (error) {
      if (currentMutationId !== mutationId || requestedPostId !== options.postId.value || commentsRequestId !== options.commentsRequestId()) return
      setActionError(comment.id, getErrorMessage(error))
    }
    finally {
      if (currentMutationId === mutationId && requestedPostId === options.postId.value) activeMutation.value = null
    }

    if (!shouldRestoreFocus) return
    await nextTick()
    if (currentMutationId !== mutationId || requestedPostId !== options.postId.value || activeMutation.value) return
    if (!focusElement(`edit-comment-action-${comment.id}`)) {
      focusElement('comments-title')
    }
  }

  async function confirmDeletion(comment: CommentRecord) {
    if (activeMutation.value || options.isComposerSubmitting() || !resolveSession(comment)) return
    const currentMutationId = ++mutationId
    const requestedPostId = options.postId.value
    const commentsRequestId = options.commentsRequestId()
    const totalBeforeDeletion = options.commentsTotalItems.value
    activeMutation.value = { commentId: comment.id, type: 'delete' }
    clearActionFeedback(comment.id)

    try {
      await deleteComment(comment.id)
      if (currentMutationId !== mutationId || requestedPostId !== options.postId.value || commentsRequestId !== options.commentsRequestId()) return
      const nextTotal = Math.max(0, totalBeforeDeletion - 1)
      const nextPages = Math.max(1, Math.ceil(nextTotal / COMMENTS_PER_PAGE))
      const targetPage = Math.min(options.commentsPage.value, nextPages)
      pendingDeleteCommentId.value = null
      options.commentsTotalItems.value = nextTotal
      options.commentsTotalPages.value = nextPages
      const reloaded = await options.reloadPage(requestedPostId, targetPage)
      if (reloaded && currentMutationId === mutationId && requestedPostId === options.postId.value) {
        await nextTick()
        focusElement('comments-title')
      }
    }
    catch (error) {
      if (currentMutationId !== mutationId || requestedPostId !== options.postId.value || commentsRequestId !== options.commentsRequestId()) return
      setActionError(comment.id, getErrorMessage(error))
    }
    finally {
      if (currentMutationId === mutationId && requestedPostId === options.postId.value) activeMutation.value = null
    }
  }

  return {
    editingCommentId,
    editBody,
    editValidationMessage,
    pendingDeleteCommentId,
    activeMutation,
    actionErrors,
    actionSessionExpired,
    isOwnComment,
    startEditing,
    cancelEditing,
    requestDeletion,
    cancelDeletion,
    saveEdit,
    confirmDeletion,
    reset,
  }
}
