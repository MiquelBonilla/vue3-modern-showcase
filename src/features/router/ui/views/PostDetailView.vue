<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getErrorMessage } from '../../../../shared/lib/http'
import { loadCommentsPage } from '../../../comments/application/loadCommentsPage'
import {
  createCommentForPost,
  deleteCommentById,
  updateCommentBody,
} from '../../../comments/application/mutateComment'
import type { CommentRecord } from '../../../comments/domain/comment'
import CommentCard from '../../../comments/ui/CommentCard.vue'
import { recoverAuthSession } from '../../../auth/application/manageAuthSession'
import { loadPostDetail } from '../../../posts/application/loadPostDetail'
import type { PostDetail } from '../../../posts/domain/post'
import { routeNames } from '../../domain/routeNames'

const COMMENTS_PER_PAGE = 5

const route = useRoute()
const postId = computed(() => String(route.params.postId ?? ''))
const post = ref<PostDetail | null>(null)
const isPostLoading = ref(true)
const postErrorMessage = ref('')
const comments = ref<CommentRecord[]>([])
const commentsPage = ref(1)
const commentsTargetPage = ref(1)
const commentsTotalItems = ref(0)
const commentsTotalPages = ref(1)
const isCommentsLoading = ref(false)
const commentsErrorMessage = ref('')
const commentBody = ref('')
const commentValidationMessage = ref('')
const commentSubmissionError = ref('')
const commentSuccessMessage = ref('')
const isCommentSubmitting = ref(false)
const isCommentSessionExpired = ref(false)
const activeUserId = ref('')
const editingCommentId = ref<string | null>(null)
const editCommentBody = ref('')
const editValidationMessage = ref('')
const pendingDeleteCommentId = ref<string | null>(null)
const activeCommentMutation = ref<{ commentId: string, type: 'delete' | 'update' } | null>(null)
const commentActionErrors = ref<Record<string, string>>({})
const commentActionSessionExpired = ref<Record<string, boolean>>({})
let latestPostRequestId = 0
let latestCommentsRequestId = 0
let latestCommentMutationId = 0
let latestManagementMutationId = 0

