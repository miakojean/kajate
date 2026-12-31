<template>
  <div v-if="visible" class="progress-wrapper" role="progressbar" :aria-valuenow="indeterminate ? undefined : clampedProgress" aria-valuemin="0" aria-valuemax="100">
    <!-- Libellé et pourcentage optionnels -->
    <div v-if="label || (showPercentage && !indeterminate)" class="progress-meta">
      <span class="progress-label">{{ label }}</span>
      <span v-if="showPercentage && !indeterminate" class="progress-percent">
        {{ Math.round(clampedProgress) }}%
      </span>
    </div>

    <!-- Barre très fine -->
    <div class="progress-track" :style="{ height: `${height}px` }">
      <div
        class="progress-fill"
        :class="{ indeterminate }"
        :style="fillStyle"
      ></div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed } from 'vue';

export default {
  name: 'ThinProgressBar',

  props: {
    visible: {
      type: Boolean,
      default: true,
    },
    progress: {
      type: Number,
      default: 0,
    },
    indeterminate: {
      type: Boolean,
      default: false,
    },
    label: {
      type: String,
      default: '',
    },
    showPercentage: {
      type: Boolean,
      default: false,
    },
    height: {
      type: Number,
      default: 3,
    },
    fixedTop: {
      type: Boolean,
      default: false,
    },
  },

  setup(props) {
    const clampedProgress = computed(() => {
      return Math.min(100, Math.max(0, props.progress));
    });

    const fillStyle = computed(() => {
      if (props.indeterminate) return {};
      return {
        width: `${clampedProgress.value}%`,
      };
    });

    return {
      clampedProgress,
      fillStyle,
    };
  },
};
</script>

<style scoped>
.progress-wrapper {
  width: 100%;
  max-width: 500px;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.progress-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.78rem;
  color: var(--font-color-primary, #C7C7C7);
}

.progress-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 0.9rem;
  color: var(--font-color-primary);
}

.progress-percent {
  color: var(--fresh-sky, #00a6fbff);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.progress-track {
  position: relative;
  width: 100%;
  background-color: var(--active-color, #333333);
  border-radius: 999px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(
    90deg,
    var(--steel-blue, #0582caff) 0%,
    var(--fresh-sky, #00a6fbff) 100%
  );
  transition: width 0.25s ease-out;
  box-shadow: 0 0 8px rgba(0, 166, 251, 0.35);
}

/* Animation fluide pour les chargements indéterminés */
.progress-fill.indeterminate {
  position: absolute;
  top: 0;
  left: 0;
  width: 35%;
  animation: slide 1.25s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes slide {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(300%);
  }
}
</style>