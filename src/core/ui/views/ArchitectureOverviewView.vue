<script setup lang="ts">
import {
  architectureLayers,
  featureModules,
  rootModules,
  sharedAreas,
} from '../../config/architecture'
import FeatureModuleCard from '../../../shared/ui/components/FeatureModuleCard.vue'
</script>

<template>
  <main class="architecture-overview">
    <section class="architecture-overview__hero">
      <p class="architecture-overview__eyebrow">Task 1</p>
      <h1 class="architecture-overview__title">
        Base scaffold: core, features and shared
      </h1>
      <p class="architecture-overview__lead">
        The Vue starter has been replaced by a root structure that separates
        bootstrap concerns, feature modules and shared reusable pieces from the
        beginning.
      </p>
    </section>

    <section class="architecture-overview__panel">
      <div class="architecture-overview__section-header">
        <h2>Root scaffold</h2>
        <p>
          Every top-level area has a distinct responsibility and avoids leaking
          feature logic.
        </p>
      </div>

      <ul
        class="architecture-overview__root-list"
        aria-label="Root scaffold areas"
      >
        <li
          v-for="module in rootModules"
          :key="module.id"
          class="architecture-overview__root-item"
        >
          <h3>{{ module.title }}</h3>
          <p>{{ module.summary }}</p>
        </li>
      </ul>
    </section>

    <section class="architecture-overview__panel">
      <div class="architecture-overview__section-header">
        <h2>Layer contract for features</h2>
        <p>
          Each feature under `src/features` keeps the same internal shape to
          isolate domain, application flow, infrastructure and UI.
        </p>
      </div>

      <ul class="architecture-overview__layer-list" aria-label="Feature layers">
        <li
          v-for="layer in architectureLayers"
          :key="layer.id"
          class="architecture-overview__layer-item"
        >
          <h3>{{ layer.title }}</h3>
          <p>{{ layer.description }}</p>
        </li>
      </ul>
    </section>

    <section class="architecture-overview__modules">
      <div class="architecture-overview__section-header">
        <h2>Feature modules</h2>
        <p>
          `auth`, `posts`, `comments` and `router` now live under the `features`
          root.
        </p>
      </div>

      <div class="architecture-overview__module-grid">
        <FeatureModuleCard
          v-for="feature in featureModules"
          :key="feature.id"
          :feature="feature"
        />
      </div>
    </section>

    <section class="architecture-overview__panel">
      <div class="architecture-overview__section-header">
        <h2>Shared area</h2>
        <p>
          Shared code stays limited to dumb UI and generic helpers that can be
          reused without importing feature-specific rules.
        </p>
      </div>

      <ul class="architecture-overview__root-list" aria-label="Shared areas">
        <li
          v-for="area in sharedAreas"
          :key="area.id"
          class="architecture-overview__root-item"
        >
          <h3>{{ area.title }}</h3>
          <p>{{ area.summary }}</p>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.architecture-overview {
  width: min(1180px, calc(100% - 2rem));
  margin: 0 auto;
  padding: var(--space-7) 0;
  display: grid;
  gap: var(--space-6);
}

.architecture-overview__hero,
.architecture-overview__panel {
  padding: clamp(1.5rem, 3vw, 2.5rem);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: 0 28px 60px var(--color-shadow);
  backdrop-filter: blur(12px);
}

.architecture-overview__hero,
.architecture-overview__panel,
.architecture-overview__modules {
  display: grid;
  gap: var(--space-5);
}

.architecture-overview__eyebrow {
  color: var(--color-primary);
  font-size: 0.84rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.architecture-overview__title {
  max-width: 13ch;
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(2.8rem, 7vw, 5.4rem);
  line-height: 0.95;
}

.architecture-overview__lead {
  max-width: 60ch;
  color: var(--color-text-muted);
  font-size: clamp(1rem, 2vw, 1.15rem);
}

.architecture-overview__section-header {
  display: grid;
  gap: var(--space-3);
}

.architecture-overview__section-header h2 {
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(1.8rem, 4vw, 2.5rem);
  line-height: 1.05;
}

.architecture-overview__section-header p,
.architecture-overview__root-item p,
.architecture-overview__layer-item p {
  color: var(--color-text-muted);
}

.architecture-overview__root-list,
.architecture-overview__layer-list {
  display: grid;
  gap: var(--space-4);
  list-style: none;
}

.architecture-overview__root-item,
.architecture-overview__layer-item {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-5);
  background: var(--color-surface-strong);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-md);
}

.architecture-overview__root-item h3,
.architecture-overview__layer-item h3 {
  color: var(--color-heading);
  font-size: 1rem;
  font-weight: 700;
}

.architecture-overview__module-grid {
  display: grid;
  gap: var(--space-5);
}

@media (min-width: 768px) {
  .architecture-overview__root-list,
  .architecture-overview__layer-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .architecture-overview {
    padding: var(--space-8) 0;
  }

  .architecture-overview__module-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