function formatPublishedAt(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function resetCommentsState() {
  latestCommentsRequestId += 1
  comments.value = []
  commentsPage.value = 1
  commentsTargetPage.value = 1
  commentsTotalItems.value = 0
  commentsTotalPages.value = 1
  isCommentsLoading.value = false
  commentsErrorMessage.value = ''
}

async function fetchCommentsPage(requestedPostId: string, page: number, postRequestId: number) {
  const commentsRequestId = ++latestCommentsRequestId
  commentsTargetPage.value = page
  isCommentsLoading.value = true
  commentsErrorMessage.value = ''

  try {
    const response = await loadCommentsPage({
      postId: requestedPostId,
      page,
      perPage: COMMENTS_PER_PAGE,
    })

    if (
      postRequestId !== latestPostRequestId
      || commentsRequestId !== latestCommentsRequestId
    ) {
      return false
    }

    comments.value = response.items
    commentsPage.value = response.page
    commentsTotalItems.value = response.totalItems
    commentsTotalPages.value = Math.max(1, response.totalPages)
    activeUserId.value = recoverAuthSession()?.user.id ?? ''
    return true
  }
  catch (error) {
    if (
      postRequestId !== latestPostRequestId
      || commentsRequestId !== latestCommentsRequestId
    ) {
      return false
    }

    commentsErrorMessage.value = getErrorMessage(error)
    return false
  }
  finally {
    if (
      postRequestId === latestPostRequestId
      && commentsRequestId === latestCommentsRequestId
    ) {
      isCommentsLoading.value = false
    }
  }
}

async function fetchPostView(requestedPostId: string) {
  const postRequestId = ++latestPostRequestId
  resetCommentsState()
  post.value = null
  postErrorMessage.value = ''
  isPostLoading.value = true

  try {
    const loadedPost = await loadPostDetail(requestedPostId)

    if (postRequestId !== latestPostRequestId) {
      return
    }

    post.value = loadedPost
    isPostLoading.value = false

    if (loadedPost) {
      await fetchCommentsPage(requestedPostId, 1, postRequestId)
    }
  }
  catch (error) {
    if (postRequestId !== latestPostRequestId) {
      return
    }

    postErrorMessage.value = getErrorMessage(error)
  }
  finally {
    if (postRequestId === latestPostRequestId) {
      isPostLoading.value = false
    }
  }
}

function retryPost() {
  void fetchPostView(postId.value)
}

function retryComments() {
  void fetchCommentsPage(postId.value, commentsTargetPage.value, latestPostRequestId)
}

function loadPreviousCommentsPage() {
  if (
    isCommentsLoading.value
    || isCommentSubmitting.value
    || activeCommentMutation.value
    || commentsPage.value <= 1
  ) {
    return
  }

  resetCommentManagement()
  void fetchCommentsPage(postId.value, commentsPage.value - 1, latestPostRequestId)
}

function loadNextCommentsPage() {
  if (
    isCommentsLoading.value
    || isCommentSubmitting.value
    || activeCommentMutation.value
    || commentsPage.value >= commentsTotalPages.value
  ) {
    return
  }

  resetCommentManagement()
  void fetchCommentsPage(postId.value, commentsPage.value + 1, latestPostRequestId)
}

function isOwnComment(comment: CommentRecord): boolean {
  return Boolean(activeUserId.value && comment.userId === activeUserId.value)
}

function focusCommentsHeading() {
  document.getElementById('comments-title')?.focus()
}

function clearCommentActionFeedback(commentId: string) {
  const nextErrors = { ...commentActionErrors.value }
  const nextExpired = { ...commentActionSessionExpired.value }
  delete nextErrors[commentId]
  delete nextExpired[commentId]
  commentActionErrors.value = nextErrors
  commentActionSessionExpired.value = nextExpired
}

function setCommentActionError(commentId: string, message: string, sessionExpired = false) {
  commentActionErrors.value = {
    ...commentActionErrors.value,
    [commentId]: message,
  }
  commentActionSessionExpired.value = {
    ...commentActionSessionExpired.value,
    [commentId]: sessionExpired,
  }
}

function resetCommentManagement() {
  latestManagementMutationId += 1
  editingCommentId.value = null
  editCommentBody.value = ''
  editValidationMessage.value = ''
  pendingDeleteCommentId.value = null
  activeCommentMutation.value = null
  commentActionErrors.value = {}
  commentActionSessionExpired.value = {}
}

function startEditingComment(comment: CommentRecord) {
  if (activeCommentMutation.value || isCommentSubmitting.value) {
    return
  }

  editingCommentId.value = comment.id
  editCommentBody.value = comment.body
  editValidationMessage.value = ''
  pendingDeleteCommentId.value = null
  clearCommentActionFeedback(comment.id)
  void nextTick(() => {
    document.getElementById(`edit-comment-${comment.id}`)?.focus()
  })
}

function cancelEditingComment() {
  const commentId = editingCommentId.value
  editingCommentId.value = null
  editCommentBody.value = ''
  editValidationMessage.value = ''

  if (commentId) {
    void nextTick(() => {
      document.getElementById(`edit-comment-action-${commentId}`)?.focus()
    })
  }
}

function requestCommentDeletion(comment: CommentRecord) {
  if (activeCommentMutation.value || isCommentSubmitting.value) {
    return
  }

  pendingDeleteCommentId.value = comment.id
  cancelEditingComment()
  clearCommentActionFeedback(comment.id)
  void nextTick(() => {
    document.getElementById(`confirm-delete-comment-${comment.id}`)?.focus()
  })
}

function cancelCommentDeletion() {
  const commentId = pendingDeleteCommentId.value
  pendingDeleteCommentId.value = null

  if (commentId) {
    void nextTick(() => {
      document.getElementById(`delete-comment-action-${commentId}`)?.focus()
    })
  }
}

function resolveManagementSession(comment: CommentRecord) {
  const session = recoverAuthSession()
  activeUserId.value = session?.user.id ?? ''

  if (!session) {
    setCommentActionError(comment.id, 'Your session has expired. Sign in again to continue.', true)
    return null
  }

  if (session.user.id !== comment.userId) {
    setCommentActionError(comment.id, 'You can only manage your own comments.')
    return null
  }

  return session
}

async function saveCommentEdit(comment: CommentRecord) {
  if (activeCommentMutation.value || isCommentSubmitting.value) {
    return
  }

  const normalizedBody = editCommentBody.value.trim()

  if (!normalizedBody) {
    editValidationMessage.value = 'The comment cannot be empty.'
    return
  }

  if (!resolveManagementSession(comment)) {
    return
  }

  const mutationId = ++latestManagementMutationId
  const postRequestId = latestPostRequestId
  const commentsRequestId = latestCommentsRequestId
  let shouldRestoreFocus = false
  activeCommentMutation.value = { commentId: comment.id, type: 'update' }
  editValidationMessage.value = ''
  clearCommentActionFeedback(comment.id)

  try {
    await updateCommentBody({
      commentId: comment.id,
      body: normalizedBody,
    })

    if (
      mutationId !== latestManagementMutationId
      || postRequestId !== latestPostRequestId
      || commentsRequestId !== latestCommentsRequestId
    ) {
      return
    }

    editingCommentId.value = null
    editCommentBody.value = ''
    const reloaded = await fetchCommentsPage(postId.value, commentsPage.value, postRequestId)

    shouldRestoreFocus = reloaded
  }
  catch (error) {
    if (
      mutationId !== latestManagementMutationId
      || postRequestId !== latestPostRequestId
      || commentsRequestId !== latestCommentsRequestId
    ) {
      return
    }

    setCommentActionError(comment.id, getErrorMessage(error))
  }
  finally {
    if (mutationId === latestManagementMutationId && postRequestId === latestPostRequestId) {
      activeCommentMutation.value = null
    }
  }

  if (!shouldRestoreFocus) {
    return
  }

  await nextTick()

  if (
    mutationId !== latestManagementMutationId
    || postRequestId !== latestPostRequestId
    || activeCommentMutation.value
  ) {
    return
  }

  const editAction = document.getElementById(`edit-comment-action-${comment.id}`)

  if (editAction) {
    editAction.focus()
  }
  else {
    focusCommentsHeading()
  }
}

async function confirmCommentDeletion(comment: CommentRecord) {
  if (activeCommentMutation.value || isCommentSubmitting.value) {
    return
  }

  if (!resolveManagementSession(comment)) {
    return
  }

  const mutationId = ++latestManagementMutationId
  const postRequestId = latestPostRequestId
  const commentsRequestId = latestCommentsRequestId
  const totalItemsBeforeDeletion = commentsTotalItems.value
  activeCommentMutation.value = { commentId: comment.id, type: 'delete' }
  clearCommentActionFeedback(comment.id)

  try {
    await deleteCommentById(comment.id)

    if (
      mutationId !== latestManagementMutationId
      || postRequestId !== latestPostRequestId
      || commentsRequestId !== latestCommentsRequestId
    ) {
      return
    }

    const nextTotalItems = Math.max(0, totalItemsBeforeDeletion - 1)
    const nextTotalPages = Math.max(1, Math.ceil(nextTotalItems / COMMENTS_PER_PAGE))
    const targetPage = Math.min(commentsPage.value, nextTotalPages)
    pendingDeleteCommentId.value = null
    commentsTotalItems.value = nextTotalItems
    commentsTotalPages.value = nextTotalPages
    const reloaded = await fetchCommentsPage(postId.value, targetPage, postRequestId)

    if (
      reloaded
      && mutationId === latestManagementMutationId
      && postRequestId === latestPostRequestId
    ) {
      await nextTick()
      focusCommentsHeading()
    }
  }
  catch (error) {
    if (
      mutationId !== latestManagementMutationId
      || postRequestId !== latestPostRequestId
      || commentsRequestId !== latestCommentsRequestId
    ) {
      return
    }

    setCommentActionError(comment.id, getErrorMessage(error))
  }
  finally {
    if (mutationId === latestManagementMutationId && postRequestId === latestPostRequestId) {
      activeCommentMutation.value = null
    }
  }
}

function resetCommentComposer() {
  latestCommentMutationId += 1
  commentBody.value = ''
  commentValidationMessage.value = ''
  commentSubmissionError.value = ''
  commentSuccessMessage.value = ''
  isCommentSubmitting.value = false
  isCommentSessionExpired.value = false
}

function handleCommentInput() {
  commentValidationMessage.value = ''
  commentSubmissionError.value = ''
  commentSuccessMessage.value = ''
}

async function submitComment() {
  if (isCommentSubmitting.value || activeCommentMutation.value) {
    return
  }

  const normalizedBody = commentBody.value.trim()

  if (!normalizedBody) {
    commentValidationMessage.value = 'Write a comment before publishing.'
    return
  }

  const session = recoverAuthSession()

  if (!session) {
    activeUserId.value = ''
    isCommentSessionExpired.value = true
    commentSubmissionError.value = 'Your session has expired. Sign in again to publish.'
    return
  }

  activeUserId.value = session.user.id

  const mutationId = ++latestCommentMutationId
  const postRequestId = latestPostRequestId
  const requestedPostId = postId.value
  const totalItemsBeforeCreation = commentsTotalItems.value
  isCommentSubmitting.value = true
  isCommentSessionExpired.value = false
  commentValidationMessage.value = ''
  commentSubmissionError.value = ''
  commentSuccessMessage.value = ''

  try {
    await createCommentForPost({
      postId: requestedPostId,
      userId: session.user.id,
      body: normalizedBody,
    })

    if (
      mutationId !== latestCommentMutationId
      || postRequestId !== latestPostRequestId
    ) {
      return
    }

    const nextTotalItems = totalItemsBeforeCreation + 1
    const targetPage = Math.max(1, Math.ceil(nextTotalItems / COMMENTS_PER_PAGE))
    commentBody.value = ''
    commentSuccessMessage.value = 'Comment published.'
    commentsTotalItems.value = nextTotalItems
    commentsTotalPages.value = targetPage

    await fetchCommentsPage(requestedPostId, targetPage, postRequestId)
  }
  catch (error) {
    if (
      mutationId !== latestCommentMutationId
      || postRequestId !== latestPostRequestId
    ) {
      return
    }

    commentSubmissionError.value = getErrorMessage(error)
  }
  finally {
    if (
      mutationId === latestCommentMutationId
      && postRequestId === latestPostRequestId
    ) {
      isCommentSubmitting.value = false
    }
  }
}

watch(postId, (requestedPostId) => {
  resetCommentManagement()
  resetCommentComposer()
  void fetchPostView(requestedPostId)
}, { immediate: true })
</script>

<template>
  <main class="post-detail-view">
    <RouterLink class="post-detail-view__back-link" :to="{ name: routeNames.home }">
      <span aria-hidden="true">←</span>
      Back to posts
    </RouterLink>

    <section v-if="isPostLoading" class="post-detail-view__state" aria-live="polite">
      <p>Loading post...</p>
    </section>

    <section
      v-else-if="postErrorMessage"
      class="post-detail-view__state post-detail-view__state--error"
      role="alert"
    >
      <p>{{ postErrorMessage }}</p>
      <button class="post-detail-view__action" type="button" @click="retryPost">
        Try again
      </button>
    </section>

    <section v-else-if="!post" class="post-detail-view__state">
      <h1>Post not found</h1>
      <p>The requested post does not exist or is no longer available.</p>
    </section>

    <template v-else>
      <article class="post-detail-view__article">
        <header class="post-detail-view__header">
          <div class="post-detail-view__meta">
            <span>{{ post.author?.username ?? 'Unknown author' }}</span>
            <time :datetime="post.createdAt">{{ formatPublishedAt(post.createdAt) }}</time>
          </div>

          <h1>{{ post.title }}</h1>

          <ul v-if="post.tags.length" class="post-detail-view__tags" aria-label="Post tags">
            <li v-for="tag in post.tags" :key="tag">
              {{ tag }}
            </li>
          </ul>
        </header>

        <p class="post-detail-view__body">
          {{ post.body }}
        </p>
      </article>

      <section class="post-detail-view__comments" aria-labelledby="comments-title">
        <header class="post-detail-view__comments-header">
          <div>
            <p class="post-detail-view__eyebrow">Discussion</p>
            <h2 id="comments-title" tabindex="-1">Comments</h2>
          </div>
          <p>{{ commentsTotalItems }} total</p>
        </header>

        <div v-if="isCommentsLoading" class="post-detail-view__comments-state" role="status">
          Loading comments...
        </div>

        <div
          v-else-if="commentsErrorMessage"
          class="post-detail-view__comments-state post-detail-view__comments-state--error"
          role="alert"
        >
          <p>{{ commentsErrorMessage }}</p>
          <button class="post-detail-view__action" type="button" @click="retryComments">
            Try again
          </button>
        </div>

        <p v-else-if="commentsTotalItems === 0" class="post-detail-view__comments-state">
          No comments yet.
        </p>

        <ol v-else class="post-detail-view__comments-list">
          <li v-for="comment in comments" :key="comment.id">
            <CommentCard
              :comment="comment"
              :can-manage="isOwnComment(comment)"
              :is-editing="editingCommentId === comment.id"
              :is-delete-pending="pendingDeleteCommentId === comment.id"
              :is-busy="isCommentSubmitting || Boolean(activeCommentMutation)"
              :is-updating="activeCommentMutation?.commentId === comment.id && activeCommentMutation.type === 'update'"
              :is-deleting="activeCommentMutation?.commentId === comment.id && activeCommentMutation.type === 'delete'"
              :edit-body="editingCommentId === comment.id ? editCommentBody : ''"
              :edit-validation-message="editingCommentId === comment.id ? editValidationMessage : ''"
              :action-error="commentActionErrors[comment.id] ?? ''"
              :session-expired="commentActionSessionExpired[comment.id] ?? false"
              :formatted-date="formatPublishedAt(comment.createdAt)"
              @start-edit="startEditingComment(comment)"
              @cancel-edit="cancelEditingComment"
              @save-edit="saveCommentEdit(comment)"
              @request-delete="requestCommentDeletion(comment)"
              @cancel-delete="cancelCommentDeletion"
              @confirm-delete="confirmCommentDeletion(comment)"
              @clear-edit-validation="editValidationMessage = ''"
              @update:edit-body="editCommentBody = $event"
            />
          </li>
        </ol>

        <nav
          v-if="!commentsErrorMessage && commentsTotalPages > 1"
          class="post-detail-view__pagination"
          aria-label="Comments pagination"
        >
          <button
            class="post-detail-view__pagination-button"
            type="button"
            :disabled="isCommentsLoading || isCommentSubmitting || Boolean(activeCommentMutation) || commentsPage === 1"
            @click="loadPreviousCommentsPage"
          >
            Previous
          </button>

          <p aria-live="polite">
            Page {{ commentsPage }} of {{ commentsTotalPages }}
          </p>

          <button
            class="post-detail-view__pagination-button"
            type="button"
            :disabled="isCommentsLoading || isCommentSubmitting || Boolean(activeCommentMutation) || commentsPage === commentsTotalPages"
            @click="loadNextCommentsPage"
          >
            Next
          </button>
        </nav>

        <form class="comment-form" @submit.prevent="submitComment">
          <label class="comment-form__field">
            <span>Add a comment</span>
            <textarea
              v-model="commentBody"
              name="comment-body"
              rows="4"
              placeholder="Share your thoughts"
              required
              :disabled="isCommentSubmitting"
              :aria-describedby="commentValidationMessage ? 'comment-validation-message' : undefined"
              @input="handleCommentInput"
            />
          </label>

          <p
            v-if="commentValidationMessage"
            id="comment-validation-message"
            class="comment-form__feedback comment-form__feedback--error"
            role="alert"
          >
            {{ commentValidationMessage }}
          </p>

          <div
            v-if="commentSubmissionError"
            class="comment-form__feedback comment-form__feedback--error"
            role="alert"
          >
            <p>{{ commentSubmissionError }}</p>
            <RouterLink
              v-if="isCommentSessionExpired"
              class="comment-form__sign-in"
              :to="{ name: routeNames.login }"
            >
              Sign in
            </RouterLink>
          </div>

          <p
            v-if="commentSuccessMessage"
            class="comment-form__feedback comment-form__feedback--success"
            role="status"
          >
            {{ commentSuccessMessage }}
          </p>

          <button
            class="comment-form__submit"
            type="submit"
            :disabled="isCommentSubmitting || Boolean(activeCommentMutation) || Boolean(editingCommentId) || Boolean(pendingDeleteCommentId) || isCommentsLoading || Boolean(commentsErrorMessage)"
          >
            {{ isCommentSubmitting ? 'Publishing...' : 'Publish comment' }}
          </button>
        </form>
      </section>
    </template>
  </main>
</template>

<style scoped>
.post-detail-view {
  display: grid;
  gap: var(--space-5);
  width: min(100%, 70rem);
  margin: 0 auto;
  padding: clamp(2rem, 5vw, 4rem) 1rem;
}

.post-detail-view__back-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  width: fit-content;
  color: var(--color-secondary);
  font-weight: 700;
  text-decoration: none;
}

