<template>
  <div class="main-wrapper w-full h-full items-center justify-center gap-2">
    <h1>Commençons votre compta</h1> 
    <div class="max-w-400">
      <FormButton label="ajouter une année"/>
    </div>
  </div>
</template>

<script>
import FormButton from '../../buttons/formButton.vue';

export default {
  components:{
    FormButton
  }
}
</script>

<style scoped>

.main-wrapper h1{
  color: var(--font-color-primary);

}

</style>