import { ref, type Ref } from 'vue'
import { recoverAuthSession } from '../../../auth/application/manageAuthSession'
import { getErrorMessage } from '../../../../shared/lib/http'
import { createCommentForPost } from '../../application/mutateComment'
import type { CommentRecord, CreateCommentInput } from '../../domain/comment'

interface CommentComposerOptions {
  postId: Ref<string>
  activeUserId: Ref<string>
  isManagementBusy: () => boolean
  onCreated: (comment: CommentRecord) => void
  createComment?: (input: CreateCommentInput) => Promise<CommentRecord>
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
      submissionError.value =
        'Your session has expired. Sign in again to publish.'
      return
    }

    options.activeUserId.value = session.user.id
    const currentMutationId = ++mutationId
    const requestedPostId = options.postId.value
    isSubmitting.value = true
    isSessionExpired.value = false
    validationMessage.value = ''
    submissionError.value = ''
    successMessage.value = ''

    try {
      const createdComment = await createComment({
        postId: requestedPostId,
        userId: session.user.id,
        body: normalizedBody,
      })

      if (
        currentMutationId !== mutationId ||
        requestedPostId !== options.postId.value
      ) {
        return
      }

      body.value = ''
      successMessage.value = 'Comment published.'
      options.onCreated(createdComment)
    } catch (error) {
      if (
        currentMutationId !== mutationId ||
        requestedPostId !== options.postId.value
      ) {
        return
      }

      submissionError.value = getErrorMessage(error)
    } finally {
      if (
        currentMutationId === mutationId &&
        requestedPostId === options.postId.value
      ) {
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
