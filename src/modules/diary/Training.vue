<script setup lang="ts">
import {exercises,type Training,type Exercise} from './training'
const props=defineProps<{value:Training}>()
const emit=defineEmits<{change:[training:Training]}>()
function set(key:Exercise,n:number){
 if(Number.isSafeInteger(n)&&n>=0)emit('change',{...props.value,[key]:n})
}
function input(key:Exercise,el:HTMLInputElement){
 if(/^\d*$/.test(el.value)&&Number.isSafeInteger(Number(el.value)))set(key,Number(el.value))
 else el.value=String(props.value[key])
}
</script>
<template>
<section aria-label="Тренировки">
 <label>Тренировки
  <span>Силовая <input type="checkbox" aria-label="Силовая" :checked="value.strength"
    @change="emit('change',{...value,strength:!value.strength})"></span>
 </label>
 <div v-for="(name,key) in exercises" :key="key">
  <label :for="key">{{name}}</label>
  <button :aria-label="'Убавить · '+name" :disabled="!value[key]" @click="set(key,value[key]-1)">−</button>
  <input :id="key" inputmode="numeric" :value="value[key]" @focus="($event.target as HTMLInputElement).select()"
   @input="input(key,$event.target as HTMLInputElement)" @blur="($event.target as HTMLInputElement).value=String(value[key])"
   @keydown.enter="($event.target as HTMLInputElement).blur()">
  <button :aria-label="'Добавить · '+name" @click="set(key,value[key]+1)">+</button>
 </div>
</section>
</template>
<style scoped>
section{border-top:1px solid var(--line);padding:0 4px 7px}
label,span,div{display:flex;align-items:center}
section>label{justify-content:space-between;font-weight:bold;font-size:clamp(16px,4.9vw,22px);min-height:46px}
span{font:15px monospace;gap:7px}
input[type=checkbox]{width:22px;height:22px;margin:0;accent-color:var(--ink)}
div{gap:3px}
div label{flex:1;font-size:clamp(14px,4vw,18px)}
button,input{padding:0;text-align:center;background:none;color:inherit;border:0;border-radius:0;font:inherit;width:44px}
button{font-size:23px}
button:active{background:var(--ink);color:var(--black)}
button:disabled{opacity:.38}
input[inputmode]{width:clamp(54px,16vw,90px);font-weight:bold;background:#72ff8014;border-bottom:1px solid var(--line);min-height:36px}
</style>
