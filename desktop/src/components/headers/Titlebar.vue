<template>
  <header>
    <BaseSelect/>
  </header>  
</template>

<script>
import BaseSelect from '../inputs/BaseSelect.vue';
export default {
  components:{
    BaseSelect
  }
}
</script>

<style scoped>
header{
  background-color: var(--background-color);
  padding: 0.4rem;
}
</style>