<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import CommentCard from '../../comments/ui/CommentCard.vue'
import CommentComposer from '../../comments/ui/CommentComposer.vue'
import { useCommentComposer } from '../../comments/ui/composables/useCommentComposer'
import { useCommentManagement } from '../../comments/ui/composables/useCommentManagement'
import { useInfiniteComments } from '../../comments/ui/composables/useInfiniteComments'
import { useInfiniteScrollTrigger } from '../../comments/ui/composables/useInfiniteScrollTrigger'
import { routeNames } from '../../router/domain/routeNames'
import PostArticle from './PostArticle.vue'
import { usePostDetail } from './composables/usePostDetail'

const route = useRoute()
const postId = computed(() => String(route.params.postId ?? ''))
const activeUserId = ref('')
const postDetail = usePostDetail()
let isMutationBlocked = () => false

const infiniteComments = useInfiniteComments({
  onActiveUserChange: (userId) => {
    activeUserId.value = userId
  },
  isMutationBlocked: () => isMutationBlocked(),
})

let isManagementBusy = () => false
const commentComposer = useCommentComposer({
  postId,
  activeUserId,
  isManagementBusy: () => isManagementBusy(),
  onCreated: infiniteComments.addCreatedComment,
})

const commentManagement = useCommentManagement({
  postId,
  activeUserId,
  isComposerSubmitting: () =>
    commentComposer.isSubmitting.value ||
    infiniteComments.isInitialLoading.value ||
    infiniteComments.isLoadingMore.value,
  commentsRequestId: infiniteComments.currentRequestId,
  onUpdated: infiniteComments.replaceComment,
  onDeleted: infiniteComments.removeAndResync,
})

isMutationBlocked = () =>
  commentComposer.isSubmitting.value ||
  Boolean(commentManagement.activeMutation.value)
isManagementBusy = () =>
  Boolean(commentManagement.activeMutation.value) ||
  infiniteComments.isInitialLoading.value ||
  infiniteComments.isLoadingMore.value

const commentsSentinel = ref<Element | null>(null)
const canTriggerInfiniteLoad = computed(
  () =>
    infiniteComments.hasMore.value &&
    !infiniteComments.isInitialLoading.value &&
    !infiniteComments.isLoadingMore.value &&
    !infiniteComments.loadMoreError.value &&
    !isMutationBlocked(),
)

useInfiniteScrollTrigger({
  target: commentsSentinel,
  enabled: canTriggerInfiniteLoad,
  onIntersect: () => {
    void infiniteComments.loadMore(postId.value)
  },
})

function formatPublishedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

async function loadPostView(requestedPostId: string) {
  infiniteComments.reset()
  const loaded = await postDetail.load(requestedPostId)
  if (loaded && postDetail.post.value) {
    await infiniteComments.loadInitial(requestedPostId)
  }
}

function retryPost() {
  void loadPostView(postId.value)
}

watch(
  postId,
  (requestedPostId) => {
    commentManagement.reset()
    commentComposer.reset()
    void loadPostView(requestedPostId)
  },
  { immediate: true },
)
</script>