.post-detail-view__back-link:hover,
.post-detail-view__back-link:focus-visible {
  outline: none;
  text-decoration: underline;
  text-underline-offset: 0.3rem;
}

.post-detail-view__state,
.post-detail-view__article,
.post-detail-view__comments {
  background:
    linear-gradient(180deg, rgba(255, 248, 238, 0.96), rgba(250, 242, 231, 0.9)),
    var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: clamp(1.5rem, 3vw, 2rem);
  box-shadow: 0 24px 52px rgba(36, 28, 21, 0.09);
}

.post-detail-view__state {
  display: grid;
  place-items: center;
  gap: var(--space-4);
  min-height: 45vh;
  padding: var(--space-6);
  color: var(--color-text-muted);
  text-align: center;
}

.post-detail-view__state h1 {
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(2rem, 6vw, 3.5rem);
}

.post-detail-view__state--error,
.post-detail-view__comments-state--error {
  color: var(--color-primary);
  border-color: rgba(177, 77, 47, 0.28);
}

.post-detail-view__article {
  overflow: hidden;
}

.post-detail-view__header {
  display: grid;
  gap: var(--space-5);
  padding: clamp(1.5rem, 5vw, 3.5rem);
  background:
    radial-gradient(circle at top right, rgba(47, 108, 99, 0.16), transparent 34%),
    radial-gradient(circle at bottom left, rgba(177, 77, 47, 0.08), transparent 28%);
}

