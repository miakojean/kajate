<template>
  <div class="main-layout">
    <Sidebar />

    <main class="main-content">
      <RouterView />
    </main>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import Sidebar from '../../components/navbar/sidebar.vue';

export default defineComponent({
  name: 'DashboardLayout',
  components: {
    Sidebar,
  },
});
</script>

<style scoped>
.main-layout {
  display: flex;
  height: 100%;
  width: 100%;
  min-height: 0;
  overflow: hidden;
}

.main-content {
  flex: 1;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  overflow-x: hidden;
  background: var(--background-color);
}

@media (min-width: 1024px) {
  .main-layout {
    flex-direction: row;
    background: var(--background-color);
  }
}
</style>