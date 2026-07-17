<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { routeNames } from '../../router/domain/routeNames'

interface Props {
  body: string
  validationMessage: string
  submissionError: string
  successMessage: string
  isSubmitting: boolean
  isSessionExpired: boolean
  isDisabled: boolean
}

defineProps<Props>()

const emit = defineEmits<{
  submit: []
  input: []
  'update:body': [value: string]
}>()

function handleInput(event: Event) {
  emit('update:body', (event.target as HTMLTextAreaElement).value)
  emit('input')
}
</script>

<template>
  <form class="comment-form" @submit.prevent="emit('submit')">
    <label class="comment-form__field">
      <span>Add a comment</span>
      <textarea
        :value="body"
        name="comment-body"
        rows="4"
        placeholder="Share your thoughts"
        required
        :disabled="isSubmitting"
        :aria-describedby="
          validationMessage ? 'comment-validation-message' : undefined
        "
        @input="handleInput"
      />
    </label>

    <p
      v-if="validationMessage"
      id="comment-validation-message"
      class="comment-form__feedback comment-form__feedback--error"
      role="alert"
    >
      {{ validationMessage }}
    </p>

    <div
      v-if="submissionError"
      class="comment-form__feedback comment-form__feedback--error"
      role="alert"
    >
      <p>{{ submissionError }}</p>
      <RouterLink
        v-if="isSessionExpired"
        class="comment-form__sign-in"
        :to="{ name: routeNames.login }"
      >
        Sign in
      </RouterLink>
    </div>

    <p
      v-if="successMessage"
      class="comment-form__feedback comment-form__feedback--success"
      role="status"
    >
      {{ successMessage }}
    </p>

    <button class="comment-form__submit" type="submit" :disabled="isDisabled">
      {{ isSubmitting ? 'Publishing...' : 'Publish comment' }}
    </button>
  </form>
</template>

<style scoped>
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

@media (max-width: 520px) {
  .comment-form__submit {
    width: 100%;
  }
}
</style>
