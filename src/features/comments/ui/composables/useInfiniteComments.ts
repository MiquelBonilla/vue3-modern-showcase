import { computed, ref } from 'vue'
import { recoverAuthSession } from '../../../auth/application/manageAuthSession'
import { getErrorMessage } from '../../../../shared/lib/http'
import { loadCommentsPage } from '../../application/loadCommentsPage'
import type {
  CommentRecord,
  CommentsPage,
  CommentsQuery,
} from '../../domain/comment'

const COMMENTS_PER_PAGE = 5

interface InfiniteCommentsOptions {
  loadPage?: (query: CommentsQuery) => Promise<CommentsPage>
  recoverSession?: typeof recoverAuthSession
  onActiveUserChange: (userId: string) => void
  isMutationBlocked: () => boolean
}

function compareComments(left: CommentRecord, right: CommentRecord): number {
  const dateOrder = left.createdAt.localeCompare(right.createdAt)
  return (
    dateOrder || left.id.localeCompare(right.id, undefined, { numeric: true })
  )
}

function mergeComments(
  current: CommentRecord[],
  incoming: CommentRecord[],
): CommentRecord[] {
  const directory = new Map(current.map((comment) => [comment.id, comment]))
  for (const comment of incoming) directory.set(comment.id, comment)
  return [...directory.values()].sort(compareComments)
}

