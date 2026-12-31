<script setup lang="ts">
import {decorSlots,decorOffset,ornaments} from './catalog'
defineProps<{decor:(number|null)[],selected:number|null,moving:number|null,show:boolean,choice:number|null,view:boolean}>()
const emit=defineEmits<{select:[i:number]}>()
</script>
<template>
 <div class="decor-zones" aria-label="Декор на аллее">
  <template v-for="(d,i) in decorSlots" :key="d.name">
   <button v-if="decor[i]!==null||(!view&&show&&(choice===null||choice===d.decor))"
    class="decor-pad" :class="['pad-'+d.decor,{empty:decor[i]===null,active:selected===i+decorOffset,moving:moving===i+decorOffset}]"
    :style="{left:d.x+'%',top:d.y+'%'}" :disabled="view"
    :aria-label="decor[i]===null?'Площадка · '+d.name:ornaments[decor[i]!].name+' · '+d.name"
    @click="emit('select',i+decorOffset)">
    <span v-if="decor[i]!==null" class="decor-art" :class="'decor-'+decor[i]"></span>
    <span v-else class="decor-mark" aria-hidden="true">+</span>
   </button>
  </template>
 </div>
</template>
