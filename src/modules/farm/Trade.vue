<script setup lang="ts">
import SpecialOrders from "./SpecialOrders.vue"
import Orders from "./Orders.vue"
import Guild from "./Guild.vue"
import {ref,computed,watch} from 'vue'
import {minimum,keepsMinimum,bestLoad,pinnedReady,specialReserve,keepsSpecial,contractReserve,type Site,type Farm,type Basket,type Item,goods,products,stat,slots,space,unitPrice,shipmentQuote,storageSpace,hasBranch,ship,setRoute,travelTime} from './index'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm,market:boolean,allowSpecial:boolean}>()
const emit=defineEmits<{save:[],act:[msg:string],openSite:[site:Site]}>()
const tab=ref<'sale'|'orders'|'guild'|'special'>(p.market&&p.allowSpecial&&(p.s.special?.shipping||pinnedReady(p.s))?'special':p.market&&p.s.guild.active?'guild':'sale')
const routeError=ref('')
const routeSummary=computed(()=>{
 const route=p.s.route
 if(route.kind==='off')return ''
 if(route.kind==='orders')return 'Автозаказы'
 return goods.filter(k=>route.cargo[k]).map(k=>products[k][0]+' ×'+route.cargo[k]).join(', ')
})
function route(kind:'off'|'repeat'|'orders'){routeError.value=setRoute(p.s,kind,load.value)}
const load=ref<Basket>({})
const stock=computed(()=>goods.filter(k=>p.s.stock[k]))
// A predator can take an item while the cart is being loaded.
watch(()=>goods.map(k=>p.s.stock[k]??0),counts=>{
 goods.forEach((k,i)=>{
  if((load.value[k]??0)>counts[i])load.value[k]=counts[i]
 })
})
const reserved=computed(()=>contractReserve(p.s))
const usesReserve=computed(()=>goods.some(k=>(load.value[k]??0)>0&&(p.s.stock[k]??0)-(load.value[k]??0)<(reserved.value[k]??0)))
const size=computed(()=>slots(load.value))
const capacity=computed(()=>stat(p.s,'cart'))
const plan=computed(()=>bestLoad(p.s))
const optimal=computed(()=>goods.every(k=>(load.value[k]??0)===(plan.value[k]??0)))
function adjust(k:Item,d:number){load.value[k]=(load.value[k]??0)+d}
</script>
<template>
<div v-if="market" class="tradeTabs" :class="{extended:allowSpecial}"><button :aria-pressed="tab==='sale'" @click="tab='sale'">Продажа</button><button :aria-pressed="tab==='orders'" @click="tab='orders'">Заказы</button><button :aria-pressed="tab==='guild'" @click="tab='guild'">Гильдия</button><button v-if="allowSpecial" :aria-pressed="tab==='special'" @click="tab='special'">Особые</button></div>
<div v-if="market&&s.route.kind!=='off'" class="routeBar">
 <div><strong>Авто · {{routeSummary}}</strong><span>{{s.trip?'Доставка в пути':hasBranch(s,'store','vii','a')?'Ожидание груза с учётом резерва':'Ожидание груза'}}</span></div>
 <button class="route-stop" aria-label="Остановить автомаршрут" @click="route('off')">Стоп</button>
</div>
<button v-if="market&&tab==='orders'&&s.levels.cart>=2&&s.route.kind!=='orders'" class="route-orders perk-switch" @click="route('orders')">Включить автозаказы</button>
<p v-if="routeError" role="alert">{{routeError}}</p>
<p v-if="!market" class="rarity">✦ До редкого товара · {{10-s.harvest%10}}<progress :value="s.harvest%10" max="10"/></p>
<p v-if="market&&!s.trip&&s.levels.cart>=3">Рейс · {{travelTime(s)/10}} с<template v-if="hasBranch(s,'cart','vii','a')"> · +10% к цене груза</template></p>
<p v-if="s.trip">В пути · {{s.payment}} монет, {{Math.ceil(s.trip/10)}} с</p>
<SpecialOrders v-if="tab==='special'" :s="s" @save="emit('save')" @act="emit('act',$event)"/>
<Guild v-else-if="tab==='guild'" :s="s" @open-site="emit('openSite',$event)"/>
<Orders v-else-if="tab==='orders'" :s="s" @act="emit('act',$event)"/>
<template v-else>
<p v-if="!stock.length">Склад пуст. Подбери продукцию на поляне.</p>
<div class="stock">
 <div v-for="k in stock" :key="k" class="line">
  <Icon :n="products[k][2]"/>
  <div>{{products[k][0]}} × {{s.stock[k]}}<br>{{unitPrice(s.season,k)}} мон.<span v-if="(market?space(k):storageSpace(s,k))>1"> · {{market?space(k):storageSpace(s,k)}} места</span><small v-if="reserved[k]" class="reserved-stock">Контракт: {{Math.min(s.stock[k]??0,reserved[k]!)}}</small><span v-if="minimum(s,k)" class="reserved-stock">Оставлять · {{minimum(s,k)}}</span><span v-if="specialReserve(s,k)" class="reserved-stock">В резерве · {{Math.min(s.stock[k]??0,specialReserve(s,k))}}</span></div>
  <template v-if="market&&!s.trip">
   <button :disabled="!load[k]" @click="adjust(k,-1)">−</button>{{load[k]??0}}
   <button :disabled="load[k]===s.stock[k]||size+space(k)>capacity" @click="adjust(k,1)">+</button>
  </template>
 </div>
</div>
<p v-if="market&&!s.trip&&!keepsMinimum(s,load)" class="reserve-warning">После отправки останется меньше заданного запаса.</p>
<p v-if="market&&!s.trip&&usesReserve"  class="reserve-warning">В грузе есть товары для контракта.</p>
<p v-if="market&&!s.trip&&!keepsSpecial(s,load)" class="reserve-warning">В грузе товары для закреплённого заказа.</p>
<div v-if="market&&!s.trip&&stock.length" class="dispatch">
<button class="auto" @click="load=optimal?{}:{...plan}">{{optimal?'Сбросить':'Макс. '+shipmentQuote(s,plan)}}</button>
<button class="send"  :disabled="!size" @click="emit('act',ship(s,load))">Отправить {{size}} / {{capacity}} · {{shipmentQuote(s,load)}} мон.</button></div>
<button v-if="market&&!s.trip&&s.levels.cart>0&&stock.length" class="repeat-route perk-switch" :disabled="!size" @click="route('repeat')">Повторять выбранный груз</button>
</template>
</template>

<style>
.compact .tradeTabs.extended{gap:3px}
.compact .tradeTabs.extended button{padding:3px 1px;min-width:0;font-size:clamp(11px,3.3cqw,13px);border-radius:9px}
.compact .cart:has(.special-board){max-height:65cqh}
.compact .cart:has(.special-board)>:is(.perk-current,.path-details){display:none}
.compact .cart:not(.dock):has(.special-board){top:18%}
.reserved-stock{display:block;font-size:10px;color:#ffe0a1}.reserve-warning{font-size:11px;color:#ffd0a5}</style>
