<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { AuthUser } from '../../features/auth/domain/authSession'
import { routeNames } from '../../features/router/domain/routeNames'

defineProps<{
  user: AuthUser
}>()

defineEmits<{
  logout: []
}>()
</script>

<template>
  <header class="app-header">
    <div class="app-header__inner">
      <RouterLink class="app-header__brand" :to="{ name: routeNames.home }">
        Modern Showcase
      </RouterLink>

      <div class="app-header__session">
        <div class="app-header__user">
          <img
            class="app-header__avatar"
            :src="user.avatar"
            :alt="`${user.username}'s avatar`"
            width="40"
            height="40"
          />
          <span>
            <span class="app-header__user-label">Signed in as</span>
            <strong>{{ user.username }}</strong>
          </span>
        </div>

        <button
          class="app-header__logout"
          type="button"
          @click="$emit('logout')"
        >
          Log out
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: relative;
  z-index: 10;
  background: rgba(255, 248, 238, 0.88);
  border-bottom: 1px solid var(--color-border);
  box-shadow: 0 10px 28px rgba(36, 28, 21, 0.06);
  backdrop-filter: blur(14px);
}

.app-header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-5);
  width: min(100%, 72rem);
  min-height: 5rem;
  margin: 0 auto;
  padding: var(--space-3) 1rem;
}

.app-header__brand {
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(1.25rem, 3vw, 1.65rem);
  font-weight: 700;
  line-height: 1;
  text-decoration: none;
}

.app-header__brand:hover,
.app-header__brand:focus-visible {
  outline: none;
  color: var(--color-secondary);
  text-decoration: underline;
  text-underline-offset: 0.3rem;
}

.app-header__session,
.app-header__user {
  display: flex;
  align-items: center;
}

.app-header__session {
  gap: var(--space-4);
}

.app-header__user {
  gap: var(--space-3);
}

.app-header__avatar {
  width: 2.5rem;
  height: 2.5rem;
  object-fit: cover;
  background: rgba(47, 108, 99, 0.1);
  border: 1px solid rgba(47, 108, 99, 0.2);
  border-radius: 50%;
}

.app-header__user > span {
  display: grid;
  color: var(--color-heading);
  line-height: 1.2;
}

.app-header__user-label {
  color: var(--color-text-muted);
  font-size: 0.75rem;
}

.app-header__logout {
  padding: 0.65rem 0.95rem;
  color: var(--color-primary);
  background: rgba(177, 77, 47, 0.07);
  border: 1px solid rgba(177, 77, 47, 0.24);
  border-radius: 999px;
  cursor: pointer;
  font-weight: 700;
  transition:
    background 140ms ease,
    border-color 140ms ease,
    transform 140ms ease;
}

.app-header__logout:hover,
.app-header__logout:focus-visible {
  outline: none;
  background: rgba(177, 77, 47, 0.12);
  border-color: rgba(177, 77, 47, 0.38);
  transform: translateY(-1px);
}

@media (max-width: 620px) {
  .app-header__inner {
    align-items: stretch;
    flex-direction: column;
  }

  .app-header__session {
    justify-content: space-between;
  }
}

@media (max-width: 390px) {
  .app-header__user-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
