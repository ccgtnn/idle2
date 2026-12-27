<script setup lang="ts">
import {cycle,starvation,kinds,helpers,type Farm} from './index'
import {sec,pos} from './layout'
import Icon from './Icon.vue'
defineProps<{s:Farm,tick:number}>()
</script>
<template>
<div v-for="a in s.animals" :key="'animal'+a.id" class="obj animal" :class="a.mood" :style="[pos(a.x,a.y,(a.cow?24:17.6)-Math.max(0,s.animals.length-3)*1.2),{zIndex:Math.round(a.y*10)}]">
 <Icon :n="a.frame" :style="{transform:'scaleX('+a.dir+')'}"/>
 <small v-if="a.mood==='flee'" class="alarm">!</small>
 <small v-else-if="a.satiety" class="fed">
  <Icon :n="a.cow?19:9"/>{{sec((a.satiety-1)%cycle(a.cow)+1)}}
  <em :style="{width:(a.satiety*50/cycle(a.cow))+'%'}"/>
 </small>
 <small v-else-if="!a.food||s.campaign" class="hungry" :class="{alarm:s.campaign&&a.hunger>=starvation-150}">
  <Icon :n="8"/>{{s.campaign?sec(starvation-a.hunger):''}}
 </small>
</div>
<template v-for="k in kinds" :key="k">
 <div v-if="s.pets[k]" class="obj pet" :class="k" :aria-label="helpers[k].name" role="img" :style="pos(s.pets[k]!.x,s.pets[k]!.y,k==='cat'?16:18)">
  <Icon :n="s.pets[k]!.frame" :style="{transform:'scaleX('+s.pets[k]!.dir+')'}"/>
  <small v-if="s.pets[k]!.badge!=null">+<Icon :n="s.pets[k]!.badge!"/></small>
 </div>
</template>
</template>
