<script setup lang="ts">
import {ref} from 'vue'
import {type Effect} from './motion'

import Icon from './Icon.vue'

let key=0
const effects=ref<(Effect & {key:number,end:number})[]>([])
function add(effect:Effect,tick:number){
 effects.value.push({...effect,key:key++,end:tick+11})
}
function expire(tick:number){
 if(effects.value.length&&effects.value[0].end<=tick)effects.value=effects.value.filter(f=>f.end>tick)
}
defineExpose({expire,add})
</script>
<template>
<div class="effects" aria-hidden="true">
 <div v-for="f in effects" :key="f.key" :class="f.kind" :style="{left:f.x+'%',top:f.y+'%','--dx':((f.kind==='coins'?12:50)-f.x)+'cqw','--dy':((f.kind==='coins'?4:15)-f.y)+'cqh'}">
  <template v-if="f.kind==='water'">
   <Icon :n="f.icon"/><span v-for="i in 7" :key="i" :style="{'--i':i}"/>
  </template>
  <template v-else-if="f.kind==='coins'">
   <span v-for="i in 5" :key="i" :style="{'--i':i}"><Icon :n="69"/></span>
  </template>
  <Icon v-else :n="f.icon"/>
 </div>
</div>
</template>
