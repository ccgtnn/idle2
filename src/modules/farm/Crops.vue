<script setup lang="ts">
import type {Farm} from './index'
import {sec,pos} from './layout'
import Icon from './Icon.vue'
defineProps<{s:Farm}>()
function growth(ready:number,grow:number,tick:number){
 const p=Math.min(1,Math.max(0,1-(ready-tick)/grow))
 return {scale:.26+.74*p,filter:'hue-rotate('+55*(1-p)+'deg)'}
}
</script>
<template>
<div v-for="(g,i) in s.grass" :key="g.id" v-memo="[g.id,g.x,g.y,i<6]" class="obj sprout" :class="{sway:i<6}" :style="pos(g.x,g.y,18)"><Icon :n="72"/></div>
<div v-for="w in s.wheat" :key="w.id" class="obj crop" :style="pos(w.x,w.y,13)"><Icon :n="22" :style="growth(w.ready,w.grow,s.tick)"/><small>{{sec(w.ready-s.tick)}}</small></div>
</template>
