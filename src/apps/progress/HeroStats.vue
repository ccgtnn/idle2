<script setup lang="ts">
import {computed} from 'vue'
import {equipped,statNames,stats,start,type Id,type Progress} from '../../modules/heroes'
import type {Game} from './settle'
const props=defineProps<{game:Game,hero:Id,next?:Progress}>()
const gear=computed(()=>equipped(props.game.forge?.items,props.hero))
const current=computed(()=>stats(props.hero,props.game.party?.book[props.hero]??start(),gear.value))
const future=computed(()=>props.next&&stats(props.hero,props.next,gear.value))
</script>
<template>
 <dl class="parameters">
  <div v-for="(n,i) in current" :key="i">
   <dt>{{statNames[i]}} <small v-if="gear?.[i]" title="Бонус экипировки">+{{gear[i]/10}}%</small></dt>
   <dd>{{n.toLocaleString('ru')}} <em v-if="future&&future[i]!==n">→ {{future[i].toLocaleString('ru')}}</em></dd>
  </div>
 </dl>
</template>
<style scoped>
.parameters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;margin:10px 0;padding:1px;background:#51688c69;border-radius:10px;overflow:hidden;text-align:center}
.parameters div{background:#0b1a30ed;padding:6px 2px}
dt{font-size:13px;color:#c0d0e4}
dd{margin:0;color:#fff6da;font-weight:700}
em,small{font-style:normal;color:#91ebc8}
small{font-weight:600;font-size:12px}
@media(max-width:360px){dt,small{font-size:11px;letter-spacing:normal}}
</style>
