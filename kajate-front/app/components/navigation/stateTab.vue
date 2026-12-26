<template>
    <div class="table-toolbar">
        <div class="filter-tabs">
            <button
                type="button"
                class="filter-tab"
                :class="{ active: typeFilter === 'ALL' }"
                @click="selectFilter('ALL')"
            >
                Ajouter manuellement
            </button>
            <button
                type="button"
                class="filter-tab"
                :class="{ active: typeFilter === 'COMPANY' }"
                @click="selectFilter('COMPANY')"
            >
                Import un fichier Excel
            </button>
        </div>
    </div>
</template>

<script lang="ts">
import { ref, onMounted } from 'vue';
export default {
    name: 'DebtorFilterToolbar',
    emits: ['filter-change'],
    
    setup(props, {emit}){
        const typeFilter = ref<string>('ALL')

        const selectFilter = (state:string)=>{
            if (typeFilter.value ==='ALL'){
                typeFilter.value = 'COMPANY';
                emit('filter-change')
            } else{
                typeFilter.value = 'ALL';
                emit('filter-change');
            }
        }

        onMounted(()=>{
            typeFilter.value = 'ALL'
        })

        return{
            typeFilter,
            selectFilter
        }
    }
};
</script>

<style scoped>
/* Toolbar & Filtres */
.table-toolbar {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem;
}

.filter-tabs {
    width: 100%;
    display: flex;
    justify-content: space-around;
    gap: 0.35rem;
    background: #f1f5f9;
    border-radius: 0.55rem;
    padding: 0.5rem;
}

.filter-tab {
    width: 50%;
    padding: 0.4rem 0.8rem;
    font-size: 0.82rem;
    font-weight: 500;
    color: #475569;
    background: transparent;
    border: none;
    border-radius: 0.4rem;
    cursor: pointer;
    transition: all 0.2s ease;
}

.filter-tab.active {
    background: var(--primary-color);
    color: #ffffff;
}
</style>