<template>
  <form @submit.prevent="openDialog" class="flex flex-col gap-4">
    <h4>Se connecter</h4>
    <BaseInput/>
    <BaseInput label="Mot de passe" placeholder="votre mot de passe" type="password"/>
    <FormButton/>
    <div class="divider divider-info">Pas de compte ?</div>
    <FormButtonSdn label="Inscription" :isLoading="isLoading "/>
  </form>
</template>

<script lang="ts">
import { openUrl } from '@tauri-apps/plugin-opener';
import { ask } from '@tauri-apps/plugin-dialog';
import BaseInput from '../inputs/BaseInput.vue';
import FormButton from '../buttons/formButton.vue';
import FormButtonSdn from '../buttons/formButtonSdn.vue';
import { ref } from 'vue';

export default {
  components:{
    BaseInput,
    FormButton,
    FormButtonSdn
  },

  setup(){

    // State
    const BASEURL = "http://localhost:3000/auth/register";
    const isLoading = ref<boolean>(false);
    
    // Actions

    async function openDialog():Promise<boolean>{
      isLoading.value = true
      try{
        const answer = await ask('voulez-vous ouvrir votre navigateur ?');
        if (answer){
          await goToBrowse();
          return answer;
        } else{
          return false;
        }
      }
      catch(err:any){
        return false;
      }
      
    }
    
    async function goToBrowse(){
      await openUrl(BASEURL)
    }

    return{
      isLoading,
      BASEURL,
      openDialog,
      goToBrowse,
    }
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
