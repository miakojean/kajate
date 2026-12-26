<template>
  <div class="main-layout">
    <div class="form-wrapper">
      <loginForm/>
    </div>
  </div>
</template>

<script>
import loginForm from '~/components/forms/loginForm.vue';
export default {
  components:{
    loginForm
  }
}
</script>

<style scoped>
.form-wrapper{
  max-width: 500px;
  width: 100%;
}
</style>