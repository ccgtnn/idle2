<script setup lang="ts">
import {ref} from 'vue'
defineProps<{draft:boolean}>()
defineEmits<{reload:[]}>()
const confirming=ref(false)
</script>
<template>
 <button v-if="!draft" @click="$emit('reload')">Загрузить актуальные записи</button>
 <button v-else-if="!confirming" @click="confirming=true">Отменить черновик и загрузить актуальные записи</button>
 <template v-else>
  <p>Несохранённые изменения будут потеряны. Сохранённые записи и награды останутся.</p>
  <button @click="confirming=false">Оставить черновик</button>
  <button @click="confirming=false;$emit('reload')">Удалить черновик и загрузить записи</button>
 </template>
</template>
<style scoped>
button{width:100%;padding:12px;margin-bottom:10px;background:var(--field);border:1px solid var(--line);border-radius:0}
button:active,button:focus-visible{background:var(--ink);color:var(--black)}
p{color:var(--dim)}
</style>
