<script setup lang="ts">
import Facade from './Facade.vue'
import {type Site} from './catalog'
import {visualTier} from './progression'
import {nextJob} from './economy'
import {activity,cartPosition} from './motion'
import type {Farm} from './farm-state'
defineProps<{site:Site,farm:Farm}>()
</script>
<template>
<div class="workshop" :class="[site,{working:activity(farm,site)>0}]" aria-hidden="true">
 <template v-if="site==='cart'&&farm.trip">
  <div class="vacant" />
  <div class="wagon" :style="{transform:'translateX('+cartPosition(farm.trip,farm.tripTotal)+'%)'}">
   <Facade :site="site" :level="visualTier(farm.levels[site])"/>
  </div>
 </template>
 <Facade v-else :site="site" :level="visualTier(farm.levels[site])" :working="activity(farm,site)>0" :fast="(nextJob(farm,'mill')?.duration??100)<40"/>
</div>
</template>
