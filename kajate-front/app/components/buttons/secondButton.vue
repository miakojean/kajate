<template>
  <button class="shop-button" :class="{isLoading: isLoading}">
    <span v-if="!isLoading">{{ label }}</span>
    <span v-else class="loading loading-spinner loading-md"></span>
  </button>
</template>

<script>
export default {
  name:'mainButton',
  props:{
    label:{
      type:String,
      default: 'se connecter'
    },
    isLoading:{
      type:Boolean,
      default: false
    }
  }
}
</script>

<style scoped>
.shop-button {
  width: 100%;
  max-width: 500px;
  padding: 0.7rem 1rem;
  border-radius: 32px;
  border: 1px solid #112A46;
  background-color: var(--my-white);
  color: var(--primary-color);
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 1rem;
  font-weight: 400;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
}

.isLoading{
  background-color: var(--primary-color-disabled);
}

</style>