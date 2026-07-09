<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { recoverAuthSession } from '../../../auth/application/manageAuthSession'

const route = useRoute()

const redirectTarget = computed(() => {
  const redirect = route.query.redirect
  return typeof redirect === 'string' && redirect.length > 0 ? redirect : '/'
})

const hasRecoveredSession = computed(() => Boolean(recoverAuthSession()))
</script>

<template>
  <main class="login-view">
    <section class="login-view__panel">
      <p class="login-view__eyebrow">Task 4</p>
      <h1 class="login-view__title">Public login route is ready for the upcoming auth UI</h1>
      <p class="login-view__lead">
        Route protection is now active. The real login form will be implemented in the next task on
        top of the simulated token flow already available in the auth module.
      </p>

      <dl class="login-view__meta" aria-label="Session route status">
        <div class="login-view__meta-item">
          <dt>Recovered session</dt>
          <dd>{{ hasRecoveredSession ? 'Available' : 'Missing or expired' }}</dd>
        </div>
        <div class="login-view__meta-item">
          <dt>Protected redirect target</dt>
          <dd>{{ redirectTarget }}</dd>
        </div>
      </dl>
    </section>

    <section class="login-view__panel">
      <div class="login-view__section-header">
        <h2>Demo credentials in mock API</h2>
        <p>
          The mock backend already exposes users that can be validated against `json-server` once
          the interactive form is implemented.
        </p>
      </div>

      <ul class="login-view__credentials" aria-label="Demo credentials">
        <li><strong>alice</strong> / <span>alice123</span></li>
        <li><strong>bruno</strong> / <span>bruno123</span></li>
        <li><strong>carla</strong> / <span>carla123</span></li>
        <li><strong>diego</strong> / <span>diego123</span></li>
      </ul>

      <p class="login-view__hint">
        Trying to visit a protected route without a valid session will always land here first.
      </p>

      <RouterLink class="login-view__link" to="/">
        Check protected home redirect
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.login-view {
  width: min(960px, calc(100% - 2rem));
  margin: 0 auto;
  padding: var(--space-7) 0;
  display: grid;
  gap: var(--space-6);
}

.login-view__panel {
  display: grid;
  gap: var(--space-5);
  padding: clamp(1.5rem, 3vw, 2.5rem);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: 0 28px 60px var(--color-shadow);
  backdrop-filter: blur(12px);
}

.login-view__eyebrow {
  color: var(--color-primary);
  font-size: 0.84rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.login-view__title,
.login-view__section-header h2 {
  color: var(--color-heading);
  font-family: var(--font-family-display);
}

.login-view__title {
  max-width: 12ch;
  font-size: clamp(2.8rem, 7vw, 5rem);
  line-height: 0.95;
}

.login-view__lead,
.login-view__section-header p,
.login-view__hint {
  color: var(--color-text-muted);
}

.login-view__meta,
.login-view__credentials {
  display: grid;
  gap: var(--space-4);
}

.login-view__meta-item,
.login-view__credentials li {
  padding: var(--space-4);
  background: var(--color-surface-strong);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
}

.login-view__meta-item dt {
  color: var(--color-text-muted);
  font-size: 0.92rem;
}

.login-view__meta-item dd,
.login-view__credentials strong,
.login-view__credentials span {
  color: var(--color-heading);
}

.login-view__credentials {
  list-style: none;
}

.login-view__link {
  width: fit-content;
  padding: 0.85rem 1.1rem;
  color: var(--color-heading);
  background: rgba(47, 108, 99, 0.14);
  border: 1px solid rgba(47, 108, 99, 0.2);
  border-radius: 999px;
  text-decoration: none;
}

.login-view__link:hover,
.login-view__link:focus-visible {
  background: rgba(47, 108, 99, 0.2);
  outline: none;
}

@media (min-width: 768px) {
  .login-view__meta,
  .login-view__credentials {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
