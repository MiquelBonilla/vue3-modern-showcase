<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { getErrorMessage } from '../../../../shared/lib/http'
import type { PostSummary } from '../../../posts/domain/post'
import { loadAllPosts } from '../../../posts/application/loadAllPosts'

const posts = ref<PostSummary[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const selectedAuthorId = ref('')
const selectedTag = ref('')

const hasPosts = computed(() => posts.value.length > 0)
const authorOptions = computed(() => {
  const authorsById = new Map<string, string>()

  posts.value.forEach((post) => {
    if (post.author) {
      authorsById.set(post.author.id, post.author.username)
    }
  })

  return [...authorsById.entries()]
    .map(([id, username]) => ({ id, username }))
    .sort((first, second) => first.username.localeCompare(second.username))
})
const tagOptions = computed(() => {
  return [...new Set(posts.value.flatMap((post) => post.tags))]
    .sort((first, second) => first.localeCompare(second))
})
const filteredPosts = computed(() => {
  return posts.value.filter((post) => {
    const matchesAuthor = !selectedAuthorId.value || post.author?.id === selectedAuthorId.value
    const matchesTag = !selectedTag.value || post.tags.includes(selectedTag.value)

    return matchesAuthor && matchesTag
  })
})
const hasActiveFilters = computed(() => Boolean(selectedAuthorId.value || selectedTag.value))
const hasFilteredPosts = computed(() => filteredPosts.value.length > 0)

function resetFilters() {
  selectedAuthorId.value = ''
  selectedTag.value = ''
}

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
    posts.value = await loadAllPosts()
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
  <main class="home-view">
    <section v-if="isLoading" class="home-view__state">
      <p>Loading posts...</p>
    </section>

    <section v-else-if="errorMessage" class="home-view__state home-view__state--error">
      <p>{{ errorMessage }}</p>
    </section>

    <section v-else-if="!hasPosts" class="home-view__state">
      <p>No posts available yet.</p>
    </section>

    <template v-else>
      <section class="home-view__filters" aria-labelledby="post-filters-title">
        <div class="home-view__filters-heading">
          <div>
            <h1 id="post-filters-title">Explore posts</h1>
            <p role="status" aria-live="polite">
              {{ filteredPosts.length }} of {{ posts.length }} posts
            </p>
          </div>

          <button
            v-if="hasActiveFilters"
            class="home-view__reset"
            type="button"
            @click="resetFilters"
          >
            Clear filters
          </button>
        </div>

        <div class="home-view__filter-fields">
          <label class="home-view__filter-field">
            <span>Author</span>
            <select v-model="selectedAuthorId" class="home-view__select">
              <option value="">All authors</option>
              <option v-for="author in authorOptions" :key="author.id" :value="author.id">
                {{ author.username }}
              </option>
            </select>
          </label>

          <label class="home-view__filter-field">
            <span>Tag</span>
            <select v-model="selectedTag" class="home-view__select">
              <option value="">All tags</option>
              <option v-for="tag in tagOptions" :key="tag" :value="tag">
                {{ tag }}
              </option>
            </select>
          </label>
        </div>
      </section>

      <section v-if="!hasFilteredPosts" class="home-view__state home-view__state--filtered">
        <p>No posts match the selected filters.</p>
        <button class="home-view__reset" type="button" @click="resetFilters">
          Clear filters
        </button>
      </section>

      <section v-else class="home-view__list" aria-label="Posts feed">
        <RouterLink
          v-for="post in filteredPosts"
          :key="post.id"
          class="post-card"
          :to="`/posts/${post.id}`"
        >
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
        </RouterLink>
      </section>
    </template>
  </main>
</template>

<style scoped>
.home-view {
  width: min(100%, 70rem);
  margin: 0 auto;
  padding: clamp(2rem, 5vw, 4rem) 1rem;
}

.home-view__list {
  display: grid;
  gap: 1rem;
}

.home-view__filters {
  display: grid;
  gap: var(--space-5);
  margin-bottom: var(--space-5);
  padding: clamp(1.25rem, 3vw, 2rem);
  background:
    radial-gradient(circle at top right, rgba(47, 108, 99, 0.14), transparent 34%),
    linear-gradient(180deg, rgba(255, 248, 238, 0.96), rgba(250, 242, 231, 0.88)),
    var(--color-surface);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: 1.5rem;
  box-shadow: 0 18px 34px rgba(36, 28, 21, 0.07);
}

.home-view__filters-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.home-view__filters-heading h1 {
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(1.6rem, 4vw, 2.25rem);
  line-height: 1.05;
}

.home-view__filters-heading p {
  margin-top: var(--space-2);
  color: var(--color-text-muted);
  font-size: 0.92rem;
}

.home-view__filter-fields {
  display: grid;
  gap: var(--space-4);
}

.home-view__filter-field {
  display: grid;
  gap: var(--space-2);
}

.home-view__filter-field span {
  color: var(--color-heading);
  font-size: 0.88rem;
  font-weight: 700;
}

.home-view__select {
  width: 100%;
  padding: 0.85rem 2.5rem 0.85rem 1rem;
  color: var(--color-heading);
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(36, 28, 21, 0.14);
  border-radius: 1rem;
  cursor: pointer;
  transition:
    border-color 120ms ease,
    box-shadow 120ms ease,
    transform 120ms ease;
}

.home-view__select:focus-visible {
  outline: none;
  border-color: rgba(47, 108, 99, 0.45);
  box-shadow: 0 0 0 4px rgba(47, 108, 99, 0.14);
  transform: translateY(-1px);
}

.home-view__reset {
  flex: none;
  padding: 0.7rem 1rem;
  color: var(--color-secondary);
  background: rgba(47, 108, 99, 0.08);
  border: 1px solid rgba(47, 108, 99, 0.22);
  border-radius: 999px;
  cursor: pointer;
  font-weight: 700;
  transition:
    background 140ms ease,
    border-color 140ms ease,
    transform 140ms ease;
}

.home-view__reset:hover,
.home-view__reset:focus-visible {
  outline: none;
  background: rgba(47, 108, 99, 0.14);
  border-color: rgba(47, 108, 99, 0.36);
  transform: translateY(-1px);
}

.home-view__state {
  display: grid;
  place-items: center;
  min-height: 40vh;
  padding: 2rem;
  color: var(--color-text-muted);
  background: rgba(255, 248, 238, 0.88);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: 1.5rem;
}

.home-view__state--error {
  color: var(--color-primary);
  border-color: rgba(177, 77, 47, 0.28);
}

.home-view__state--filtered {
  gap: var(--space-4);
  min-height: 18rem;
  text-align: center;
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
  text-decoration: none;
  transition:
    transform 140ms ease,
    box-shadow 140ms ease,
    filter 140ms ease,
    border-color 140ms ease;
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

.post-card:hover,
.post-card:focus-visible {
  outline: none;
  border-color: rgba(47, 108, 99, 0.22);
  filter: brightness(1.03);
  transform: translateY(-1px);
  box-shadow:
    0 22px 38px rgba(36, 28, 21, 0.1),
    0 10px 20px rgba(36, 28, 21, 0.06);
}

@media (min-width: 900px) {
  .home-view__filter-fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .home-view__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .home-view__filters-heading {
    align-items: stretch;
    flex-direction: column;
  }

  .home-view__reset {
    width: 100%;
  }
}
</style>
