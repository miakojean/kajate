<template>
  <div class="main-wrapper">
    <IndexModale @finish="goToAuth()"/>
    <FooterSection/>
  </div>  
</template>

<script lang="ts">
import { ref } from 'vue';
import IndexModale from '../components/modales/indexModale.vue';
import FooterSection from '../components/layout/footerSection.vue';
import { useRouter } from 'vue-router';

export default {

    components:{
        IndexModale,
        FooterSection
    },
    setup(){

        const router = useRouter()

        function goToAuth(){
            router.push("/auth/login")
        }

        return {
            goToAuth
        }
    }

}
</script>

<style scoped>
.main-wrapper{
  background: var(--background-color);
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 1rem;
}

.main-wrapper h4{
  color: var(--font-color-primary);
  font-weight: 400;
  font-size: var(--font-size-h4);
}

h4 span{
  font-size: 1rem;
  color: var(--font-color-tertiary);
}
</style>