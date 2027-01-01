<template>
  <header class="page-header">
    <div class="left-side w-1/2 flex gap-1.5">
        <h2>{{ title }}</h2>
        <BaseSelect :selectOptions="fiscalStore.fiscalYears"/>
    </div>
    <div class="left-side w-1/2 flex items-center justify-end">
        <DropDownButton/>
    </div>
  </header>
</template>

<script>
import BaseSelect from '../inputs/BaseSelect.vue';
import DropDownButton from '../buttons/dropDownButton.vue';
import { useFiscalYearStore } from '../../stores/fiscalStore';
export default {
    components:{
        BaseSelect,
        DropDownButton
    },
    props:{
        title:{
            type:String,
            default:"Plan comptable"
        }
    },
    setup(){
        const fiscalStore = useFiscalYearStore();

        return {
            fiscalStore,
        }
    }
}
</script>

<style scoped>

.page-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-shrink: 0;
  background-color: var(--background-color);
  padding: 0.65rem 1.25rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

h2 {
  font-size: var(--font-size-h3, 1.4rem);
  font-weight: 600;
  color: var(--font-color-secondary, #f6f6f6);
}
</style>