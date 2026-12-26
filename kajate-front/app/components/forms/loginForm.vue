<template>
    <form action="" @submit.prevent="login">

        <div class="form-title">
            <h3>Connexion</h3>
        </div>

        <BaseInput 
            v-model="payload.username" 
            label="Dénomination sociale / username"
            placeholder="Entrer votre email ou votre username"
            :errorMessage="errorMessage.username"
        />
        <BaseInput 
            v-model="payload.password" 
            label="mot de passe" 
            placeholder="Mot de passe" 
            type="password"
            :errorMessage="errorMessage.password"
        />

        <mainButton :isLoading="auth.isLoading" label="connexion"/>

        <p>{{ auth.error }}</p>

        <div class="divider"></div>

        <p class="info">Pas de compte? </p>
        
        <secondButton type="button" @click="router.push('/auth/register')" label="Ouvrir un compte"/>

    </form>
</template>

<script lang="ts">
import BaseInput from '../inputs/BaseInput.vue';
import mainButton from '../buttons/mainButton.vue';
import secondButton from '../buttons/secondButton.vue';
import { ref, onMounted } from "vue";
import { useRouter } from 'vue-router';
import { authStore } from '~/stores/authStore.ts';
import type { Customer } from '~/stores/authStore.ts';

interface ErrorMessage {
  username: string
  password: string
}

export default {
    components:{
        BaseInput,
        mainButton,
        secondButton
    },

    setup(){

        const router = useRouter();

        const auth = authStore();

        // State

        const payload = ref<Customer>({
            username:'',
            email: '',
            password:''
        })

        const errorMessage = ref<ErrorMessage>({
            username: '',
            password: ''
        }) 

        // Getters
        
        const validateForm = (): boolean => {
            // On réinitialise les messages d'erreur à chaque vérification
            errorMessage.value.username = ''
            errorMessage.value.password = ''
            
            let isValid = true

            if (!payload.value.username.trim()) {
                errorMessage.value.username = "Veuillez entrer un email ou un nom d'utilisateur."
                isValid = false
            } else if (payload.value.username.length < 3) {
                errorMessage.value.username = "L'identifiant doit contenir au moins 3 caractères."
                isValid = false
            }

            if (!payload.value.password) {
                errorMessage.value.password = "Veuillez entrer votre mot de passe."
                isValid = false
            }

            return isValid
        }

        // Actions 

        async function login(){
            if(!validateForm()) return
            const response = await auth.login(payload.value);

            if (response){
                router.push('/dashboard');
            } else{
                return;
            }
        }

        onMounted(()=>{
            auth.error = "";
        })

        return{ 
            router, 
            auth, 
            payload, 
            errorMessage, 
            login 
        }

    }

}
</script>

<style scoped>
.form-title{
    padding: 1rem;
    width: 100%;
    color: var(--primary-color);
    font-size: 1.6rem;
}

.info{
    color: var(--secondary-color);
}
</style>