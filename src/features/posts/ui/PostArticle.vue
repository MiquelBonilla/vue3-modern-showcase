<script setup lang="ts">
import type { PostDetail } from '../domain/post'

defineProps<{
  post: PostDetail
  formattedDate: string
}>()
</script>

<template>
  <article class="post-detail-view__article">
    <header class="post-detail-view__header">
      <div class="post-detail-view__meta">
        <span>{{ post.author?.username ?? 'Unknown author' }}</span>
        <time :datetime="post.createdAt">{{ formattedDate }}</time>
      </div>

      <h1>{{ post.title }}</h1>

      <ul
        v-if="post.tags.length"
        class="post-detail-view__tags"
        aria-label="Post tags"
      >
        <li v-for="tag in post.tags" :key="tag">
          {{ tag }}
        </li>
      </ul>
    </header>

    <p class="post-detail-view__body">
      {{ post.body }}
    </p>
  </article>
</template>

<style scoped>
.post-detail-view__article {
  overflow: hidden;
}

.post-detail-view__header {
  display: grid;
  gap: var(--space-5);
  padding: clamp(1.5rem, 5vw, 3.5rem);
  background:
    radial-gradient(
      circle at top right,
      rgba(47, 108, 99, 0.16),
      transparent 34%
    ),
    radial-gradient(
      circle at bottom left,
      rgba(177, 77, 47, 0.08),
      transparent 28%
    );
}

.post-detail-view__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  color: var(--color-text-muted);
  font-size: 0.92rem;
}

.post-detail-view__header h1 {
  max-width: 22ch;
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(2.2rem, 7vw, 4.4rem);
  line-height: 1;
}

.post-detail-view__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  list-style: none;
}

.post-detail-view__tags li {
  padding: 0.45rem 0.8rem;
  color: var(--color-heading);
  background: rgba(47, 108, 99, 0.1);
  border-radius: 999px;
  font-size: 0.88rem;
}

.post-detail-view__body {
  padding: clamp(1.5rem, 5vw, 3.5rem);
  color: var(--color-text);
  font-size: clamp(1.05rem, 2vw, 1.2rem);
  line-height: 1.8;
  white-space: pre-wrap;
}
</style>