export function useInfiniteComments(options: InfiniteCommentsOptions) {
  const comments = ref<CommentRecord[]>([])
  const loadedPages = ref(0)
  const totalItems = ref(0)
  const totalPages = ref(1)
  const isInitialLoading = ref(false)
  const isLoadingMore = ref(false)
  const initialError = ref('')
  const loadMoreError = ref('')
  const failedPage = ref<number | null>(null)
  const isInitialized = ref(false)
  const loadPage = options.loadPage ?? loadCommentsPage
  const recoverSession = options.recoverSession ?? recoverAuthSession
  const hasMore = computed(
    () => isInitialized.value && loadedPages.value < totalPages.value,
  )
  let requestId = 0
  let activePostId = ''
  let pendingResyncPages: number | null = null
  const locallyInsertedIds = new Set<string>()

  function reset() {
    requestId += 1
    activePostId = ''
    comments.value = []
    loadedPages.value = 0
    totalItems.value = 0
    totalPages.value = 1
    isInitialLoading.value = false
    isLoadingMore.value = false
    initialError.value = ''
    loadMoreError.value = ''
    failedPage.value = null
    isInitialized.value = false
    pendingResyncPages = null
    locallyInsertedIds.clear()
  }

  async function load(postId: string, page: number): Promise<boolean> {
    if (
      isInitialLoading.value ||
      isLoadingMore.value ||
      options.isMutationBlocked()
    )
      return false
    if (page > 1 && page > totalPages.value) return false

    const currentRequestId = ++requestId
    activePostId = postId
    const initial = page === 1 && comments.value.length === 0
    if (initial) isInitialLoading.value = true
    else isLoadingMore.value = true
    initialError.value = ''
    loadMoreError.value = ''
    failedPage.value = null

    try {
      const response = await loadPage({
        postId,
        page,
        perPage: COMMENTS_PER_PAGE,
      })
      if (currentRequestId !== requestId || postId !== activePostId)
        return false

      comments.value = mergeComments(comments.value, response.items)
      for (const comment of response.items)
        locallyInsertedIds.delete(comment.id)
      loadedPages.value = Math.max(loadedPages.value, response.page)
      if (response.page === 1) isInitialized.value = true
      totalItems.value = response.totalItems
      totalPages.value = Math.max(1, response.totalPages)
      options.onActiveUserChange(recoverSession()?.user.id ?? '')
      return true
    } catch (error) {
      if (currentRequestId !== requestId || postId !== activePostId)
        return false
      failedPage.value = page
      if (initial) initialError.value = getErrorMessage(error)
      else loadMoreError.value = getErrorMessage(error)
      return false
    } finally {
      if (currentRequestId === requestId) {
        isInitialLoading.value = false
        isLoadingMore.value = false
      }
    }
  }

  function loadInitial(postId: string) {
    return load(postId, 1)
  }

  function loadMore(postId: string) {
    if (!hasMore.value) return Promise.resolve(false)
    return load(postId, loadedPages.value + 1)
  }

  function retry(postId: string) {
    if (pendingResyncPages !== null) return resync(postId, pendingResyncPages)
    return load(
      postId,
      failedPage.value ?? (comments.value.length ? loadedPages.value + 1 : 1),
    )
  }

  function addCreatedComment(comment: CommentRecord) {
    if (comments.value.some((item) => item.id === comment.id)) return
    locallyInsertedIds.add(comment.id)
    comments.value = mergeComments(comments.value, [comment])
    totalItems.value += 1
    totalPages.value = Math.max(
      1,
      Math.ceil(totalItems.value / COMMENTS_PER_PAGE),
    )
  }

  function replaceComment(comment: CommentRecord) {
    if (!comments.value.some((item) => item.id === comment.id)) return
    comments.value = mergeComments(
      comments.value.filter((item) => item.id !== comment.id),
      [comment],
    )
  }

  async function resync(postId: string, pageCount: number): Promise<boolean> {
    const currentRequestId = ++requestId
    activePostId = postId
    pendingResyncPages = pageCount
    isLoadingMore.value = true
    loadMoreError.value = ''
    failedPage.value = null
    const synchronized: CommentRecord[] = []

    try {
      let latestTotal = totalItems.value
      let latestPages = totalPages.value
      for (let page = 1; page <= pageCount; page += 1) {
        const response = await loadPage({
          postId,
          page,
          perPage: COMMENTS_PER_PAGE,
        })
        if (currentRequestId !== requestId || postId !== activePostId)
          return false
        synchronized.push(...response.items)
        latestTotal = response.totalItems
        latestPages = Math.max(1, response.totalPages)
      }
      const insertedOutsideLoadedPages = comments.value.filter((comment) =>
        locallyInsertedIds.has(comment.id),
      )
      for (const comment of synchronized) locallyInsertedIds.delete(comment.id)
      comments.value = mergeComments(synchronized, insertedOutsideLoadedPages)
      totalItems.value = latestTotal
      totalPages.value = latestPages
      loadedPages.value = Math.min(pageCount, latestPages)
      pendingResyncPages = null
      options.onActiveUserChange(recoverSession()?.user.id ?? '')
      return true
    } catch (error) {
      if (currentRequestId !== requestId || postId !== activePostId)
        return false
      loadMoreError.value = getErrorMessage(error)
      return false
    } finally {
      if (currentRequestId === requestId) isLoadingMore.value = false
    }
  }

  function removeAndResync(
    postId: string,
    commentId: string,
  ): Promise<boolean> {
    locallyInsertedIds.delete(commentId)
    comments.value = comments.value.filter(
      (comment) => comment.id !== commentId,
    )
    totalItems.value = Math.max(0, totalItems.value - 1)
    totalPages.value = Math.max(
      1,
      Math.ceil(totalItems.value / COMMENTS_PER_PAGE),
    )
    const pagesToReload = Math.min(loadedPages.value, totalPages.value)
    if (pagesToReload === 0) return Promise.resolve(true)
    return resync(postId, pagesToReload)
  }

  function currentRequestId() {
    return requestId
  }

  return {
    comments,
    loadedPages,
    totalItems,
    totalPages,
    isInitialLoading,
    isLoadingMore,
    initialError,
    loadMoreError,
    isInitialized,
    hasMore,
    loadInitial,
    loadMore,
    retry,
    reset,
    addCreatedComment,
    replaceComment,
    removeAndResync,
    currentRequestId,
  }
}

export { COMMENTS_PER_PAGE }
