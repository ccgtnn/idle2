<script setup lang="ts">
import {computed,ref} from 'vue'
const props=defineProps<{caption:string,date:string}>()
const value=defineModel<string>({required:true})
const popup=ref<HTMLDialogElement>()
const digits=ref('')
const cursor=ref(0)
const display=computed(()=>digits.value.padEnd(4,'_'))
function open(){
 digits.value=value.value.replace(':','')
 cursor.value=0
 popup.value?.showModal()
}
function allowed(n:number){
 const i=cursor.value
 return i===0?n<=2:i===1?digits.value[0]!=='2'||n<=3:i===2?n<=5:i===3
}
function type(n:number){
 if(!allowed(n))return
 digits.value=digits.value.slice(0,cursor.value)+n
 cursor.value++
}
function erase(){
 digits.value=digits.value.slice(0,-1)
 cursor.value=digits.value.length
}
function confirm(){
 if(digits.value.length!==4)return
 value.value=digits.value.slice(0,2)+':'+digits.value.slice(2)
 popup.value?.close()
}
function key(e:KeyboardEvent){
 if(/^\d$/.test(e.key)){e.preventDefault();type(Number(e.key))}
 else if(e.key==='Backspace'){e.preventDefault();erase()}
}
</script>
<template>
 <div class="time">
  <button class="field" type="button" :aria-label="caption" aria-haspopup="dialog" @click="open">
   <span>{{caption}} · {{date}}</span><b>{{value}}</b><i>›</i>
  </button>
  <dialog ref="popup" :aria-label="caption" @click.self="popup?.close()" @keydown="key">
   <section>
    <header>{{caption}} <span>24 ч</span></header>
    <div class="digits" aria-live="polite">
     <template v-for="(digit,i) in display" :key="i"><span v-if="i===2">:</span><b :class="{cursor:i===cursor}">{{digit}}</b></template>
    </div>
    <div class="pad">
     <button v-for="n in 9" :key="n" type="button" :disabled="!allowed(n)" @click="type(n)">{{n}}</button>
     <button type="button" aria-label="Очистить" @click="digits='';cursor=0">C</button>
     <button type="button" :disabled="!allowed(0)" @click="type(0)">0</button>
     <button type="button" aria-label="Стереть" @click="erase">⌫</button>
    </div>
    <footer><button type="button" @click="popup?.close()">Отмена</button>
     <button type="button" class="apply" :disabled="digits.length!==4" @click="confirm">Готово</button></footer>
   </section>
  </dialog>
 </div>
</template>
<style scoped>
button{font:inherit;color:var(--ink);background:var(--field);border:1px solid var(--line);border-radius:0;min-height:46px}
.field{display:flex;width:100%;gap:8px;align-items:center;margin:12px 0;text-align:left;font-size:14px}
.field b{margin-left:auto;font-size:21px}
i{font:24px monospace}
dialog{margin:auto;padding:0;width:min(88vw,332px);max-height:94dvh;color:var(--ink);border:1px solid;background:var(--black);box-shadow:0 0 24px #5cfa8326}
dialog::backdrop{background:#000c}
section{padding:16px;background:repeating-linear-gradient(#66ff7109 0 1px,transparent 1px 3px)}
header{text-transform:uppercase;letter-spacing:2px;border-bottom:1px solid var(--line);padding-bottom:10px}
.digits{display:flex;justify-content:center;align-items:center;font-size:36px;margin:14px 0;gap:4px}
.digits b{padding:2px 5px}
.pad{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font-size:22px}
footer{display:flex;background:none;padding:12px 0 0;font-size:16px}
footer button{flex:1}
button:disabled{opacity:.3}
.apply:enabled,.cursor,button:enabled:active{color:var(--black);background:var(--ink);text-shadow:none}
</style>
