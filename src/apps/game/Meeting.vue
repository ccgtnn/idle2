<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {greetings,words,terrace,type Answer} from '../../modules/bonds'
import {cel} from '../../modules/summon/art'
import {portrait} from '../progress/album'
import type {Progress} from '../progress/session'
const props=defineProps<{progress:Progress}>()
defineEmits<{close:[]}>()
const panel=ref<HTMLDialogElement>(),busy=ref(false),error=ref('')
const meeting=computed(()=>props.progress.current.value?.meeting)
const owned=computed(()=>!!props.progress.current.value?.party?.book.cel)
const personal=ref(!!meeting.value&&owned.value)
const view=computed(()=>meeting.value&&personal.value&&owned.value?terrace(meeting.value):undefined)
const prompt='Ой! Я чуть не задела тебя хвостом. Ты там цел? Погоди… Это ты сейчас крикнул «осторожно»? Или это у тебя на руке что-то сказало?'
const choices=computed<Answer[]>(()=>!meeting.value?['curious','lost']:view.value&&!meeting.value.invitation?['promise','free']:[])
onMounted(()=>panel.value?.showModal())
async function choose(answer:Answer){
 if(busy.value)return
 busy.value=true
 error.value=''
 try{await props.progress.answer(answer)}
 catch(e){error.value=e instanceof Error?e.message:'Не удалось сохранить ответ'}
 finally{busy.value=false}
}
</script>
<template>
 <dialog ref="panel" aria-labelledby="encounter-title" @cancel="busy&&$event.preventDefault()" @close="$emit('close')">
  <div class="portrait"><img :src="portrait('cel')??cel" style="object-position:50% 0" alt=""><div><small>{{view?'Терраса · Огни над рекой':'Поляна · Первая встреча'}}</small>
   <h2 id="encounter-title">Селестия</h2></div>
   <button class="close" :disabled="busy" aria-label="Закрыть встречу" @click="panel?.close()">×</button>
  </div>
  <template v-if="view&&meeting">
   <small>{{view.stage}} · {{view.mood}}</small>
   <p v-if="meeting.invitation" class="mine">{{words(meeting.invitation)}}</p>
   <p>{{view.text}}</p>
   <small v-if="meeting.invitation">{{meeting.invitation==='promise'?'Селестия запомнила твоё обещание.':'Вы оставили вечер свободным.'}} Время встречи пока не назначено.</small>
  </template>
  <template v-else>
   <p>{{prompt}}</p>
   <template v-if="meeting">
    <p class="mine">{{words(meeting.greeting)}}</p>
    <p>{{greetings[meeting.greeting].response}}</p>
    <small v-if="!owned">Для продолжения получи Селестию через призыв или сундук SSR.</small>
   </template>
  </template>
  <div class="actions">
   <button v-for="a in choices" :key="a" :disabled="busy" @click="choose(a)">{{words(a)}}</button>
   <button v-if="owned&&meeting" :disabled="busy" @click="personal=!personal">{{view?'Вспомнить знакомство':'Огни над рекой ›'}}</button>
   <button v-if="!choices.length" class="exit" :disabled="busy" @click="panel?.close()">На поляну</button>
  </div>
  <p v-if="error" role="alert">{{error}}</p>
 </dialog>
</template>
<style scoped>
dialog{position:fixed;inset:0;margin:auto auto max(12px,env(safe-area-inset-bottom));width:min(94vw,420px);max-width:94vw;max-height:90dvh;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;padding:15px;border:1px solid #cfa969;border-radius:22px;color:#fff3d7;background:radial-gradient(ellipse at left top,#245653,#112937 52%,#0b1929);box-shadow:0 10px 40px #031221ad;font:16px/1.42 system-ui;text-align:left}
dialog::backdrop{background:linear-gradient(#04122326,#041223bd)}
.portrait{display:flex;gap:10px;align-items:center;border-bottom:1px solid #ccae7355;padding-bottom:11px;margin-bottom:10px}
img{width:clamp(50px,16vw,74px);aspect-ratio:1;object-fit:cover;border-radius:50%;border:2px solid #d3b375}
small{display:block;color:#b4dcdb;font-size:13px}
h2{margin:2px 0 0;color:#ffe2a0;font:24px Georgia}
p{margin:12px 0}
.mine{border-left:2px solid #73cdbd;color:#aff2dc;padding-left:12px;margin-left:15px;font-style:italic}
.actions{display:grid;gap:8px;margin-top:15px}
button{touch-action:manipulation;min-height:46px;border-radius:12px;background:linear-gradient(#23505b,#123342);color:#ffe7ac;border:1px solid #ba9c65;padding:10px;font:600 15px/1.3 system-ui;white-space:normal}
button:active{background:#32605e}
.close,.exit{background:transparent;border-color:#a9c9c855;color:#d4e7e8}
.close{margin-left:auto;flex:none;border-radius:50%;width:44px;min-height:44px;font-size:23px;padding:0}
</style>
