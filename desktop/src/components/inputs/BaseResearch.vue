<template>
    <div class="search-box">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.8"
        stroke="currentColor"
        class="search-icon"
        aria-hidden="true"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
        />
      </svg>
      <input
        v-model="accountStore.searchQuery"
        type="text"
        class="search-input"
        placeholder="Rechercher un numéro ou un intitulé..."
        aria-label="Rechercher un compte comptable"
      />
      <button
        v-if="accountStore.searchQuery"
        type="button"
        class="clear-btn"
        aria-label="Effacer la recherche"
        @click="accountStore.searchQuery = ''"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M13.41 12l5.3-5.29a1 1 0 1 0-1.42-1.42L12 10.59l-5.29-5.3a1 1 0 0 0-1.42 1.42L10.59 12l-5.3 5.29a1 1 0 1 0 1.42 1.42L12 13.41l5.29 5.3a1 1 0 0 0 1.42-1.42z"
          />
        </svg>
      </button>
    </div>
</template>

<script lang="ts">
import { useAccountStore } from '../../stores/accountStore';


export default{

    setup(){
        const accountStore = useAccountStore();

        return{
            accountStore
        }
    }
}

</script>

<style scoped>
.search-box {
  position: relative;
  flex: 1;
  min-width: 220px;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  width: 15px;
  height: 15px;
  color: var(--gray-color);
  pointer-events: none;
}

.search-input {
  width: 100%;
  max-width: 300px;
  height: 36px;
  padding: 0 2rem 0 2.2rem;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--modal-background-second-color);
  color: var(--font-color-secondary);
  font-size: 0.82rem;
  outline: none;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.search-input::placeholder {
  color: var(--gray-color);
}

.search-input:focus {
  border-color: var(--steel-blue);
  background: var(--frame-box-active);
}

.clear-btn {
  position: absolute;
  right: 0.45rem;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--gray-color);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.clear-btn:hover {
  background: var(--active-color);
  color: var(--font-color-tertiary);
}
</style>