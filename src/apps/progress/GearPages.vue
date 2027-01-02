<script lang="ts">
export const pageSize=15
</script>
<script setup lang="ts">
import {computed} from 'vue'
const props=defineProps<{total:number,page:number,label:string,busy?:boolean}>()
const emit=defineEmits<{turn:[page:number]}>()
const pages=computed(()=>Math.ceil(props.total/pageSize))
</script>
<template>
 <nav v-if="pages>1" class="pages" :aria-label="'Страницы · '+label">
  <button aria-label="Предыдущая страница" :disabled="busy||page===0" @click="emit('turn',page-1)">‹</button>
  <select :aria-label="label" :disabled="busy" :value="page" @change="emit('turn',Number(($event.target as HTMLSelectElement).value))">
   <option v-for="n in pages" :key="n" :value="n-1">{{(n-1)*pageSize+1}}–{{Math.min(n*pageSize,total)}} из {{total}}</option>
  </select>
  <button aria-label="Следующая страница" :disabled="busy||page+1>=pages" @click="emit('turn',page+1)">›</button>
 </nav>
</template>
<style scoped>
.pages{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:6px;background:#142b42;padding:4px 0}
.pages select,.pages button{background:#163547;color:#ffe7b4;border:1px solid #78939288;border-radius:9px;min-height:44px}
.pages select{min-width:0;text-align:center;font:600 13px system-ui}
.pages button{font-size:24px;line-height:1}
.pages button:disabled{opacity:.53}
</style>
