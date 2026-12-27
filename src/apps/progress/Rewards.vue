<script setup lang="ts">
import './vault.css'
import {starterItems} from './starter'
import {backpack} from '../art'
import {computed,ref,watch,onUnmounted} from 'vue'
import type {Progress} from './session'
import {credit,catalog,type Item,type Wallet} from '../../modules/inventory/wallet'
import Altar from './Altar.vue'
import Collection from './Collection.vue'
import type {Source} from './recruit'
import type {Hero} from '../../core/cast'
import Inventory from './Inventory.vue'
import Ledger from './Ledger.vue'
import Loot from './Loot.vue'
const props=defineProps<{progress:Progress,inside:boolean,starter:boolean}>()
const {current,reward,warning}=props.progress
const panel=ref<HTMLDialogElement>()
const page=ref('Предметы'),focus=ref<Item>(),historyItem=ref<Item>(),session=ref(0)
const party=ref(false),source=ref<Source>('normal'),hero=ref<Hero>(),busy=ref(false)
const claiming=ref(false),starterError=ref('')
async function claim(){
 if(busy.value||current.value?.starterClaimed)return
 claiming.value=busy.value=true
 starterError.value=''
 try{
  await props.progress.starter()
  crew('Алтарь','ticket_normal')
 }catch(e){starterError.value=e instanceof Error?e.message:'Не удалось получить подарок'}
 finally{claiming.value=busy.value=false}
}
function crew(name:string,id?:Item){
 party.value=true
 const w=current.value?.wallet
 source.value=id==='chest_sr'||id==='chest_ssr'?id:id==='ticket_gold'?'cel':id?'normal':
  w?.ticket_normal?'normal':w?.ticket_gold?'cel':w?.chest_ssr?'chest_ssr':w?.chest_sr?'chest_sr':'normal'
 hero.value=undefined
 switchTo(name)
 if(!panel.value?.open)panel.value?.showModal()
}
function open(id?:Item){
 party.value=false
 session.value++
 focus.value=id
 historyItem.value=undefined
 page.value='Предметы'
 panel.value?.showModal()
 if(panel.value)panel.value.scrollTop=0
}
function switchTo(name:string,item?:Item){
 page.value=name
 historyItem.value=item
 if(panel.value)panel.value.scrollTop=0
}
defineExpose({open,crew})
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
 <button v-if="!inside" class="stock" @click="open()" aria-label="Запасы">
  <img :src="backpack" alt="">Запасы
 </button>
 <Transition name="rise">
  <div v-if="reward.length" role="status" class="award">
   <strong>✦ Награда получена ✦</strong>
   <Loot :items="total"/>
   <div v-if="prizes" class="bonus">{{prizes}}</div>
  </div>
 </Transition>
 <dialog class="vault" ref="panel" :aria-label="party?'Героини':'Инвентарь'" @cancel="busy&&$event.preventDefault()">
  <header><div><h2>{{party?'Героини':'Инвентарь'}}</h2><button :disabled="busy" @click="panel?.close()" aria-label="Закрыть">✕</button></div>
   <nav><button  :disabled="busy" v-for="n of (party?['Героини','Алтарь','История']:$slots.default?['Предметы','История','Архив']:['Предметы','История'])" :key="n"
    :aria-pressed="page===n" @click="switchTo(n)">{{n}}</button></nav>
  </header>
  <div class="vault-body">
  <p v-if="warning" role="alert">{{warning}}</p>
  <template v-if="current">
   <section v-if="starter && !current.starterClaimed && (page==='Героини'||page==='Алтарь')" class="gilt starter">
    <h3>Стартовый подарок</h3>
    <p>Два обычных призыва по 10 и запас для прокачки отряда</p>
    <Loot :items="starterItems"/>
    <button :disabled="busy" @click="claim">{{claiming?'Получаем…':'Забрать подарок'}}</button>
    <p v-if="starterError" role="alert">{{starterError}}</p>
   </section>
   <Altar v-if="page==='Алтарь'" :key="source+(current.starterClaimed?1:0)" :inert="claiming" :progress="progress" :initial="source" @busy="busy=$event" @select="hero=$event;switchTo('Героини')"/>
   <Collection :inert="claiming" :progress="progress" @busy="busy=$event" v-if="page==='Героини'" :game="current" :focus="hero" @altar="switchTo('Алтарь')"/>
   <div v-show="page==='Предметы'"><Inventory @use="crew('Алтарь',$event)" :key="session" :wallet="current.wallet" :focus="focus" @history="switchTo('История',$event)"/></div>
   <Ledger :altar="party" v-if="page==='История'" :progress="progress" :item="historyItem"/>
   <div class="gilt archive" v-show="page==='Архив'"><slot/></div>
  </template>
  </div>
 </dialog>
</template>
<style scoped>
.starter{text-align:center;margin-bottom:18px}
.starter h3{font:22px Georgia;color:#ffe2a5;margin:0}
.starter p{font-size:13px;line-height:1.35;margin:5px auto 10px;max-width:260px}
.starter :deep(.loot){justify-content:space-evenly}
.starter :deep(.loot div){flex-direction:column}
.vault .starter button:not([data-item]){background:linear-gradient(#ffe3a3,#dfa955);color:#382312;border-color:#ffe7b1;font-weight:bold;width:100%;margin-top:12px}

.stock{position:absolute;bottom:max(16px,env(safe-area-inset-bottom));left:max(16px,env(safe-area-inset-left));padding:5px 10px 10px;font-weight:650;color:#fff4d2;text-shadow:0 2px 4px black;border:0;background:radial-gradient(ellipse at 50% 85%,#09252cb8,transparent 72%)}
.stock img{display:block;width:64px;height:64px;margin:0 auto 3px;filter:drop-shadow(0 3px 3px #031720a8)}
.award{background:linear-gradient(155deg,#223752fa,#101b2cfa 75%);color:#fff1c6;border:1px solid #ecca85;border-radius:18px;box-shadow:0 10px 36px #00191ed9,inset 0 0 0 4px #10252a,inset 0 0 0 5px #a68b5159}
.award{position:fixed;top:max(10px,env(safe-area-inset-top));left:4%;width:92%;text-align:center;z-index:8;pointer-events:none;padding:12px 8px 14px}
.award strong{display:block;letter-spacing:1px;font:18px Georgia,serif;margin-bottom:9px;text-shadow:0 0 14px #ffbd56aa}
.award :deep(.loot){gap:4px;justify-content:space-evenly}
.award :deep(.loot div){min-width:34px;flex-direction:column;font-size:12px}
.award :deep(i){width:32px;height:32px}
.bonus{color:#ffdf99;font-size:13px;margin-top:6px}
@media(prefers-reduced-motion:no-preference){
.rise-enter-active,.rise-leave-active{transition:.27s ease}
.rise-enter-from,.rise-leave-to{transform:translateY(-18px);opacity:0}
}
</style>
