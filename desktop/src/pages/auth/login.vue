<template>
    <div class="main-wrapper">
        <LoginForm/>
        <FooterSection/>
    </div>
</template>

<script>
import LoginForm from '../../components/forms/loginForm.vue';
import FooterSection from '../../components/layout/footerSection.vue';
export default {
    components:{
        LoginForm,
        FooterSection
    }
}
</script>

<style scoped>

</style>