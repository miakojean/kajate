<template>
    <div class="main-wrapper">
        <RegistrationFormVue/>
        <FooterSection/>
    </div>
</template>

<script>
import LoginForm from '../../components/forms/loginForm.vue';
import RegistrationFormVue from '../../components/forms/registrationForm.vue.vue';
import FooterSection from '../../components/layout/footerSection.vue';
export default {
    components:{
        LoginForm,
        FooterSection,
        RegistrationFormVue
    }
}
</script>

<style scoped>

</style>