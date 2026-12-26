<template>
    <section class="main__section">
        <!-- Content for the index section goes here -->
        <div class="first__content flex flex-col gap-8">
            <div class="title__section">
                <h2>{{ title }}</h2>
            </div>
            <div class="cards__section">
                <p>Bienvenu {{ auth.user?.email }}</p>
            </div>
            <div class="last__operations flex flex-col gap-8">
                <!-- Placeholder for last operations content -->
                <div class="title__section">
                    <h2>Une idée sur vos chiffres</h2>
                </div>

            </div>
        </div>

    </section>
</template>

<script lang="ts">
import { ref, onMounted } from 'vue';
import { authStore } from '#imports';

import AddObjectModale from '../modales/AddObjectModale.vue';

export default {
    name: "MainSectionProperty",
    props: {
        title: {
            type: String,
            required: false,
            default: "Résumé de mes comptes"
        }
    },
    components: {
        AddObjectModale
    },
    setup(){

        const auth = authStore();

        // State
        
        const isModaleOpen = ref<Boolean>(false)

        onMounted(() => {

        })

        return {
            auth,
            isModaleOpen,
        }
    }
}
</script>

<style scoped>
.main__section{
    width: 100%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: normal;
    
}

.first__content h2{
    font-size: large;
    font-weight: 700;
    color: var(--primary-color);
}

.cards__section{
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 1rem;
    background: var(--card-background);
    padding: 1rem;
    border-radius: 0.5rem;
}
</style>