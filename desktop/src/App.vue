<template>
  <div class="app-shell">
    <AppTitlebar />
    <div class="app-viewport">
      <RouterView />
    </div>
  </div>
</template>

<script lang="ts">
import { onMounted } from "vue";
import AppTitlebar from "./components/layout/AppTitlebar.vue";
import { authStore } from "./stores/authStore";

export default {
  components: {
    AppTitlebar,
  },

  setup() {
    const store = authStore();

    onMounted(async () => {
      await store.initAuth();
    });

    return {
      store,
    };
  },
};
</script>

<style scoped>
.app-shell {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--background-color);
}

.app-viewport {
  flex: 1;
  min-height: 0;
  width: 100%;
  position: relative;
  overflow: hidden;
}
</style>
