<script setup lang="ts">
import type { FeatureModule } from '../../../core/config/architecture'
import { architectureLayers } from '../../../core/config/architecture'
import { formatFeaturePath } from '../../lib/formatFeaturePath'

defineProps<{
  feature: FeatureModule
}>()
</script>

<template>
  <article class="feature-module-card">
    <header class="feature-module-card__header">
      <p class="feature-module-card__eyebrow">Feature module</p>
      <div class="feature-module-card__title-row">
        <h3 class="feature-module-card__title">{{ feature.title }}</h3>
        <span class="feature-module-card__badge"
          >{{ architectureLayers.length }} layers</span
        >
      </div>
      <p class="feature-module-card__summary">{{ feature.summary }}</p>
    </header>

    <ul class="feature-module-card__layers" aria-label="Layer structure">
      <li
        v-for="layer in architectureLayers"
        :key="`${feature.id}-${layer.id}`"
        class="feature-module-card__layer"
      >
        <p class="feature-module-card__layer-name">{{ layer.title }}</p>
        <p class="feature-module-card__layer-path">
          {{ formatFeaturePath(feature.id, layer.id) }}
        </p>
        <p class="feature-module-card__layer-description">
          {{ layer.description }}
        </p>
      </li>
    </ul>
  </article>
</template>

<style scoped>
.feature-module-card {
  display: grid;
  gap: var(--space-5);
  padding: var(--space-6);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: 0 20px 40px var(--color-shadow);
  backdrop-filter: blur(10px);
}

.feature-module-card__header {
  display: grid;
  gap: var(--space-3);
}

.feature-module-card__eyebrow {
  color: var(--color-primary);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.feature-module-card__title-row {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}

.feature-module-card__title {
  color: var(--color-heading);
  font-family: var(--font-family-display);
  font-size: clamp(1.6rem, 3vw, 2rem);
  line-height: 1.1;
}

.feature-module-card__badge {
  padding: 0.35rem 0.8rem;
  color: var(--color-secondary);
  background: rgba(47, 108, 99, 0.12);
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
}

.feature-module-card__summary {
  max-width: 54ch;
  color: var(--color-text-muted);
}

.feature-module-card__layers {
  display: grid;
  gap: var(--space-4);
  list-style: none;
}

.feature-module-card__layer {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-4);
  background: var(--color-surface-strong);
  border: 1px solid rgba(36, 28, 21, 0.08);
  border-radius: var(--radius-sm);
}

.feature-module-card__layer-name {
  color: var(--color-heading);
  font-weight: 700;
  text-transform: lowercase;
}

.feature-module-card__layer-path {
  color: var(--color-primary);
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.92rem;
}

.feature-module-card__layer-description {
  color: var(--color-text-muted);
  font-size: 0.95rem;
}
</style>
