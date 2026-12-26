<template>
  <div class="header__content">
    <div class="header__title">
      <BaseReseachBox :model-value="inputResearch"/>
    </div>
    <div class="tools__framer flex gap-4 p-4">
      <moreButton btn_label="Nouveau" @select-item="handleClick"/>
      <roundedButton/>
      <profileButton :user="{ firstName: 'Jean Yves ', lastName: 'MIAKO' }"/>
    </div>

    <AddObjectModale 
      :is-open="isOpen" 
      @close="isOpen=false"
    />
  </div>
</template>

<script lang="ts">
import { ref, onMounted } from 'vue';
import moreButton from '../buttons/moreButton.vue';
import profileButton from '../buttons/profileButton.vue';
import roundedButton from '../buttons/roundedButton.vue';
import BaseReseachBox from '../inputs/BaseReseachBox.vue';
import AddObjectModale from '../modales/AddObjectModale.vue';

import { authStore } from '#imports';

export default {
  components: {
    moreButton,
    profileButton,
    roundedButton,
    BaseReseachBox,
    AddObjectModale
  },

  props: {
    title: {
      type: String,
      default: 'Mon tableau de bord'
    }
  },

  setup(){

    // State

    const auth = authStore();

    const inputResearch = ref('');

    const isOpen = ref<Boolean>(false);

    // Actions
    function handleClick(item: string){
      isOpen.value = true;
    }

    return{
      inputResearch,
      auth,
      isOpen,
      handleClick
    }
  }
}
</script>

<style scoped>
.header__content{
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>