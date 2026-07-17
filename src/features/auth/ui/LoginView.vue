<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  InvalidCredentialsError,
  loginWithCredentials,
} from '../application/manageAuthSession'
import { getErrorMessage } from '../../../shared/lib/http'
import { routeNames } from '../../router/domain/routeNames'

const router = useRouter()

const username = ref('')
const password = ref('')
const isSubmitting = ref(false)
const errorMessage = ref('')

async function handleSubmit() {
  if (isSubmitting.value) {
    return
  }

  errorMessage.value = ''
  isSubmitting.value = true

  try {
    await loginWithCredentials({
      username: username.value,
      password: password.value,
    })

    await router.push({ name: routeNames.home })
  } catch (error: unknown) {
    if (error instanceof InvalidCredentialsError) {
      errorMessage.value = error.message
    } else {
      errorMessage.value = getErrorMessage(error)
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <main class="login-view">
    <section class="login-view__panel login-view__panel--form">
      <form class="login-view__form" @submit.prevent="handleSubmit">
        <label class="login-view__field">
          <span>Username</span>
          <input
            v-model.trim="username"
            class="login-view__input"
            type="text"
            name="username"
            autocomplete="username"
            placeholder="alice"
            required
            :disabled="isSubmitting"
          />
        </label>

        <label class="login-view__field">
          <span>Password</span>
          <input
            v-model="password"
            class="login-view__input"
            type="password"
            name="password"
            autocomplete="current-password"
            placeholder="alice123"
            required
            :disabled="isSubmitting"
          />
        </label>

        <p
          v-if="errorMessage"
          class="login-view__feedback login-view__feedback--error"
          role="alert"
        >
          {{ errorMessage }}
        </p>

        <button
          class="login-view__submit"
          type="submit"
          :disabled="isSubmitting"
        >
          {{ isSubmitting ? 'Signing in...' : 'Sign in' }}
        </button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.login-view {
  width: min(100%, 34rem);
  margin: 0 auto;
  padding: clamp(2.5rem, 8vw, 6rem) 1rem;
  min-height: 100vh;
  display: grid;
  align-items: center;
}

.login-view__panel {
  display: grid;
  gap: var(--space-5);
  padding: clamp(1.75rem, 4vw, 3rem);
  background:
    linear-gradient(
      180deg,
      rgba(255, 248, 238, 0.96),
      rgba(250, 242, 231, 0.9)
    ),
    var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: clamp(1.5rem, 3vw, 2rem);
  box-shadow:
    0 32px 70px rgba(36, 28, 21, 0.12),
    0 10px 24px rgba(36, 28, 21, 0.08);
}

.login-view__panel--form {
  background:
    radial-gradient(
      circle at top right,
      rgba(47, 108, 99, 0.18),
      transparent 32%
    ),
    radial-gradient(
      circle at bottom left,
      rgba(177, 77, 47, 0.08),
      transparent 28%
    ),
    linear-gradient(
      180deg,
      rgba(255, 248, 238, 0.96),
      rgba(250, 242, 231, 0.9)
    ),
    var(--color-surface);
}

.login-view__form,
.login-view__field {
  display: grid;
  gap: var(--space-4);
}

.login-view__field span {
  color: var(--color-heading);
  font-size: 0.92rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.login-view__input {
  width: 100%;
  padding: 1rem 1.1rem;
  color: var(--color-heading);
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(36, 28, 21, 0.14);
  border-radius: 1rem;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.75);
  transition:
    border-color 120ms ease,
    box-shadow 120ms ease,
    transform 120ms ease;
}

.login-view__input::placeholder {
  color: rgba(82, 67, 57, 0.72);
}

.login-view__input:focus-visible {
  outline: none;
  border-color: rgba(47, 108, 99, 0.45);
  box-shadow:
    0 0 0 4px rgba(47, 108, 99, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
  transform: translateY(-1px);
}

.login-view__feedback {
  padding: var(--space-4);
  color: var(--color-text-muted);
  background: var(--color-surface-strong);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
  text-align: center;
}

.login-view__feedback--error {
  color: var(--color-primary);
  border-color: rgba(177, 77, 47, 0.32);
}

.login-view__submit {
  width: 100%;
  padding: 1rem 1.2rem;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  background: linear-gradient(135deg, #203a34, #2f6c63);
  color: #fff8ee;
  font-weight: 700;
  letter-spacing: 0.02em;
  box-shadow: 0 18px 30px rgba(32, 58, 52, 0.18);
  transition:
    transform 140ms ease,
    box-shadow 140ms ease,
    filter 140ms ease;
}

.login-view__submit:disabled {
  cursor: wait;
  opacity: 0.7;
  box-shadow: none;
}

.login-view__submit:hover:not(:disabled),
.login-view__submit:focus-visible {
  outline: none;
  transform: translateY(-1px);
  filter: brightness(1.03);
  box-shadow: 0 22px 34px rgba(32, 58, 52, 0.22);
}
</style>
