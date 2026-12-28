<template>
    <button class="main-button" type="submit">
        <span v-if="!isLoading">{{ label }}</span>
        <span class="loading loading-spinner loading-sm" v-else></span>
    </button>
</template>

<script>
export default {
    props:{
        label:{
            type:String,
            default: "connexion"
        },
        isLoading:{
            type:Boolean,
            deafult: false
        }
    }
}
</script>

<style scoped>
.main-button{
    width: 100%;
    max-width: 500px;
    background: var(--font-color-secondary);
    color: var(--font-color-primary--active-color);
    border: none;
    border-radius: 0.3rem;
    padding: 0.7rem;
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;
    transition: 0.2s ease-in;
}

.main-button:hover{
    background: var(--font-color-primary);
    transition: 0.3s ease-in;
    color: var(--font-color-primary--active-color);
}

.main-button span{
    font-size: 0.95rem;
}
</style>