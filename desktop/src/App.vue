<template>
  <RouterView/>
</template>

<script lang="ts">
import { onMounted } from 'vue';
import { authStore } from './stores/authStore';

export default{

  setup(){

    const store = authStore()

    onMounted(async()=>{
      await store.initAuth()
    });

    return{
      store,
    }

  }

}

</script>