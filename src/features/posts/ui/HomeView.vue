<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { getErrorMessage } from '../../../shared/lib/http'
import type { PostSummary } from '../domain/post'
import { loadAllPosts } from '../application/loadAllPosts'
import { searchPosts } from '../application/searchPosts'
import { createPostSearchCoordinator } from './composables/createPostSearchCoordinator'

const PRESENTATION_POSTS_PER_PAGE = 6

const basePosts = ref<PostSummary[]>([])
const activePosts = ref<PostSummary[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const searchInput = ref('')
const activeSearchTerm = ref('')
const isSearching = ref(false)
const searchErrorMessage = ref('')
const selectedAuthorId = ref('')
const selectedTag = ref('')
const currentPage = ref(1)
const searchTotalItems = ref(0)
const searchTotalPages = ref(1)

const hasPosts = computed(() => basePosts.value.length > 0)
const authorOptions = computed(() => {
  const authorsById = new Map<string, string>()

  basePosts.value.forEach((post) => {
    if (post.author) {
      authorsById.set(post.author.id, post.author.username)
    }
  })

  return [...authorsById.entries()]
    .map(([id, username]) => ({ id, username }))
    .sort((first, second) => first.username.localeCompare(second.username))
})
const tagOptions = computed(() => {
  return [...new Set(basePosts.value.flatMap((post) => post.tags))].sort(
    (first, second) => first.localeCompare(second),
  )
})
const filteredPosts = computed(() => {
  return activePosts.value.filter((post) => {
    const matchesAuthor =
      !selectedAuthorId.value || post.author?.id === selectedAuthorId.value
    const matchesTag =
      !selectedTag.value || post.tags.includes(selectedTag.value)

    return matchesAuthor && matchesTag
  })
})
const hasActiveFilters = computed(() =>
  Boolean(selectedAuthorId.value || selectedTag.value),
)
const hasFilteredPosts = computed(() => filteredPosts.value.length > 0)
const localTotalPages = computed(() => {
  return Math.max(
    1,
    Math.ceil(filteredPosts.value.length / PRESENTATION_POSTS_PER_PAGE),
  )
})
const totalPresentationPages = computed(() => {
  return activeSearchTerm.value ? searchTotalPages.value : localTotalPages.value
})
const visiblePosts = computed(() => {
  if (activeSearchTerm.value) {
    return filteredPosts.value
  }

  const startIndex = (currentPage.value - 1) * PRESENTATION_POSTS_PER_PAGE
  return filteredPosts.value.slice(
    startIndex,
    startIndex + PRESENTATION_POSTS_PER_PAGE,
  )
})
const hasSearchState = computed(() =>
  Boolean(
    searchInput.value ||
    activeSearchTerm.value ||
    searchErrorMessage.value ||
    isSearching.value,
  ),
)
const emptyResultsMessage = computed(() => {
  if (activeSearchTerm.value && searchTotalItems.value === 0) {
    return `No posts found for “${activeSearchTerm.value}”.`
  }

  if (activeSearchTerm.value) {
    return hasActiveFilters.value
      ? 'No posts on this page match the selected filters.'
      : 'No posts available on this page.'
  }

  return 'No posts match the selected filters.'
})
const resultsSummary = computed(() => {
  if (activeSearchTerm.value) {
    const pageCount = `${filteredPosts.value.length} of ${activePosts.value.length} posts on this page`
    return `${pageCount} (${searchTotalItems.value} total for “${activeSearchTerm.value}”)`
  }

  return `${filteredPosts.value.length} of ${activePosts.value.length} posts`
})

function resetSearchState() {
  activeSearchTerm.value = ''
  searchErrorMessage.value = ''
  isSearching.value = false
  activePosts.value = basePosts.value
  currentPage.value = 1
  searchTotalItems.value = 0
  searchTotalPages.value = 1
}

const postSearch = createPostSearchCoordinator({
  execute: (searchTerm, page, signal) => {
    return searchPosts(searchTerm, page, PRESENTATION_POSTS_PER_PAGE, {
      signal,
    })
  },
  onStart: () => {
    isSearching.value = true
    searchErrorMessage.value = ''
  },
  onSuccess: (response, searchTerm) => {
    activePosts.value = response.items
    activeSearchTerm.value = searchTerm
    currentPage.value = response.page
    searchTotalItems.value = response.totalItems
    searchTotalPages.value = Math.max(1, response.totalPages)
  },
  onError: (error) => {
    searchErrorMessage.value = getErrorMessage(error)
  },
  onFinish: () => {
    isSearching.value = false
  },
  onEmpty: resetSearchState,
})

async function submitSearch() {
  await postSearch.submit(searchInput.value)
}

function clearSearch() {
  postSearch.clear()
  searchInput.value = ''
}

function resetFilters() {
  selectedAuthorId.value = ''
  selectedTag.value = ''

  if (!activeSearchTerm.value) {
    currentPage.value = 1
  }
}

async function goToPreviousPage() {
  const targetPage = Math.max(1, currentPage.value - 1)

  if (activeSearchTerm.value) {
    await postSearch.loadPage(activeSearchTerm.value, targetPage)
    return
  }

  currentPage.value = targetPage
}

async function goToNextPage() {
  const targetPage = Math.min(
    totalPresentationPages.value,
    currentPage.value + 1,
  )

  if (activeSearchTerm.value) {
    await postSearch.loadPage(activeSearchTerm.value, targetPage)
    return
  }

  currentPage.value = targetPage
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
    const loadedPosts = await loadAllPosts()
    basePosts.value = loadedPosts
    activePosts.value = loadedPosts
  } catch (error) {
    basePosts.value = []
    activePosts.value = []
    errorMessage.value = getErrorMessage(error)
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  fetchPosts()
})

