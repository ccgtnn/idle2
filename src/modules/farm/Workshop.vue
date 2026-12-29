<script setup lang="ts">
import {type Site,buildings,products} from './catalog'
import {activity} from './motion'
import type {Farm} from './pasture'
import Icon from './Icon.vue'
defineProps<{site:Site,farm:Farm}>()
</script>
<template>
<div class="workshop" :class="[site,{working:activity(farm,site)>0}]" aria-hidden="true">
 <template v-if="site==='cart'&&farm.trip">
  <div class="route"><Icon :n="14"/></div>
  <div class="wagon"><Icon :n="14"/></div>
 </template>
 <Icon v-else-if="site==='mill'||site==='dairy'" :n="buildings[site][1]"/>
 <div v-if="site==='mill'" class="rotor" :style="{animationDuration:farm.jobs.mill?.duration && farm.jobs.mill.duration<40?'1.2s':'2.3s'}"><Icon :n="62"/></div>
 <template v-if="activity(farm,site)">
  <div v-if="site==='oven'" class="fire"/>
  <div v-if="site==='oven'||site==='dairy'" class="steam"><span/><span/><span/></div>
  <div v-if="site==='well'" class="spring"><span/><span/><span/></div>
  <div v-if="farm.jobs[site]" class="output"><Icon :n="products[farm.jobs[site]!.output][2]"/></div>
  <div class="progress"><span :style="{transform:'scaleX('+(1-activity(farm,site))+')'}"/></div>
 </template>
</div>
</template>
