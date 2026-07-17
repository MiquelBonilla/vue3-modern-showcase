<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { CommentRecord } from '../domain/comment'
import { routeNames } from '../../router/domain/routeNames'

interface Props {
  comment: CommentRecord
  canManage: boolean
  isEditing: boolean
  isDeletePending: boolean
  isBusy: boolean
  isUpdating: boolean
  isDeleting: boolean
  editBody: string
  editValidationMessage: string
  actionError: string
  sessionExpired: boolean
  formattedDate: string
}

defineProps<Props>()

const emit = defineEmits<{
  startEdit: []
  cancelEdit: []
  saveEdit: []
  requestDelete: []
  cancelDelete: []
  confirmDelete: []
  clearEditValidation: []
  'update:editBody': [value: string]
}>()

function handleEditInput(event: Event) {
  emit('update:editBody', (event.target as HTMLTextAreaElement).value)
  emit('clearEditValidation')
}
</script>

<template>
  <article class="comment-card">
    <header class="comment-card__meta">
      <strong>{{ comment.author?.username ?? 'Unknown author' }}</strong>
      <time :datetime="comment.createdAt">{{ formattedDate }}</time>
    </header>

    <form
      v-if="isEditing"
      class="comment-card__edit-form"
      @submit.prevent="emit('saveEdit')"
    >
      <label class="comment-card__edit-field">
        <span>Edit comment</span>
        <textarea
          :id="`edit-comment-${comment.id}`"
          :name="`edit-comment-${comment.id}`"
          :value="editBody"
          rows="4"
          required
          :disabled="isBusy"
          @input="handleEditInput"
        />
      </label>

      <p
        v-if="editValidationMessage"
        class="comment-card__feedback comment-card__feedback--error"
        role="alert"
      >
        {{ editValidationMessage }}
      </p>

      <div class="comment-card__actions">
        <button
          class="comment-card__button comment-card__button--primary"
          type="submit"
          :disabled="isBusy"
        >
          {{ isUpdating ? 'Saving...' : 'Save' }}
        </button>
        <button
          class="comment-card__button"
          type="button"
          :disabled="isBusy"
          @click="emit('cancelEdit')"
        >
          Cancel
        </button>
      </div>
    </form>

    <p v-else>{{ comment.body }}</p>

    <div v-if="(canManage || isDeletePending) && !isEditing">
      <div
        v-if="isDeletePending"
        class="comment-card__confirmation"
        role="group"
        :aria-label="`Confirm deletion of comment by ${comment.author?.username ?? 'you'}`"
      >
        <p>Delete this comment? This action cannot be undone.</p>
        <div class="comment-card__actions">
          <button
            :id="`confirm-delete-comment-${comment.id}`"
            class="comment-card__button comment-card__button--danger"
            type="button"
            :disabled="isBusy"
            @click="emit('confirmDelete')"
          >
            {{ isDeleting ? 'Deleting...' : 'Delete' }}
          </button>
          <button
            class="comment-card__button"
            type="button"
            :disabled="isBusy"
            @click="emit('cancelDelete')"
          >
            Cancel
          </button>
        </div>
      </div>

      <div v-else class="comment-card__actions">
        <button
          :id="`edit-comment-action-${comment.id}`"
          class="comment-card__button"
          type="button"
          :disabled="isBusy"
          :aria-label="`Edit comment by ${comment.author?.username ?? 'you'}`"
          @click="emit('startEdit')"
        >
          Edit
        </button>
        <button
          :id="`delete-comment-action-${comment.id}`"
          class="comment-card__button comment-card__button--danger"
          type="button"
          :disabled="isBusy"
          :aria-label="`Delete comment by ${comment.author?.username ?? 'you'}`"
          @click="emit('requestDelete')"
        >
          Delete
        </button>
      </div>
    </div>

    <div
      v-if="actionError"
      class="comment-card__feedback comment-card__feedback--error"
      role="alert"
    >
      <p>{{ actionError }}</p>
      <RouterLink
        v-if="sessionExpired"
        class="comment-card__sign-in"
        :to="{ name: routeNames.login }"
      >
        Sign in
      </RouterLink>
    </div>
  </article>
</template>

<style scoped>
.comment-card {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-5);
  background: rgba(255, 255, 255, 0.58);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
}

.comment-card__meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-3);
  color: var(--color-text-muted);
  font-size: 0.92rem;
}

.comment-card__meta strong {
  color: var(--color-heading);
}

.comment-card > p {
  color: var(--color-text);
  white-space: pre-wrap;
}

.comment-card__edit-form,
.comment-card__edit-field,
.comment-card__confirmation {
  display: grid;
  gap: var(--space-3);
}

.comment-card__edit-field span {
  color: var(--color-heading);
  font-size: 0.88rem;
  font-weight: 700;
}

.comment-card__edit-field textarea {
  width: 100%;
  min-height: 6rem;
  padding: var(--space-4);
  resize: vertical;
  color: var(--color-heading);
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(36, 28, 21, 0.14);
  border-radius: 1rem;
}

.comment-card__edit-field textarea:focus-visible {
  outline: none;
  border-color: rgba(47, 108, 99, 0.45);
  box-shadow: 0 0 0 4px rgba(47, 108, 99, 0.14);
}

.comment-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.comment-card__button {
  padding: 0.55rem 0.85rem;
  color: var(--color-secondary);
  background: rgba(47, 108, 99, 0.07);
  border: 1px solid rgba(47, 108, 99, 0.2);
  border-radius: 999px;
  cursor: pointer;
  font-weight: 700;
  transition:
    border-color 140ms ease,
    transform 140ms ease;
}

.comment-card__button--primary {
  color: #fff8ee;
  background: var(--color-secondary);
}

.comment-card__button--danger {
  color: var(--color-primary);
  background: rgba(177, 77, 47, 0.07);
  border-color: rgba(177, 77, 47, 0.24);
}

.comment-card__button:hover:not(:disabled),
.comment-card__button:focus-visible {
  outline: none;
  border-color: currentColor;
  transform: translateY(-1px);
}

.comment-card__button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
  transform: none;
}

.comment-card__confirmation {
  padding: var(--space-4);
  color: var(--color-text);
  background: rgba(177, 77, 47, 0.06);
  border: 1px solid rgba(177, 77, 47, 0.2);
  border-radius: var(--radius-sm);
}

.comment-card__feedback {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
}

.comment-card__feedback--error {
  color: var(--color-primary);
  background: rgba(177, 77, 47, 0.06);
  border: 1px solid rgba(177, 77, 47, 0.24);
}

.comment-card__sign-in {
  display: inline-block;
  margin-top: var(--space-2);
  color: var(--color-heading);
  font-weight: 700;
  text-underline-offset: 0.2rem;
}

@media (max-width: 520px) {
  .comment-card__actions,
  .comment-card__button {
    width: 100%;
  }
}
</style>
