<template>
  <div class="input-wrapper">
    <label :for="label">{{ label }}</label>
    <input
      :id="label"
      :type="type"
      :placeholder="placeholder"
      :value="modelValue"
      @input="$emit('update:modelValue', $event.target.value)"
    />
    <p v-if="errorMessage" class="error-message">{{ errorMessage }}</p>
  </div>
</template>

<script>
export default {
  props: {
    label: {
      type: String,
      default: 'Email/username/entreprise',
    },
    placeholder: {
      type: String,
      default: 'Caladriusllc@gmail.com/Caladrius',
    },
    type: {
      type: String,
      default: 'text',
    },
    modelValue: {
      type: String,
      default: '',
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  emits: ['update:modelValue'],
};
</script>

<style scoped>
.input-wrapper {
  width: 100%;
  max-width: 500px;
  background: var(--modal-background-color);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

label {
  color: var(--font-color-primary);
  font-size: var(--font-size-p);
}

input {
  padding: 0.8rem;
  background: var(--modal-background-second-color);
  border-radius: 0.4rem;
  outline: none;
  color: var(--font-color-primary);
}

input:focus,
input:not(:placeholder-shown) {
  transition: ease-in-out 0.3s;
  background: var(--active-color);
}

input::placeholder {
  color: var(--gray-color);
}

.error-message {
  color: #ef4444;
  font-size: 0.85rem;
}
</style>