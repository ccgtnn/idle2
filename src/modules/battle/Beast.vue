<script setup lang="ts">
defineProps<{id:number}>()
</script>
<template>
  <span class="beast" aria-hidden="true"
    :style="{backgroundPosition:((id-70)%3)*50+'% '+(id<73?0:100)+'%'}"/>
</template>
<style scoped>
.beast{display:block;width:100%;height:100%;border-radius:50%;background-image:url('../../../art/battle/wardens.webp?inline');background-size:300% 200%}
</style>
