<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { PostPreview } from '../../application/loadPostsPreview'
import { getErrorMessage } from '../../../../shared/lib/http'
import { loadPostsPreview } from '../../application/loadPostsPreview'

const posts = ref<PostPreview[]>([])
const isLoading = ref(true)
const errorMessage = ref('')

const hasPosts = computed(() => posts.value.length > 0)

function formatPublishedAt(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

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
  <main class="posts-view">
    <section v-if="isLoading" class="posts-view__state">
      <p>Loading posts...</p>
    </section>

    <section v-else-if="errorMessage" class="posts-view__state posts-view__state--error">
      <p>{{ errorMessage }}</p>
    </section>

    <section v-else-if="!hasPosts" class="posts-view__state">
      <p>No posts available yet.</p>
    </section>

    <section v-else class="posts-view__list" aria-label="Posts feed">
      <article v-for="post in posts" :key="post.id" class="post-card">
        <div class="post-card__meta">
          <span>{{ post.author?.username ?? 'Unknown author' }}</span>
          <span>{{ formatPublishedAt(post.createdAt) }}</span>
        </div>

        <div class="post-card__content">
          <h2>{{ post.title }}</h2>
          <p>{{ post.excerpt }}</p>
        </div>

        <ul class="post-card__tags" aria-label="Post tags">
          <li v-for="tag in post.tags" :key="tag">
            {{ tag }}
          </li>
        </ul>

        <RouterLink class="post-card__link" :to="`/posts/${post.id}`">
          Open post
        </RouterLink>
      </article>
    </section>
  </main>
</template>

<style scoped>
.posts-view {
  width: min(100%, 70rem);
  margin: 0 auto;
  padding: clamp(2rem, 5vw, 4rem) 1rem;
}

.posts-view__list {
  display: grid;
  gap: 1rem;
}

.posts-view__state {
  display: grid;
  place-items: center;
  min-height: 40vh;
  padding: 2rem;
  color: var(--color-text-muted);
  background: rgba(255, 248, 238, 0.88);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: 1.5rem;
}

.posts-view__state--error {
  color: var(--color-primary);
  border-color: rgba(177, 77, 47, 0.28);
}

.post-card {
  display: grid;
  gap: 1rem;
  padding: 1.25rem;
  background:
    linear-gradient(180deg, rgba(255, 248, 238, 0.96), rgba(250, 242, 231, 0.88)),
    var(--color-surface);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: 1.5rem;
  box-shadow:
    0 18px 34px rgba(36, 28, 21, 0.08),
    0 6px 16px rgba(36, 28, 21, 0.05);
}

.post-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  color: var(--color-text-muted);
  font-size: 0.92rem;
}

.post-card__content {
  display: grid;
  gap: 0.7rem;
}

.post-card__content h2 {
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(1.4rem, 3vw, 2rem);
  line-height: 1.05;
}

.post-card__content p {
  color: var(--color-text-muted);
}

.post-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  list-style: none;
}

.post-card__tags li {
  padding: 0.45rem 0.8rem;
  color: var(--color-heading);
  background: rgba(47, 108, 99, 0.1);
  border-radius: 999px;
  font-size: 0.88rem;
}

.post-card__link {
  width: fit-content;
  padding: 0.8rem 1rem;
  border-radius: 999px;
  background: linear-gradient(135deg, #203a34, #2f6c63);
  color: #fff8ee;
  text-decoration: none;
  font-weight: 700;
  box-shadow: 0 16px 28px rgba(32, 58, 52, 0.16);
}

.post-card__link:hover,
.post-card__link:focus-visible {
  outline: none;
  filter: brightness(1.03);
  transform: translateY(-1px);
}

@media (min-width: 900px) {
  .posts-view__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