onBeforeUnmount(() => {
  postSearch.dispose()
})

watch(searchInput, (searchTerm) => {
  postSearch.schedule(searchTerm)
})

watch([selectedAuthorId, selectedTag], () => {
  if (!activeSearchTerm.value) {
    currentPage.value = 1
  }
})

watch(localTotalPages, (totalPages) => {
  if (activeSearchTerm.value) {
    return
  }

  if (currentPage.value > totalPages) {
    currentPage.value = totalPages
  }
})
</script>

<template>
  <main class="home-view">
    <section v-if="isLoading" class="home-view__state">
      <p>Loading posts...</p>
    </section>

    <section
      v-else-if="errorMessage"
      class="home-view__state home-view__state--error"
    >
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
              {{ resultsSummary }}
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

        <form
          class="home-view__search"
          role="search"
          @submit.prevent="submitSearch"
        >
          <label class="home-view__filter-field home-view__search-field">
            <span>Search posts</span>
            <input
              v-model="searchInput"
              class="home-view__input"
              type="search"
              name="post-search"
              placeholder="Search titles and content"
              autocomplete="off"
            />
          </label>

          <button
            class="home-view__search-submit"
            type="submit"
            :disabled="!searchInput.trim() || isSearching"
          >
            {{ isSearching ? 'Searching...' : 'Search' }}
          </button>

          <button
            v-if="hasSearchState"
            class="home-view__reset"
            type="button"
            @click="clearSearch"
          >
            Clear search
          </button>
        </form>

        <p v-if="isSearching" class="home-view__search-feedback" role="status">
          Searching posts...
        </p>

        <p
          v-else-if="searchErrorMessage"
          class="home-view__search-feedback home-view__search-feedback--error"
          role="alert"
        >
          {{ searchErrorMessage }}
        </p>

        <div class="home-view__filter-fields">
          <label class="home-view__filter-field">
            <span>Author</span>
            <select v-model="selectedAuthorId" class="home-view__select">
              <option value="">All authors</option>
              <option
                v-for="author in authorOptions"
                :key="author.id"
                :value="author.id"
              >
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

      <section
        v-if="!hasFilteredPosts"
        class="home-view__state home-view__state--filtered"
      >
        <p>{{ emptyResultsMessage }}</p>
        <button
          v-if="hasActiveFilters"
          class="home-view__reset"
          type="button"
          @click="resetFilters"
        >
          Clear filters
        </button>
        <button
          v-else-if="activeSearchTerm"
          class="home-view__reset"
          type="button"
          @click="clearSearch"
        >
          Clear search
        </button>
      </section>

      <section v-else class="home-view__list" aria-label="Posts feed">
        <RouterLink
          v-for="post in visiblePosts"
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

      <nav
        v-if="totalPresentationPages > 1"
        class="home-view__pagination"
        aria-label="Posts pagination"
      >
        <button
          class="home-view__pagination-button"
          type="button"
          :disabled="currentPage === 1 || isSearching"
          @click="goToPreviousPage"
        >
          Previous
        </button>

        <p aria-live="polite">
          Page {{ currentPage }} of {{ totalPresentationPages }}
        </p>

        <button
          class="home-view__pagination-button"
          type="button"
          :disabled="currentPage === totalPresentationPages || isSearching"
          @click="goToNextPage"
        >
          Next
        </button>
      </nav>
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

