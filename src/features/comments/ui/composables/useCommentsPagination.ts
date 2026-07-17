import { ref } from 'vue'
import { recoverAuthSession } from '../../../auth/application/manageAuthSession'
import { getErrorMessage } from '../../../../shared/lib/http'
import { loadCommentsPage } from '../../application/loadCommentsPage'
import type { CommentRecord, CommentsPage, CommentsQuery } from '../../domain/comment'

const COMMENTS_PER_PAGE = 5

interface CommentsPaginationOptions {
  loadPage?: (query: CommentsQuery) => Promise<CommentsPage>
  recoverSession?: typeof recoverAuthSession
  onActiveUserChange: (userId: string) => void
  isMutationBlocked: () => boolean
  onBeforePageChange: () => void
}

export function useCommentsPagination(options: CommentsPaginationOptions) {
  const comments = ref<CommentRecord[]>([])
  const page = ref(1)
  const targetPage = ref(1)
  const totalItems = ref(0)
  const totalPages = ref(1)
  const isLoading = ref(false)
  const errorMessage = ref('')
  const loadPage = options.loadPage ?? loadCommentsPage
  const recoverSession = options.recoverSession ?? recoverAuthSession
  let requestId = 0

  function reset() {
    requestId += 1
    comments.value = []
    page.value = 1
    targetPage.value = 1
    totalItems.value = 0
    totalPages.value = 1
    isLoading.value = false
    errorMessage.value = ''
  }

  async function load(postId: string, requestedPage: number): Promise<boolean> {
    const currentRequestId = ++requestId
    targetPage.value = requestedPage
    isLoading.value = true
    errorMessage.value = ''

    try {
      const response = await loadPage({
        postId,
        page: requestedPage,
        perPage: COMMENTS_PER_PAGE,
      })

      if (currentRequestId !== requestId) {
        return false
      }

      comments.value = response.items
      page.value = response.page
      totalItems.value = response.totalItems
      totalPages.value = Math.max(1, response.totalPages)
      options.onActiveUserChange(recoverSession()?.user.id ?? '')
      return true
    }
    catch (error) {
      if (currentRequestId !== requestId) {
        return false
      }

      errorMessage.value = getErrorMessage(error)
      return false
    }
    finally {
      if (currentRequestId === requestId) {
        isLoading.value = false
      }
    }
  }

  function retry(postId: string) {
    return load(postId, targetPage.value)
  }

  function previous(postId: string) {
    if (isLoading.value || options.isMutationBlocked() || page.value <= 1) {
      return
    }

    options.onBeforePageChange()
    void load(postId, page.value - 1)
  }

  function next(postId: string) {
    if (isLoading.value || options.isMutationBlocked() || page.value >= totalPages.value) {
      return
    }

    options.onBeforePageChange()
    void load(postId, page.value + 1)
  }

  function currentRequestId() {
    return requestId
  }

  return {
    comments,
    page,
    targetPage,
    totalItems,
    totalPages,
    isLoading,
    errorMessage,
    load,
    retry,
    previous,
    next,
    reset,
    currentRequestId,
  }
}

export { COMMENTS_PER_PAGE }
