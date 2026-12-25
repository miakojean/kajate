<template>
  <form action="" class="flex flex-col gap-4">
    <h4>Se connecter</h4>
    <BaseInput/>
    <BaseInput label="Mot de passe" placeholder="votre mot de passe" type="password"/>
    <FormButton/>
    <div class="divider divider-info">Info</div>
  </form>
</template>

<script>
import BaseInput from '../inputs/BaseInput.vue';
import FormButton from '../buttons/formButton.vue';
export default {
  components:{
    BaseInput,
    FormButton
  }
}
</script>

<style scoped>

form{
  width: 100%;
  max-width: 500px;

}

form h4{
  color: var(--font-color-primary);
}

.divider{
  color: aqua;
}

</style>