.home-view__pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  margin-top: var(--space-5);
  color: var(--color-text-muted);
}

.home-view__pagination-button {
  padding: 0.7rem 1rem;
  color: var(--color-secondary);
  background: rgba(255, 248, 238, 0.9);
  border: 1px solid rgba(47, 108, 99, 0.22);
  border-radius: 999px;
  cursor: pointer;
  font-weight: 700;
  transition:
    background 140ms ease,
    border-color 140ms ease,
    transform 140ms ease;
}

.home-view__pagination-button:hover:not(:disabled),
.home-view__pagination-button:focus-visible {
  outline: none;
  background: rgba(47, 108, 99, 0.12);
  border-color: rgba(47, 108, 99, 0.36);
  transform: translateY(-1px);
}

.home-view__pagination-button:disabled {
  cursor: not-allowed;
  opacity: 0.48;
}

.home-view__filters {
  display: grid;
  gap: var(--space-5);
  margin-bottom: var(--space-5);
  padding: clamp(1.25rem, 3vw, 2rem);
  background:
    radial-gradient(
      circle at top right,
      rgba(47, 108, 99, 0.14),
      transparent 34%
    ),
    linear-gradient(
      180deg,
      rgba(255, 248, 238, 0.96),
      rgba(250, 242, 231, 0.88)
    ),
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

.home-view__search {
  display: grid;
  gap: var(--space-3);
}

.home-view__search-field {
  min-width: 0;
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

.home-view__select,
.home-view__input {
  width: 100%;
  padding: 0.85rem 2.5rem 0.85rem 1rem;
  color: var(--color-heading);
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(36, 28, 21, 0.14);
  border-radius: 1rem;
  transition:
    border-color 120ms ease,
    box-shadow 120ms ease,
    transform 120ms ease;
}

.home-view__select:focus-visible,
.home-view__input:focus-visible {
  outline: none;
  border-color: rgba(47, 108, 99, 0.45);
  box-shadow: 0 0 0 4px rgba(47, 108, 99, 0.14);
  transform: translateY(-1px);
}

.home-view__select {
  cursor: pointer;
}

.home-view__input {
  cursor: text;
}

.home-view__input::placeholder {
  color: rgba(82, 67, 57, 0.72);
}

.home-view__search-submit {
  padding: 0.85rem 1.25rem;
  color: #fff8ee;
  background: linear-gradient(135deg, #203a34, #2f6c63);
  border: 0;
  border-radius: 999px;
  box-shadow: 0 14px 24px rgba(32, 58, 52, 0.16);
  cursor: pointer;
  font-weight: 700;
  transition:
    filter 140ms ease,
    transform 140ms ease,
    box-shadow 140ms ease;
}

.home-view__search-submit:hover:not(:disabled),
.home-view__search-submit:focus-visible {
  outline: none;
  filter: brightness(1.04);
  transform: translateY(-1px);
  box-shadow: 0 18px 28px rgba(32, 58, 52, 0.2);
}

.home-view__search-submit:disabled {
  cursor: not-allowed;
  opacity: 0.55;
  box-shadow: none;
}

.home-view__search-feedback {
  padding: var(--space-3) var(--space-4);
  color: var(--color-text-muted);
  background: rgba(255, 255, 255, 0.56);
  border-radius: var(--radius-sm);
}

.home-view__search-feedback--error {
  color: var(--color-primary);
  border: 1px solid rgba(177, 77, 47, 0.28);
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
    linear-gradient(
      180deg,
      rgba(255, 248, 238, 0.96),
      rgba(250, 242, 231, 0.88)
    ),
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
  .home-view__search {
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: end;
  }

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

  .home-view__pagination {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .home-view__pagination p {
    grid-column: 1 / -1;
    grid-row: 1;
    text-align: center;
  }
}
</style>
