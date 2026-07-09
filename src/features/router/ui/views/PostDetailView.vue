<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()

const postId = computed(() => String(route.params.postId ?? ''))
</script>

<template>
  <main class="post-detail-view">
    <section class="post-detail-view__panel">
      <p class="post-detail-view__eyebrow">Task 4</p>
      <h1 class="post-detail-view__title">Protected post detail route scaffold</h1>
      <p class="post-detail-view__lead">
        The route is already registered and guarded. Task 11 will replace this placeholder with the
        full post detail flow and comments section.
      </p>

      <div class="post-detail-view__summary" aria-label="Current route parameters">
        <p>Requested post id</p>
        <strong>{{ postId }}</strong>
      </div>

      <RouterLink class="post-detail-view__link" to="/">
        Back to protected home
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.post-detail-view {
  width: min(960px, calc(100% - 2rem));
  margin: 0 auto;
  padding: var(--space-7) 0;
}

.post-detail-view__panel {
  display: grid;
  gap: var(--space-5);
  padding: clamp(1.5rem, 3vw, 2.5rem);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: 0 28px 60px var(--color-shadow);
  backdrop-filter: blur(12px);
}

.post-detail-view__eyebrow {
  color: var(--color-primary);
  font-size: 0.84rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.post-detail-view__title {
  max-width: 12ch;
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(2.6rem, 7vw, 4.7rem);
  line-height: 0.95;
}

.post-detail-view__lead,
.post-detail-view__summary p {
  color: var(--color-text-muted);
}

.post-detail-view__summary {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-5);
  background: var(--color-surface-strong);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
}

.post-detail-view__summary strong {
  color: var(--color-heading);
  font-size: clamp(1.5rem, 5vw, 2.4rem);
}

.post-detail-view__link {
  width: fit-content;
  padding: 0.85rem 1.1rem;
  color: var(--color-heading);
  background: rgba(47, 108, 99, 0.14);
  border: 1px solid rgba(47, 108, 99, 0.2);
  border-radius: 999px;
  text-decoration: none;
}

.post-detail-view__link:hover,
.post-detail-view__link:focus-visible {
  background: rgba(47, 108, 99, 0.2);
  outline: none;
}
</style>
