import { ref, type Ref } from 'vue'
import { recoverAuthSession } from '../../../auth/application/manageAuthSession'
import { getErrorMessage } from '../../../../shared/lib/http'
import { createCommentForPost } from '../../application/mutateComment'
import type { CreateCommentInput } from '../../domain/comment'
import { COMMENTS_PER_PAGE } from './useCommentsPagination'

interface CommentComposerOptions {
  postId: Ref<string>
  activeUserId: Ref<string>
  totalItems: Ref<number>
  totalPages: Ref<number>
  isManagementBusy: () => boolean
  reloadPage: (postId: string, page: number) => Promise<boolean>
  createComment?: (input: CreateCommentInput) => Promise<unknown>
  recoverSession?: typeof recoverAuthSession
}

export function useCommentComposer(options: CommentComposerOptions) {
  const body = ref('')
  const validationMessage = ref('')
  const submissionError = ref('')
  const successMessage = ref('')
  const isSubmitting = ref(false)
  const isSessionExpired = ref(false)
  const createComment = options.createComment ?? createCommentForPost
  const recoverSession = options.recoverSession ?? recoverAuthSession
  let mutationId = 0

  function reset() {
    mutationId += 1
    body.value = ''
    validationMessage.value = ''
    submissionError.value = ''
    successMessage.value = ''
    isSubmitting.value = false
    isSessionExpired.value = false
  }

  function handleInput() {
    validationMessage.value = ''
    submissionError.value = ''
    successMessage.value = ''
  }

  async function submit() {
    if (isSubmitting.value || options.isManagementBusy()) {
      return
    }

    const normalizedBody = body.value.trim()

    if (!normalizedBody) {
      validationMessage.value = 'Write a comment before publishing.'
      return
    }

    const session = recoverSession()

    if (!session) {
      options.activeUserId.value = ''
      isSessionExpired.value = true
      submissionError.value = 'Your session has expired. Sign in again to publish.'
      return
    }

    options.activeUserId.value = session.user.id
    const currentMutationId = ++mutationId
    const requestedPostId = options.postId.value
    const totalItemsBeforeCreation = options.totalItems.value
    isSubmitting.value = true
    isSessionExpired.value = false
    validationMessage.value = ''
    submissionError.value = ''
    successMessage.value = ''

    try {
      await createComment({
        postId: requestedPostId,
        userId: session.user.id,
        body: normalizedBody,
      })

      if (currentMutationId !== mutationId || requestedPostId !== options.postId.value) {
        return
      }

      const nextTotalItems = totalItemsBeforeCreation + 1
      const targetPage = Math.max(1, Math.ceil(nextTotalItems / COMMENTS_PER_PAGE))
      body.value = ''
      successMessage.value = 'Comment published.'
      options.totalItems.value = nextTotalItems
      options.totalPages.value = targetPage
      await options.reloadPage(requestedPostId, targetPage)
    }
    catch (error) {
      if (currentMutationId !== mutationId || requestedPostId !== options.postId.value) {
        return
      }

      submissionError.value = getErrorMessage(error)
    }
    finally {
      if (currentMutationId === mutationId && requestedPostId === options.postId.value) {
        isSubmitting.value = false
      }
    }
  }

  return {
    body,
    validationMessage,
    submissionError,
    successMessage,
    isSubmitting,
    isSessionExpired,
    reset,
    handleInput,
    submit,
  }
}
