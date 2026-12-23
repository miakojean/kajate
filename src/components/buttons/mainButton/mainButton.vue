<template>
    <button class="main-button">
        commencer
    </button>
</template>

<script>
export default {

}
</script>

<style scoped>
.main-button{
    width: 150px;
    background: var(--button-hover-color);
    color: var(--font-color-primary);
    border: none;
    border-radius: 0.2rem;
    padding: 0.8rem;
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;
    transition: 0.2s ease-in;
}

.main-button:hover{
    background: var(--active-color);
    transition: 0.3s ease-in;
    color: var(--font-color-tertiary);
}
</style>