.post-detail-view__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  color: var(--color-text-muted);
  font-size: 0.92rem;
}

.post-detail-view__header h1 {
  max-width: 22ch;
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(2.2rem, 7vw, 4.4rem);
  line-height: 1;
}

.post-detail-view__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  list-style: none;
}

.post-detail-view__tags li {
  padding: 0.45rem 0.8rem;
  color: var(--color-heading);
  background: rgba(47, 108, 99, 0.1);
  border-radius: 999px;
  font-size: 0.88rem;
}

.post-detail-view__body {
  padding: clamp(1.5rem, 5vw, 3.5rem);
  color: var(--color-text);
  font-size: clamp(1.05rem, 2vw, 1.2rem);
  line-height: 1.8;
  white-space: pre-wrap;
}

.post-detail-view__comments {
  display: grid;
  gap: var(--space-5);
  padding: clamp(1.25rem, 4vw, 2.5rem);
}

.post-detail-view__comments-header {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: var(--space-4);
}

.post-detail-view__comments-header h2 {
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(1.8rem, 5vw, 2.7rem);
}

.post-detail-view__comments-header > p,
.post-detail-view__eyebrow {
  color: var(--color-text-muted);
}

.post-detail-view__eyebrow {
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.post-detail-view__comments-state {
  display: grid;
  place-items: center;
  gap: var(--space-4);
  min-height: 10rem;
  padding: var(--space-5);
  color: var(--color-text-muted);
  background: rgba(255, 255, 255, 0.42);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
  text-align: center;
}

.comment-form {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-5);
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
}

