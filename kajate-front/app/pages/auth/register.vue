<template>
  <div class="main-layout">
    <div class="form-wrapper">
      <registrationForm/>
    </div>
  </div>
</template>

<script>
import registrationForm from '~/components/forms/registrationForm.vue';
export default {
  components:{
    registrationForm
  }
}
</script>

<style scoped>
.form-wrapper{
  max-width: 500px;
  width: 100%;
}
</style>