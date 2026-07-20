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

<style scoped src="./HomeView.css"></style>
