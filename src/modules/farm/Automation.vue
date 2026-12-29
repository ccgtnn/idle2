<script setup lang="ts">
import {ref,computed} from 'vue'
import type {Farm} from './farm-state'
import {goods,products,buildings,type Item,type Site,type WorkshopSite} from './catalog'
import {priority,minimum,setMinimum,maxMinimum,moveWorkshop} from './automation'
import {repeatPlan,productionAuto,setProductionAuto,autoUnlocked} from './production'
import {setRoute} from './trade'
import {contractAuto} from './guild'
import {hasMastery} from './mastery'
import {irrigationUnlocked,setIrrigation,setAutoSow} from './water'
import Icon from './Icon.vue'
import './automation.css'
const p=defineProps<{s:Farm}>()
const emit=defineEmits<{save:[],open:[site:Site]}>()
const tabs=['Цеха','Запасы','Службы']
const tab=ref(0),item=ref<Item>('egg')
const reserves=computed(()=>goods.filter(k=>minimum(p.s,k)))
const rows=computed(()=>priority(p.s).map(site=>{
 const s=p.s,key=s.last[site],on=productionAuto(s,site)
 const next=repeatPlan(s,site)
 return {site,on,can:autoUnlocked(s,site)&&!!key,recipe:key?products[key][0]:'',status:typeof next==='string'?next:on?'Готов к запуску':'Повтор выключен'}
}))
function shift(site:WorkshopSite,d:-1|1){
 if(moveWorkshop(p.s,site,d))emit('save')
}
function change(n:number){
 if(setMinimum(p.s,item.value,n))emit('save')
}
const error=ref('')
function apply(result:string){
 error.value=result
 if(!result)emit('save')
}
const services=computed(()=>{
 const s=p.s
 return [
  {name:'Автополив',on:s.irrigation,can:irrigationUnlocked(s),hint:'Орошение · VII',run:()=>setIrrigation(s,!s.irrigation)},
  {name:'Автопосев',on:s.autoSow,can:hasMastery(s,'well','b'),hint:'Посевная станция · X',run:()=>setAutoSow(s,!s.autoSow)},
  {name:s.route.kind==='repeat'?'Повтор груза':'Автозаказы',on:s.route.kind!=='off',can:s.levels.cart>=2||s.route.kind==='repeat',hint:'Повозка · III',run:()=>setRoute(s,s.route.kind==='off'?'orders':'off')},
  {name:'Гильдия',on:s.guild.auto,can:!!s.guild.active&&s.levels.cart>=6,hint:'Повозка VII и контракт',run:()=>contractAuto(s,!s.guild.auto)}
 ]
})
</script>
<template>
<section class="operations" aria-label="Автоматизация">
 <div class="op-tabs"><button v-for="(name,i) in tabs" :key="name" :aria-pressed="tab===i" @click="tab=i;error=''">{{name}}</button></div>
 <template v-if="tab===0">
  <p>Верхний цех получает сырьё первым. Нажми на название, чтобы открыть здание.</p>
  <div v-for="(row,i) in rows" :key="row.site" class="op-work" :data-priority="row.site">
   <button class="op-title" @click="emit('open',row.site)"><Icon :n="buildings[row.site][1]"/><span>{{i+1}}. {{buildings[row.site][0]}} ›<br><em>{{row.recipe||'Нет рецепта'}}</em></span></button>
   <button :aria-pressed="row.on" :disabled="!row.can&&!row.on" :aria-label="'Автоповтор · '+buildings[row.site][0]" @click="apply(setProductionAuto(s,row.site,!row.on))">{{row.on?'Вкл':'Выкл'}}</button>
   <div class="op-tools"><span>{{row.status}}</span>
    <button :disabled="i===0" :aria-label="'Выше · '+buildings[row.site][0]" @click="shift(row.site,-1)">↑</button>
    <button :disabled="i===rows.length-1" :aria-label="'Ниже · '+buildings[row.site][0]" @click="shift(row.site,1)">↓</button>
   </div>
  </div>
 </template>
 <template v-else-if="tab===1">
  <p>Автоматика оставит указанный минимум. Вручную его можно потратить.</p>
  <select v-model="item" aria-label="Товар для резерва"><option v-for="k in goods" :key="k" :value="k">{{products[k][0]}} · {{s.stock[k]??0}} шт.</option></select>
  <div class="op-count"><Icon :n="products[item][2]"/><button aria-label="Уменьшить запас" :disabled="!minimum(s,item)" @click="change(minimum(s,item)-1)">−</button>
   <output>{{minimum(s,item)}}</output><button aria-label="Увеличить запас" :disabled="minimum(s,item)>=maxMinimum" @click="change(minimum(s,item)+1)">+</button></div>
  <div class="op-short"><button v-for="n in [0,2,5,10]" :key="n" :aria-pressed="minimum(s,item)===n" @click="change(n)">{{n||'Снять'}}</button></div>
  <p v-if="!reserves.length">Личных резервов пока нет</p>
  <button v-for="k in reserves" :key="k" class="op-line" :data-reserve="k" @click="item=k"><Icon :n="products[k][2]"/>{{products[k][0]}}<b>{{s.stock[k]??0}} / {{minimum(s,k)}}</b></button>
 </template>
 <template v-else>
  <p>Настройки зданий общие. Отключение не прерывает начатый рейс.</p>
  <button v-for="o in services" :key="o.name" :aria-label="o.name" class="op-line" :aria-pressed="o.on" :disabled="!o.can&&!o.on" @click="apply(o.run())">{{o.name}}<b>{{o.can||o.on?(o.on?'Вкл':'Выкл'):o.hint}}</b></button>
  <p v-if="s.route.kind==='repeat'">После отключения повтор груза настраивается на рынке заново.</p>
  <div class="op-tabs"><button @click="emit('open','well')">Колодец ›</button><button @click="emit('open','cart')">Повозка ›</button></div>
 </template>
 <p v-if="error" role="alert">{{error}}</p>
</section>
</template>
