<template>
  <div class="input-wrapper">
    <label :for="label">{{ label }}</label>
    <input :type="type" :placeholder=placeholder :id="label">
  </div>
</template>

<script>
export default {
    props:{
        label:{
            type:String,
            default: "Email/username/entreprise"
        },
        placeholder:{
            type:String,
            default:'Caladriusllc@gmail.com/Caladrius'
        },
        type:{
            type:String,
            default:'text'
        }
    }
}
</script>

<style scoped>
.input-wrapper{
    width: 100%;
    max-width: 500px;
    background: var(--background-color);
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

label{
    color: var(--font-color-primary);
    font-size: var(--font-size-p);
}

input{
    padding: 0.8rem;
    background: var(--modal-background-second-color);
    border-radius: 0.4rem;
    outline: none;
    color: var(--font-color-primary);
}

input:focus, input:not(:placeholder-shown){
    transition: ease-in-out 0.3s;
    background: var(--active-color);
}

input::placeholder{
    color: var(--gray-color);
}
</style>
