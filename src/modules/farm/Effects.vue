<script setup lang="ts">
import {ref} from 'vue'
import {changes,snapshot,type Effect} from './motion'
import type {Farm} from './pasture'
import Icon from './Icon.vue'
const props=defineProps<{farm:Farm}>()
let key=0
const effects=ref<(Effect & {key:number,end:number})[]>([])
function add(effect:Effect){
 effects.value.push({...effect,key:key++,end:props.farm.tick+11})
}
function perform(action:()=>string){
 const s=props.farm
 const before=snapshot(s)
 const result=action()
 if(effects.value.length)effects.value=effects.value.filter(f=>f.end>s.tick)
 for(const effect of changes(before,s))add(effect)
 return result
}
defineExpose({perform,add})
</script>
<template>
<div class="effects" aria-hidden="true">
 <div v-for="f in effects" :key="f.key" :class="f.kind" :style="{left:f.x+'%',top:f.y+'%','--dx':((f.kind==='coins'?12:50)-f.x)+'cqw','--dy':((f.kind==='coins'?4:15)-f.y)+'cqh'}">
  <template v-if="f.kind==='water'">
   <Icon :n="13"/><span v-for="i in 7" :key="i" :style="{'--i':i}"/>
  </template>
  <Icon v-else :n="f.icon"/>
 </div>
</div>
</template>
