<script setup lang="ts">
import {backpack} from '../art'
import {computed,ref,watch,onUnmounted} from 'vue'
import type {Progress} from './session'
import {credit,catalog,type Wallet} from '../../modules/inventory/wallet'
import {clock,calendarDate} from '../../core/time'
import Loot from './Loot.vue'
const props=defineProps<{progress:Progress,inside:boolean}>()
const {current,reward,warning}=props.progress
const names={sleep:'Сон',excellent:'Отличный сон',task:'Дело',strength:'Силовая',pushups:'Отжимания',squats:'Приседания',abs:'Пресс'}
const panel=ref<HTMLDialogElement>()
defineExpose({open:()=>panel.value?.showModal()})
const total=computed(()=>reward.value.reduce<Wallet>((sum,r)=>credit(sum,r.amounts),{}))
const prizes=computed(()=>reward.value.flatMap(r=>r.rolls).filter(id=>id!==null).map(id=>catalog[id][0]).slice(0,3).join(' · '))
let timer:ReturnType<typeof setTimeout>
watch(reward,rows=>{
 clearTimeout(timer)
 if(rows.length)timer=setTimeout(()=>{reward.value=[]},3200)
})
onUnmounted(()=>clearTimeout(timer))
</script>
<template>
 <button v-if="!inside" class="stock" @click="panel?.showModal()" aria-label="Запасы">
  <img :src="backpack" alt="">Запасы
 </button>
 <Transition name="rise">
  <div v-if="reward.length" role="status" class="award">
   <strong>✦ Награда получена ✦</strong>
   <Loot :items="total"/>
   <div v-if="prizes" class="bonus">{{prizes}}</div>
  </div>
 </Transition>
 <dialog ref="panel" aria-label="Запасы">
  <header><h2>Запасы</h2><button @click="panel?.close()" aria-label="Закрыть">✕</button></header>
  <p v-if="warning" role="alert">{{warning}}</p>
  <template v-if="current">
   <Loot :items="current.wallet" labels/>
   <p v-if="!current.recent.length&&!Object.values(current.wallet).some(Boolean)&&!current.house">Запишите сон, тренировку или выполненное дело в Pip-Boy. Награда появится здесь.</p>
   <h3 v-else-if="current.recent.length">Поступления Pip-Boy</h3>
   <article v-for="r in current.recent" :key="r.operation+r.key">
    <div>{{names[r.kind]}} {{r.kind==='task'?'★'.repeat(r.units):r.units>1?'× '+(r.units-r.from):''}}</div>
    <p>{{calendarDate(r.at)}} · {{clock(r.at)}} Екб · Глава {{r.chapter}}</p>
    <Loot :items="r.amounts"/>
    <p v-if="r.rolls.length">Дополнительных призов · {{r.rolls.filter(Boolean).length}} из {{r.rolls.length}}</p>
   </article>
   <slot/>
  </template>
 </dialog>
</template>
<style scoped>
.stock{position:absolute;bottom:max(16px,env(safe-area-inset-bottom));left:max(16px,env(safe-area-inset-left));padding:5px 10px 10px;font-weight:650;color:#fff4d2;text-shadow:0 2px 4px black;border:0;background:radial-gradient(ellipse at 50% 85%,#09252cb8,transparent 72%)}
.stock img{display:block;width:64px;height:64px;margin:0 auto 3px;filter:drop-shadow(0 3px 3px #031720a8)}
.award,dialog{background:linear-gradient(155deg,#174e49fa,#091f29fa 75%);color:#fff1c6;border:1px solid #ecca85;border-radius:18px;box-shadow:0 10px 36px #00191ed9,inset 0 0 0 4px #10252a,inset 0 0 0 5px #a68b5159}
.award{position:fixed;top:max(10px,env(safe-area-inset-top));left:4%;width:92%;text-align:center;z-index:8;pointer-events:none;padding:12px 8px 14px}
.award strong{display:block;letter-spacing:1px;font:18px Georgia,serif;margin-bottom:9px;text-shadow:0 0 14px #ffbd56aa}
.award :deep(.loot){gap:4px;justify-content:space-evenly}
.award :deep(.loot div){min-width:34px;flex-direction:column;font-size:12px}
.award :deep(i){width:32px;height:32px}
.bonus{color:#ffdf99;font-size:13px;margin-top:6px}
dialog{width:min(94%,450px);padding:14px;max-height:86dvh;overscroll-behavior:contain}
dialog::backdrop{background:#04171dc4}
header{position:sticky;top:-14px;background:#143a3b;z-index:1;padding:6px;margin-bottom:10px}
header button{width:44px}
h2,h3{margin:0;font:24px Georgia,serif}
h3{font-size:18px;margin:20px 0 10px}
article{padding:10px;margin-bottom:8px}
article p{margin:4px 0 9px;font-size:12px}
article :deep(.loot){justify-content:flex-start}
@media(prefers-reduced-motion:no-preference){
.rise-enter-active,.rise-leave-active{transition:.27s ease}
.rise-enter-from,.rise-leave-to{transform:translateY(-18px);opacity:0}
}
</style>

