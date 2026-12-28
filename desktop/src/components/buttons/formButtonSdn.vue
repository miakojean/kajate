<template>
    <button class="main-button" type="submit">
        <div v-if="!isLoading" class="flex gap-4">
            <span>{{ label }}</span>
            <svg v-if="!isIcon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
            </svg>
        </div>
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
        },
        isIcon: {
            type: Boolean,
            deafult: true
        }
    }
}
</script>

<style scoped>
.main-button{
    width: 100%;
    max-width: 500px;
    background: var(--steel-blue);
    color: var(--font-color-tertiary);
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
    background: var(--baltic-blue);
    transition: 0.3s ease-in;
    color: var(--font-color-tertiary);
}

.main-button span{
    font-size: 0.95rem;
}
</style>
