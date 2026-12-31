<script setup lang="ts">
import {computed} from 'vue'
import {art,plantArt} from './assets'
import type {Plant} from './state'
import {crownOf,crowns} from './care/crowns'
const props=defineProps<{plant?:Plant,fallback?:number,preview?:number}>()
const branch=computed(()=>props.preview??(props.plant?crownOf(props.plant):0))
</script>
<template>
 <img :key="branch" :src="plant?plantArt(plant):art('plant',fallback??1)" alt=""
  :data-crown="branch||undefined" :title="crowns[branch]||undefined">
</template>
<style scoped>
img[data-crown]{
 background-image:url('../../../../art/garden/magic/crowns.webp');
 background-repeat:no-repeat;background-size:300% 100%;background-position:left center;
 object-fit:contain;object-position:center bottom;padding:0 6px 3px;
}
img[data-crown="2"]{background-position:center}
img[data-crown="3"]{background-position:right center}
img.organism[data-crown]{padding:0 1.7cqw .5cqw}
img.ally[data-crown]{padding:0 3% 1%}
</style>
