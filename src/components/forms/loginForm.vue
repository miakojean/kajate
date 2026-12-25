<template>
  <form class="flex flex-col gap-4">
    <h4>Se connecter</h4>
    <BaseInput/>
    <BaseInput label="Mot de passe" placeholder="votre mot de passe" type="password"/>
    <FormButton/>
    <div class="divider divider-info">Pas de compte ?</div>
    <FormButtonSdn label="Inscription"/>
  </form>
</template>

<script lang="ts">
import BaseInput from '../inputs/BaseInput.vue';
import FormButton from '../buttons/formButton.vue';
import FormButtonSdn from '../buttons/formButtonSdn.vue';
export default {
  components:{
    BaseInput,
    FormButton,
    FormButtonSdn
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

.divider::before,
.divider::after {
  height: 1px;
  border-radius: 9999px;
}

.divider::before {
  background: linear-gradient(to left, aqua, transparent);
}

.divider::after {
  background: linear-gradient(to right, aqua, transparent);
}
</style>
