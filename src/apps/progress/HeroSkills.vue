<script setup lang="ts">
import {computed} from 'vue'
import {kits,roster,skillSlots,type Id} from '../../modules/heroes'
import {portrait} from './album'
const props=defineProps<{hero:Id}>()
const info=computed(()=>roster[props.hero])
const kit=computed(()=>kits[info.value.name])
</script>
<template>
 <div class="skill-list">
  <div class="identity">
   <img :src="portrait(hero)" alt="">
   <div><strong>{{info.name}}</strong><div>{{kit[0]}} · {{['воин','страж'].includes(kit[0])?'передний':'задний'}} ряд</div></div>
  </div>
  <div v-for="(label,i) in skillSlots" :key="label" class="skill">
   <small>{{label}}</small>
   <div>{{kit[i+1]}}</div>
  </div>
 </div>
</template>
<style scoped>
.identity{display:flex;align-items:center;gap:14px;margin-bottom:12px;color:#c1d3ea}
.identity strong{font:700 21px Georgia,serif;color:#fff0ca}
.identity img{width:65px;height:80px;object-fit:cover;object-position:50% 23%;border:1px solid var(--accent);border-radius:10px}
.skill{border-top:1px solid #ffffff22;padding:10px 0;color:#e4ebf9}
.skill small{color:color-mix(in srgb,var(--accent) 52%,white);font-weight:700}
.skill:last-child{background:linear-gradient(100deg,#e8aa3c1c,transparent);border-color:#debe7b66;padding-left:10px}
.skill:last-child small{color:#ffdc8e}
</style>
