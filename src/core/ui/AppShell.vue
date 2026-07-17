<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import type { AuthSession } from '../../features/auth/domain/authSession'
import {
  logout,
  recoverAuthSession,
} from '../../features/auth/application/manageAuthSession'
import { routeNames } from '../../features/router/domain/routeNames'
import AuthenticatedHeader from './AuthenticatedHeader.vue'

const route = useRoute()
const router = useRouter()
const session = ref<AuthSession | null>(null)
let sessionExpirationTimeout: ReturnType<typeof setTimeout> | undefined
let synchronizationPromise: Promise<void> | undefined
let synchronizationRequested = false

const showAuthenticatedHeader = computed(() => {
  return Boolean(route.meta.requiresAuth && session.value)
})

function clearSessionExpirationTimeout() {
  if (sessionExpirationTimeout === undefined) {
    return
  }

  clearTimeout(sessionExpirationTimeout)
  sessionExpirationTimeout = undefined
}

function scheduleSessionExpiration(recoveredSession: AuthSession) {
  clearSessionExpirationTimeout()

  const delay = Math.max(0, Date.parse(recoveredSession.expiresAt) - Date.now())
  sessionExpirationTimeout = setTimeout(() => {
    sessionExpirationTimeout = undefined
    void synchronizeSession()
  }, delay)
}

async function performSessionSynchronization() {
  clearSessionExpirationTimeout()

  const recoveredSession = recoverAuthSession()
  session.value = recoveredSession

  if (recoveredSession) {
    scheduleSessionExpiration(recoveredSession)

    if (route.meta.publicOnly) {
      await router.replace({ name: routeNames.home })
    }

    return
  }

  if (route.meta.requiresAuth && route.name !== routeNames.login) {
    await router.replace({ name: routeNames.login })
  }
}

function synchronizeSession(): Promise<void> {
  synchronizationRequested = true

  if (!synchronizationPromise) {
    synchronizationPromise = (async () => {
      while (synchronizationRequested) {
        synchronizationRequested = false
        await performSessionSynchronization()
      }
    })().finally(() => {
      synchronizationPromise = undefined
    })
  }

  return synchronizationPromise
}

async function handleLogout() {
  clearSessionExpirationTimeout()
  logout()
  session.value = null
  await router.replace({ name: routeNames.login })
}

function handleStorageChange() {
  void synchronizeSession()
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible') {
    void synchronizeSession()
  }
}

watch(
  () => route.fullPath,
  () => {
    void synchronizeSession()
  },
  { immediate: true },
)

onMounted(() => {
  window.addEventListener('storage', handleStorageChange)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  clearSessionExpirationTimeout()
  window.removeEventListener('storage', handleStorageChange)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<template>
  <AuthenticatedHeader
    v-if="showAuthenticatedHeader && session"
    :user="session.user"
    @logout="handleLogout"
  />
  <RouterView />
</template>
