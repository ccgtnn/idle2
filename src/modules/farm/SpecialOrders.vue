<script setup lang="ts">
import {computed,ref} from 'vue'
import {products,goods,specialGroups,specialIds,specialOffer,pinSpecial,specialError,specialQuote,sendSpecial,type SpecialId,type SpecialGroup,type Farm,type Item} from './index'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm}>()
const emit=defineEmits<{act:[message:string],save:[]}>()
const focus=p.s.special?.shipping?.id??p.s.special?.pinned
const group=ref<SpecialGroup>(focus?specialOffer(focus).group:'Редкости')
const source:Partial<Record<Item,string>>={
 twins:'Каждый 10-й урожай, если это яйцо',amber:'Каждый 10-й урожай, если это пшеница',nectar:'Каждый 10-й урожай, если это молоко',
 sapphireEgg:'Сапфировая курица',lunarMilk:'Лунная корова',
 meadowHoney:'Пасека I',buckwheatHoney:'Пасека II',lindenHoney:'Пасека III',
 honeyCake:'Пасека I · Пекарня I',honeyBread:'Пасека II · Пекарня IV',honeyTart:'Пасека III · Пекарня VII'
}
const pinned=computed(()=>p.s.special?.pinned)
const completed=computed(()=>specialIds.filter(id=>p.s.special?.done[id]).length)
const order=focus?[focus,...specialIds.filter(id=>id!==focus)]:specialIds
const board=computed(()=>order.filter(id=>specialOffer(id).group===group.value).map(id=>{
 const s=p.s,o=specialOffer(id),done=s.special?.done[id]??0,shipping=s.special?.shipping?.id===id
 const items=goods.filter(k=>o.cost[k]).map(k=>({k,have:shipping?s.cargo[k]!:s.stock[k]??0,need:o.cost[k]!}))
 return {id,name:o.name,items,done,shipping,quote:specialQuote(s,id),error:specialError(s,id)}
}))
function pin(id:SpecialId){
 const error=pinSpecial(p.s,pinned.value===id?null:id)
 if(!error)emit('save')
}
function send(id:SpecialId,ordinal:number){
 const error=sendSpecial(p.s,id,ordinal)
 if(!error)emit('save')
 emit('act',error)
}
</script>
<template>
<div class="special-board">
 <div class="special-intro"><span>Первая доставка · двойная премия</span><b>{{completed}} / {{specialIds.length}}</b></div>
 <div class="special-tabs">
  <button v-for="name in specialGroups" :key="name" :aria-pressed="group===name" @click="group=name">{{name}}</button>
 </div>
 <button v-if="pinned&&specialOffer(pinned).group!==group" class="pinned-link" @click="group=specialOffer(pinned).group">В резерве · {{specialOffer(pinned).name}} →</button>
 <section v-for="o in board" :key="o.id" :data-special="o.id" :class="{pinned:pinned===o.id}">
  <div class="special-title"><b>{{o.name}}</b><span v-if="o.done">✓ ×{{o.done}}</span></div>
  <div v-for="row in o.items" :key="row.k" class="special-stock">
   <Icon :n="products[row.k][2]"/><div>{{products[row.k][0]}}<span v-if="row.have<row.need">{{source[row.k]}}</span></div>
   <b :class="{short:row.have<row.need}">{{row.have}} / {{row.need}}</b>
  </div>
  <div v-if="o.shipping" class="special-transit">В пути · {{s.payment}} мон.</div>
  <template v-else>
   <div class="special-price">{{o.quote.total}} мон. <span>включая премию +{{o.quote.bonus}}</span></div>
   <div class="special-buttons">
    <button class="keep" :aria-pressed="pinned===o.id" @click="pin(o.id)">{{pinned===o.id?'Открепить':pinned?'Сменить резерв':'Закрепить'}}</button>
    <button class="dispatch-special" :disabled="!!o.error" @click="send(o.id,o.done+1)">{{o.error||'Отправить'}}</button>
   </div>
   <p v-if="pinned===o.id">Автопродажа и автоповтор оставят эти товары на складе.</p>
  </template>
 </section>
</div>
</template>
<style scoped>
.special-board{display:grid;flex:none;gap:6px;font-size:12px;line-height:1.24}
.special-intro,.special-title,.special-stock,.special-tabs,.special-buttons{display:flex;gap:5px;align-items:center;justify-content:space-between}
.special-intro{font-size:11px;color:#ffe7ac;padding:3px 1px}.special-intro b{white-space:nowrap}
.special-board section{padding:8px;border:1px solid #689389;border-radius:12px;background:#083b3a}
.special-board .pinned{border-color:#f0cc75;background:#164b3e}
.special-title{font-size:14px;color:#ffe3a1;margin-bottom:4px}
.special-title span,.special-stock b{color:#bbefa7;white-space:nowrap}
.special-stock{padding:2px 0}.special-stock i{width:30px;flex:none}.special-stock div{flex:1}
.special-stock span,.special-board p{display:block;font-size:11px;font-weight:500;color:#cee3d6;margin:2px 0}
.special-stock .short{color:#ffc498}.special-board p{margin:6px 2px 0}
.special-price,.special-transit{color:#ffdd8a;padding:6px 0 7px;font-size:13px}
.special-price span{color:#c6dfcd;font-size:11px;font-weight:500}
.special-board button{font-size:12px;border-radius:9px;box-shadow:none;padding:4px 3px}
.special-tabs button,.special-board .keep{background:#0d4146;border-color:#67968d}
.special-tabs [aria-pressed=true],.special-board .keep[aria-pressed=true],.special-board .pinned-link{background:#645029;border-color:#f4ce7e;color:#ffedb8}
.special-board .dispatch-special{background:linear-gradient(#36844b,#256042);border-color:#a8d58b}
.special-board .dispatch-special:disabled{background:#113b39;border-color:#386861;color:#b6cfca;opacity:1}
.special-buttons .keep{width:43%}.special-buttons .dispatch-special{flex:1}
</style>
