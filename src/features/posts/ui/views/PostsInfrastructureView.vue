<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { PostPreview } from '../../application/loadPostsPreview'
import { API_BASE_URL } from '../../../../core/config/env'
import { getErrorMessage } from '../../../../shared/lib/http'
import { loadPostsPreview } from '../../application/loadPostsPreview'

const posts = ref<PostPreview[]>([])
const isLoading = ref(true)
const errorMessage = ref('')

const postCountLabel = computed(() => {
  if (isLoading.value) {
    return 'Loading preview posts from the mock API.'
  }

  if (errorMessage.value) {
    return 'The app could not read the posts resource.'
  }

  return `Connected to ${posts.value.length} post entries from the mock API.`
})

async function fetchPosts() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    posts.value = await loadPostsPreview()
  }
  catch (error) {
    posts.value = []
    errorMessage.value = getErrorMessage(error)
  }
  finally {
    isLoading.value = false
  }
}

onMounted(() => {
  fetchPosts()
})
</script>

<template>
  <main class="posts-infrastructure">
    <section class="posts-infrastructure__hero">
      <p class="posts-infrastructure__eyebrow">Task 2</p>
      <h1 class="posts-infrastructure__title">Frontend and mock API infrastructure are wired together</h1>
      <p class="posts-infrastructure__lead">
        The application now reads its base API URL from environment configuration and uses a
        shared HTTP utility to consume `json-server`.
      </p>

      <dl class="posts-infrastructure__meta" aria-label="API configuration">
        <div class="posts-infrastructure__meta-item">
          <dt>API base URL</dt>
          <dd>{{ API_BASE_URL }}</dd>
        </div>
        <div class="posts-infrastructure__meta-item">
          <dt>Frontend status</dt>
          <dd>{{ postCountLabel }}</dd>
        </div>
      </dl>
    </section>

    <section class="posts-infrastructure__panel">
      <div class="posts-infrastructure__section-header">
        <h2>HTTP conventions</h2>
        <p>
          Shared requests use a single client that centralizes the base URL, default JSON headers
          and normalized error messages for unreachable or failing responses.
        </p>
      </div>

      <ul class="posts-infrastructure__conventions" aria-label="HTTP conventions">
        <li>Environment configuration is exposed through the shared `API_BASE_URL` constant.</li>
        <li>Feature infrastructure only consumes API helpers instead of hardcoding full URLs.</li>
        <li>Request failures surface a readable message to the UI without leaking raw fetch errors.</li>
      </ul>
    </section>

    <section class="posts-infrastructure__panel">
      <div class="posts-infrastructure__section-header">
        <h2>Mock posts preview</h2>
        <p>
          This first integration fetches recent posts from `json-server` and keeps loading, empty
          and error states explicit in the UI layer.
        </p>
      </div>

      <p v-if="isLoading" class="posts-infrastructure__feedback">Loading posts from the mock API...</p>

      <p v-else-if="errorMessage" class="posts-infrastructure__feedback posts-infrastructure__feedback--error">
        {{ errorMessage }}
      </p>

      <p v-else-if="posts.length === 0" class="posts-infrastructure__feedback">
        The posts resource is available, but it returned no items.
      </p>

      <ul v-else class="posts-infrastructure__post-list" aria-label="Mock API posts">
        <li v-for="post in posts" :key="post.id" class="posts-infrastructure__post-item">
          <p class="posts-infrastructure__post-meta">
            Author {{ post.authorId }} - {{ post.createdAt }}
          </p>
          <h3>{{ post.title }}</h3>
          <p>{{ post.excerpt }}</p>
          <ul class="posts-infrastructure__tag-list" aria-label="Post tags">
            <li v-for="tag in post.tags" :key="tag">{{ tag }}</li>
          </ul>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.posts-infrastructure {
  width: min(1180px, calc(100% - 2rem));
  margin: 0 auto;
  padding: var(--space-7) 0;
  display: grid;
  gap: var(--space-6);
}

.posts-infrastructure__hero,
.posts-infrastructure__panel {
  display: grid;
  gap: var(--space-5);
  padding: clamp(1.5rem, 3vw, 2.5rem);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: 0 28px 60px var(--color-shadow);
  backdrop-filter: blur(12px);
}

.posts-infrastructure__eyebrow {
  color: var(--color-primary);
  font-size: 0.84rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.posts-infrastructure__title {
  max-width: 12ch;
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(2.8rem, 7vw, 5rem);
  line-height: 0.95;
}

.posts-infrastructure__lead {
  max-width: 62ch;
  color: var(--color-text-muted);
  font-size: clamp(1rem, 2vw, 1.15rem);
}

.posts-infrastructure__meta {
  display: grid;
  gap: var(--space-4);
}

.posts-infrastructure__meta-item {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-4);
  background: var(--color-surface-strong);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
}

.posts-infrastructure__meta-item dt,
.posts-infrastructure__post-meta {
  color: var(--color-text-muted);
  font-size: 0.92rem;
}

.posts-infrastructure__meta-item dd {
  color: var(--color-heading);
  font-weight: 700;
  overflow-wrap: anywhere;
}

.posts-infrastructure__section-header {
  display: grid;
  gap: var(--space-3);
}

.posts-infrastructure__section-header h2,
.posts-infrastructure__post-item h3 {
  color: var(--color-heading);
  font-family: var(--font-family-display);
}

.posts-infrastructure__section-header h2 {
  font-size: clamp(1.8rem, 4vw, 2.5rem);
  line-height: 1.05;
}

.posts-infrastructure__section-header p,
.posts-infrastructure__conventions,
.posts-infrastructure__post-item p {
  color: var(--color-text-muted);
}

.posts-infrastructure__conventions,
.posts-infrastructure__post-list,
.posts-infrastructure__tag-list {
  display: grid;
  gap: var(--space-3);
  list-style: none;
}

.posts-infrastructure__conventions li,
.posts-infrastructure__post-item {
  padding: var(--space-5);
  background: var(--color-surface-strong);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
}

.posts-infrastructure__post-item {
  display: grid;
  gap: var(--space-3);
}

.posts-infrastructure__feedback {
  padding: var(--space-5);
  background: var(--color-surface-strong);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
}

.posts-infrastructure__feedback--error {
  border-color: rgba(177, 77, 47, 0.32);
  color: var(--color-primary);
}

.posts-infrastructure__tag-list {
  grid-template-columns: repeat(auto-fit, minmax(7rem, max-content));
}

.posts-infrastructure__tag-list li {
  padding: 0.45rem 0.8rem;
  color: var(--color-heading);
  background: rgba(47, 108, 99, 0.1);
  border-radius: 999px;
  font-size: 0.9rem;
}

@media (min-width: 768px) {
  .posts-infrastructure__meta,
  .posts-infrastructure__post-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .posts-infrastructure {
    padding: var(--space-8) 0;
  }
}
</style>