.comment-form__field {
  display: grid;
  gap: var(--space-2);
}

.comment-form__field span {
  color: var(--color-heading);
  font-size: 0.92rem;
  font-weight: 700;
}

.comment-form__field textarea {
  width: 100%;
  min-height: 7rem;
  padding: var(--space-4);
  resize: vertical;
  color: var(--color-heading);
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(36, 28, 21, 0.14);
  border-radius: 1rem;
  transition:
    border-color 120ms ease,
    box-shadow 120ms ease;
}

.comment-form__field textarea:focus-visible {
  outline: none;
  border-color: rgba(47, 108, 99, 0.45);
  box-shadow: 0 0 0 4px rgba(47, 108, 99, 0.14);
}

.comment-form__field textarea:disabled {
  cursor: wait;
  opacity: 0.68;
}

.comment-form__feedback {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
}

.comment-form__feedback--error {
  color: var(--color-primary);
  background: rgba(177, 77, 47, 0.06);
  border: 1px solid rgba(177, 77, 47, 0.24);
}

.comment-form__feedback--success {
  color: var(--color-secondary);
  background: rgba(47, 108, 99, 0.08);
  border: 1px solid rgba(47, 108, 99, 0.2);
}

.comment-form__sign-in {
  display: inline-block;
  margin-top: var(--space-2);
  color: var(--color-heading);
  font-weight: 700;
  text-underline-offset: 0.2rem;
}

