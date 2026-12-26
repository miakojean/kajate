<template>
    <Teleport to="body">
        <footer class="w-full flex items-center justify-center gap-4">
            <div class="slug w-full flex justify-around items-center">
                <p>KAJATE</p>
                <p>Provided by Caladrius</p>
            </div>
        </footer>
    </Teleport>
</template>
<script>
export default {

}
</script>

<style scoped>
footer{
    position: absolute;
    bottom: 0;
    color: var(--font-color-primary);
}

.slug{
    padding: 0.5rem;
}

.slug p{
    color: var(--font-color-primary);
}

</style>