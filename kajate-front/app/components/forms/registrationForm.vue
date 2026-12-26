<template>
    <form action="" @submit.prevent="register">

        <div class="form-title">
            <h3>Inscription</h3>
        </div>

        <BaseInput v-model="payload.username" :errorMessage="errorMessage.username"/>
        <BaseInput v-model="payload.email" label="email" placeholder="Email entreprise"/>
        <BaseInput v-model="payload.password" label="mot de passe" placeholder="Mot de passe" type="password"/>

        <mainButton :isLoading="auth.isLoading"/>

        <p>{{ auth.error }}</p>

        <div class="divider"></div>

        <p class="info">j'ai déja un compte?</p>
        
        <secondButton type="button" @click="router.push('/auth/login')"/>

    </form>
</template>

<script lang="ts">
import BaseInput from '../inputs/BaseInput.vue';
import mainButton from '../buttons/mainButton.vue';
import secondButton from '../buttons/secondButton.vue';
import { ref,  onMounted, onUnmounted } from "vue";
import { useRouter } from 'vue-router';
import { authStore } from '~/stores/authStore.ts';
import type { Customer } from '~/stores/authStore.ts';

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

        const errorMessage = ref({
            email: "",
            username:"",
            password:""
        })

        const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

        function isFormValid () {
            // On réinitialise les erreurs à chaque tentative
            errorMessage.value.email = "";
            errorMessage.value.username = "";
            errorMessage.value.password = "";

            let isValid = true; // On part du principe que tout est valide

            if (payload.value.email.trim() === "" || !emailRegex.test(payload.value.email)) {
                errorMessage.value.email = "Entrez un email ou fournissez un email correct";
                isValid = false;
            }

            if (payload.value.username.trim() === "") {
                errorMessage.value.username = "Entrez un nom d'utilisateur";
                isValid = false;
            }

            if (payload.value.password.trim() === "") {
                errorMessage.value.password = "Renseignez un mot de passe";
                isValid = false;
            }

            return isValid; // On retourne le vrai résultat
        }

        // Actions 

        async function register(){
            if(!isFormValid()) return
            const response = await auth.Registration(payload.value)
            if(!response){
                return;
            }
            router.push("/auth/verifyemail")
        }

        onMounted(()=>{
            auth.error = "";
        })

        onUnmounted(()=>{
            
        })


        return{ 
            router, 
            errorMessage, 
            emailRegex, 
            auth, 
            isFormValid, 
            payload, 
            register 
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