.comment-form__submit {
  justify-self: end;
  padding: 0.85rem 1.2rem;
  color: #fff8ee;
  background: linear-gradient(135deg, #203a34, #2f6c63);
  border: 0;
  border-radius: 999px;
  box-shadow: 0 14px 24px rgba(32, 58, 52, 0.16);
  cursor: pointer;
  font-weight: 700;
  transition:
    filter 140ms ease,
    transform 140ms ease,
    box-shadow 140ms ease;
}

.comment-form__submit:hover:not(:disabled),
.comment-form__submit:focus-visible {
  outline: none;
  filter: brightness(1.04);
  transform: translateY(-1px);
  box-shadow: 0 18px 28px rgba(32, 58, 52, 0.2);
}

.comment-form__submit:disabled {
  cursor: not-allowed;
  opacity: 0.58;
  box-shadow: none;
}

.post-detail-view__comments-list {
  display: grid;
  gap: var(--space-4);
  list-style: none;
}

.post-detail-view__pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  color: var(--color-text-muted);
}

.post-detail-view__pagination-button,
.post-detail-view__action {
  padding: 0.7rem 1rem;
  color: var(--color-secondary);
  background: rgba(47, 108, 99, 0.08);
  border: 1px solid rgba(47, 108, 99, 0.22);
  border-radius: 999px;
  cursor: pointer;
  font-weight: 700;
  transition:
    background 140ms ease,
    border-color 140ms ease,
    transform 140ms ease;
}

.post-detail-view__pagination-button:hover:not(:disabled),
.post-detail-view__pagination-button:focus-visible,
.post-detail-view__action:hover,
.post-detail-view__action:focus-visible {
  outline: none;
  background: rgba(47, 108, 99, 0.14);
  border-color: rgba(47, 108, 99, 0.36);
  transform: translateY(-1px);
}

.post-detail-view__pagination-button:disabled {
  cursor: not-allowed;
  opacity: 0.48;
  transform: none;
}

@media (max-width: 520px) {
  .post-detail-view__comments-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .post-detail-view__pagination {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .post-detail-view__pagination p {
    grid-column: 1 / -1;
    grid-row: 1;
    text-align: center;
  }

  .comment-form__submit {
    width: 100%;
  }

}
</style>
