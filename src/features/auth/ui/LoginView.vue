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

<style scoped src="./LoginView.css"></style>
