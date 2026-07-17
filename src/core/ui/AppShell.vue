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

const showAuthenticatedHeader = computed(() => {
  return Boolean(route.meta.requiresAuth && session.value)
})

async function synchronizeSession() {
  const recoveredSession = recoverAuthSession()
  session.value = recoveredSession

  if (recoveredSession) {
    if (route.meta.publicOnly) {
      await router.replace({ name: routeNames.home })
    }

    return
  }

  if (route.meta.requiresAuth && route.name !== routeNames.login) {
    await router.replace({ name: routeNames.login })
  }
}

async function handleLogout() {
  logout()
  session.value = null
  await router.replace({ name: routeNames.login })
}

function handleStorageChange() {
  void synchronizeSession()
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
})

onBeforeUnmount(() => {
  window.removeEventListener('storage', handleStorageChange)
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
