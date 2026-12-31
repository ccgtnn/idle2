<script setup lang="ts">
import {eye} from './secrets'
import {setReserve} from './harvest'
import type {Grove} from './state'
import type {Action} from './useGrove'
const props=defineProps<{s:Grove,i:number,act:Action}>()
function toggle(){
 const {s,i,act}=props
 const on=!s.beds[i]?.reserve
 act(()=>setReserve(s,i,on),on?'Запас для всплеска включён.':'Общий сбор заберёт весь урожай.')
}
</script>
<template>
 <button v-if="s.beds[i]?.gift===1" type="button" class="keep-crop" :aria-pressed="!!s.beds[i]?.reserve" :aria-label="'Запас для всплеска '+(i+1)" @click="toggle">
  <span aria-hidden="true"></span>Оставлять 2 при общем сборе
 </button>
 <small v-else>Живой источник уже защищён от общего сбора.</small>
 <small v-if="s.beds[i]?.reserve&&s.beds[i]?.mutation===eye">Пока действует обычный полив, общий сбор пропустит Око, чтобы сберечь заряды.</small>
</template>
<style scoped>
.keep-crop{display:flex;align-items:center;gap:8px;min-height:40px;text-align:left;font-size:13px;color:#ece6cf;background:none;padding:4px 0;width:100%}
.keep-crop span{border-radius:16px;padding:3px;width:33px;background:#0f2826;box-shadow:inset 0 0 0 1px #c8be9655;flex:none}
.keep-crop span:before{content:'';display:block;background:#9fae9e;width:13px;height:13px;border-radius:50%}
.keep-crop[aria-pressed=true] span{background:#edcb84}
.keep-crop[aria-pressed=true] span:before{background:#224738;transform:translateX(14px)}
</style>
