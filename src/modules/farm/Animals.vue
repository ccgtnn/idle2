<script setup lang="ts">
import {breeds} from './breed-catalog'
import {starvation,interval,mealCapacity,kinds,helpers,type Farm} from './index'
import {sec,moving} from './layout'
import Icon from './Icon.vue'
defineProps<{s:Farm,tick:number}>()
</script>
<template>
<div v-for="a in s.animals" :key="'animal'+a.id" class="obj animal" :class="a.mood" :style="[moving(a.x,a.y,(a.cow?24:17.6)-Math.max(0,s.animals.length-3)*1.2),{zIndex:Math.round(a.y)}]">
 <Icon :n="a.frame" :breed="a.breed" :style="{transform:'scaleX('+a.dir+')'}"/>
 <small v-if="a.mood==='flee'" class="alarm">!</small>
 <small v-else-if="a.mood==='eat'" class="fed joy">♥</small>
 <small v-else-if="a.satiety&&(a.satiety-1)%interval(a)<20" class="fed">
  <Icon :n="a.satiety<=interval(a)&&a.breed?breeds[a.breed].icon:a.cow?19:9"/>{{sec((a.satiety-1)%interval(a)+1)}}
  <em :style="{transform:'scaleX('+(a.satiety/(mealCapacity(a)))+')'}"/>
 </small>
 <small v-else-if="!a.satiety&&((!a.food&&a.hunger>30)||(s.campaign&&a.hunger>=starvation-150))" class="hungry" :class="{alarm:s.campaign&&a.hunger>=starvation-150}">
  <Icon :n="8"/>{{s.campaign&&a.hunger>=starvation-150?sec(starvation-a.hunger):''}}
 </small>
</div>
<template v-for="k in kinds" :key="k">
 <div v-if="s.pets[k]" class="obj pet" :class="k" :aria-label="helpers[k].name" role="img" :style="moving(s.pets[k]!.x,s.pets[k]!.y,k==='cat'?16:18)">
  <Icon :n="s.pets[k]!.frame" :style="{transform:'scaleX('+s.pets[k]!.dir+')'}"/>
  <small v-if="s.pets[k]!.badge!=null">+<Icon :n="s.pets[k]!.badge!"/></small>
 </div>
</template>
</template>
