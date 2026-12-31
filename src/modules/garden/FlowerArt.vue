<script setup lang="ts">
import {computed} from 'vue'
import {specie,tier} from './catalog'
const p=defineProps<{id:number,growth?:number}>()
const grade=computed(()=>tier(p.id))
const progress=computed(()=>Math.max(0,Math.min(1,p.growth??1)))
const scale=computed(()=>progress.value>=1?1:.23+progress.value*.67)
</script>
<template><span class="flower-art" :class="['species-'+specie(id),'grade-'+grade,{young:progress<1}]" :style="{'--grow-scale':scale}" aria-hidden="true"><i></i></span></template>
