<script setup lang="ts">
import './vault.css'
import {compact} from './resources'
import {backpack} from '../art'
import {computed,ref,watch,onUnmounted} from 'vue'
import type {Progress} from './session'
import {credit,catalog,icon,type Item,type Wallet} from '../../modules/inventory/wallet'
import Inventory from './Inventory.vue'
import Ledger from './Ledger.vue'
import Loot from './Loot.vue'
const props=defineProps<{progress:Progress,inside:boolean}>()
const {current,reward,warning}=props.progress
const funds=['gold','xp','essence','crystals'] as const
const panel=ref<HTMLDialogElement>()
const page=ref('Предметы'),focus=ref<Item>(),historyItem=ref<Item>(),session=ref(0)
function open(id?:Item){
 session.value++
 focus.value=id
 historyItem.value=undefined
 page.value='Предметы'
 if(!panel.value?.open)panel.value?.showModal()
 panel.value?.querySelector(".vault-body")?.scrollTo(0,0)
}
function switchTo(name:string,item?:Item){
 page.value=name
 historyItem.value=item
 panel.value?.querySelector(".vault-body")?.scrollTo(0,0)
}
defineExpose({open})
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
 <dialog class="vault" ref="panel" aria-label="Инвентарь">
  <header><div><button @click="panel?.close()" aria-label="Закрыть">←</button><h2>Инвентарь</h2>
    <img :src="backpack" alt="" width="40" height="40"></div>
   <nav><button v-for="n of ($slots.default?['Предметы','История','Архив']:['Предметы','История'])" :key="n"
    :aria-pressed="page===n" @click="switchTo(n)">{{n}}</button></nav>
  </header>
  <div class="vault-body">
  <p v-if="warning" role="alert">{{warning}}</p>
  <template v-if="current">
   <div v-show="page==='Предметы'"><Inventory :key="session" :wallet="current.wallet" :focus="focus" @history="switchTo('История',$event)"/></div>
   <Ledger v-if="page==='История'" :progress="progress" :item="historyItem"/>
   <div class="gilt archive" v-show="page==='Архив'"><slot/></div>
  </template>
  </div>
  <footer v-if="current">
   <button v-for="id in funds" :key="id" :aria-label="catalog[id][0]+' · '+(current.wallet[id]??0)" @click="open(id)">
    <i :style="icon(id)"/>{{compact(current.wallet[id]??0)}}
   </button>
  </footer>
 </dialog>
</template>
<style scoped>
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