<template>
  <main class="post-detail-view">
    <RouterLink
      class="post-detail-view__back-link"
      :to="{ name: routeNames.home }"
    >
      <span aria-hidden="true">←</span>
      Back to posts
    </RouterLink>

    <section
      v-if="postDetail.isLoading.value"
      class="post-detail-view__state"
      aria-live="polite"
    >
      <p>Loading post...</p>
    </section>

    <section
      v-else-if="postDetail.errorMessage.value"
      class="post-detail-view__state post-detail-view__state--error"
      role="alert"
    >
      <p>{{ postDetail.errorMessage.value }}</p>
      <button class="post-detail-view__action" type="button" @click="retryPost">
        Try again
      </button>
    </section>

    <section v-else-if="!postDetail.post.value" class="post-detail-view__state">
      <h1>Post not found</h1>
      <p>The requested post does not exist or is no longer available.</p>
    </section>

    <template v-else>
      <PostArticle
        :post="postDetail.post.value"
        :formatted-date="formatPublishedAt(postDetail.post.value.createdAt)"
      />

      <section
        class="post-detail-view__comments"
        aria-labelledby="comments-title"
      >
        <header class="post-detail-view__comments-header">
          <div>
            <p class="post-detail-view__eyebrow">Discussion</p>
            <h2 id="comments-title" tabindex="-1">Comments</h2>
          </div>
          <p>{{ infiniteComments.totalItems.value }} total</p>
        </header>

        <div
          v-if="infiniteComments.isInitialLoading.value"
          class="post-detail-view__comments-state"
          role="status"
        >
          Loading comments...
        </div>

        <div
          v-else-if="infiniteComments.initialError.value"
          class="post-detail-view__comments-state post-detail-view__comments-state--error"
          role="alert"
        >
          <p>{{ infiniteComments.initialError.value }}</p>
          <button
            class="post-detail-view__action"
            type="button"
            @click="infiniteComments.retry(postId)"
          >
            Try again
          </button>
        </div>

        <p
          v-else-if="infiniteComments.totalItems.value === 0"
          class="post-detail-view__comments-state"
        >
          No comments yet.
        </p>

        <ol v-else class="post-detail-view__comments-list">
          <li
            v-for="comment in infiniteComments.comments.value"
            :key="comment.id"
          >
            <CommentCard
              :comment="comment"
              :can-manage="commentManagement.isOwnComment(comment)"
              :is-editing="
                commentManagement.editingCommentId.value === comment.id
              "
              :is-delete-pending="
                commentManagement.pendingDeleteCommentId.value === comment.id
              "
              :is-busy="
                commentComposer.isSubmitting.value ||
                Boolean(commentManagement.activeMutation.value) ||
                infiniteComments.isInitialLoading.value ||
                infiniteComments.isLoadingMore.value
              "
              :is-updating="
                commentManagement.activeMutation.value?.commentId ===
                  comment.id &&
                commentManagement.activeMutation.value.type === 'update'
              "
              :is-deleting="
                commentManagement.activeMutation.value?.commentId ===
                  comment.id &&
                commentManagement.activeMutation.value.type === 'delete'
              "
              :edit-body="
                commentManagement.editingCommentId.value === comment.id
                  ? commentManagement.editBody.value
                  : ''
              "
              :edit-validation-message="
                commentManagement.editingCommentId.value === comment.id
                  ? commentManagement.editValidationMessage.value
                  : ''
              "
              :action-error="
                commentManagement.actionErrors.value[comment.id] ?? ''
              "
              :session-expired="
                commentManagement.actionSessionExpired.value[comment.id] ??
                false
              "
              :formatted-date="formatPublishedAt(comment.createdAt)"
              @start-edit="commentManagement.startEditing(comment)"
              @cancel-edit="commentManagement.cancelEditing"
              @save-edit="commentManagement.saveEdit(comment)"
              @request-delete="commentManagement.requestDeletion(comment)"
              @cancel-delete="commentManagement.cancelDeletion"
              @confirm-delete="commentManagement.confirmDeletion(comment)"
              @clear-edit-validation="
                commentManagement.editValidationMessage.value = ''
              "
              @update:edit-body="commentManagement.editBody.value = $event"
            />
          </li>
        </ol>

        <div
          v-if="
            infiniteComments.comments.value.length &&
            !infiniteComments.initialError.value
          "
          class="post-detail-view__load-more"
        >
          <p
            v-if="infiniteComments.isLoadingMore.value"
            role="status"
            aria-live="polite"
          >
            Loading more comments...
          </p>

          <div
            v-else-if="infiniteComments.loadMoreError.value"
            class="post-detail-view__incremental-error"
            role="alert"
          >
            <p>{{ infiniteComments.loadMoreError.value }}</p>
            <button
              class="post-detail-view__action"
              type="button"
              :disabled="
                commentComposer.isSubmitting.value ||
                Boolean(commentManagement.activeMutation.value)
              "
              @click="infiniteComments.retry(postId)"
            >
              Try again
            </button>
          </div>

          <button
            v-else-if="infiniteComments.hasMore.value"
            class="post-detail-view__load-more-button"
            type="button"
            :disabled="
              commentComposer.isSubmitting.value ||
              Boolean(commentManagement.activeMutation.value)
            "
            @click="infiniteComments.loadMore(postId)"
          >
            Load more comments
          </button>

          <p v-else aria-live="polite">All comments loaded.</p>

          <div
            ref="commentsSentinel"
            class="post-detail-view__sentinel"
            aria-hidden="true"
          />
        </div>

        <CommentComposer
          v-model:body="commentComposer.body.value"
          :validation-message="commentComposer.validationMessage.value"
          :submission-error="commentComposer.submissionError.value"
          :success-message="commentComposer.successMessage.value"
          :is-submitting="commentComposer.isSubmitting.value"
          :is-session-expired="commentComposer.isSessionExpired.value"
          :is-disabled="
            commentComposer.isSubmitting.value ||
            Boolean(commentManagement.activeMutation.value) ||
            Boolean(commentManagement.editingCommentId.value) ||
            Boolean(commentManagement.pendingDeleteCommentId.value) ||
            infiniteComments.isInitialLoading.value ||
            infiniteComments.isLoadingMore.value ||
            Boolean(infiniteComments.initialError.value)
          "
          @input="commentComposer.handleInput"
          @submit="commentComposer.submit"
        />
      </section>
    </template>
  </main>
</template>

<style scoped src="./PostDetailView.css"></style>
