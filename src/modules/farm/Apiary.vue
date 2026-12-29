<script setup lang="ts">
import {computed,ref} from 'vue'
import {apiaryLevel,apiaryCost,apiaryPrices,honeyIds,honeyTypes,honeyDuration,honeyReady,honeyError,upgradeApiary,startHoney,collectHoney,products,stat,used,type Farm,type Honey,type Site} from './index'
import {seasons} from './calendar'
import {sec} from './layout'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm}>()
const emit=defineEmits<{changed:[message:string],openSite:[site:Site]}>()
const error=ref('')
const level=computed(()=>apiaryLevel(p.s)),cost=computed(()=>apiaryCost(p.s))
const job=computed(()=>p.s.apiary?.job),ready=computed(()=>honeyReady(p.s))
const percent=computed(()=>job.value?Math.min(100,Math.max(0,100*(p.s.tick-job.value.startedAt)/(job.value.readyAt-job.value.startedAt))):0)
const ranks=['','I','II','III']
const options=computed(()=>honeyIds.map(item=>{
 const def=honeyTypes[item]
 return {item,def,product:products[item],seconds:honeyDuration(item,p.s.tick)/10,error:honeyError(p.s,item)}
}))
function act(message:string,success:string){error.value=message;if(!message)emit('changed',success)}
function upgrade(){act(upgradeApiary(p.s,level.value+1),level.value===1?'Пасека построена':'Пасека улучшена')}
function start(item:Honey){act(startHoney(p.s,item),'Медоносы посеяны · '+products[item][0])}
function gather(id:number){act(collectHoney(p.s,id),'Мёд отправлен на склад')}
</script>
<template>
<div class="apiary-summary">
 <div class="apiary-emblem"><Icon :n="104"/></div>
 <div><strong>{{level?'Пасека · '+ranks[level]:'Цветочная поляна'}}</strong><p>{{level?'В улье созревает один урожай.':'Построй улей и выращивай медоносы.'}}</p></div>
</div>
<div class="apiary-tiers">
 <div v-for="(price,i) in apiaryPrices" :key="i" :class="{active:level>=i+1}" :aria-current="level===i+1">
  <b>{{ranks[i+1]}}</b><span>{{level>=i+1?'✓':price+' мон.'}}</span>
 </div>
</div>
<button v-if="cost" class="apiary-build" :disabled="s.money<cost" @click="upgrade">{{level?'Улучшить до '+ranks[level+1]:'Построить пасеку'}} · {{cost}} мон.</button>
<p v-if="!level" class="apiary-note">Мёд можно продавать на рынке или использовать в пекарне.</p>
<template v-else>
 <div class="apiary-resources"><span><Icon :n="65"/> Вода {{s.water}}/{{stat(s,'well')}}</span><span>Склад {{used(s)}}/{{stat(s,'store')}}</span><button @click="emit('openSite','well')">Колодец</button></div>
 <section v-if="job" class="apiary-job" :class="{ready}" aria-live="polite">
  <div class="apiary-running"><Icon :n="products[job.item][2]"/><div><b>{{products[job.item][0]}}</b><p>{{ready?'Мёд созрел':sec(job.readyAt-s.tick)+' · сбор нектара'}}</p></div></div>
  <progress :value="percent" max="100" aria-label="Созревание мёда"/>
  <button v-if="ready" :disabled="used(s)>=stat(s,'store')" @click="gather(job.id)">{{used(s)>=stat(s,'store')?'Склад заполнен':'Собрать мёд'}}</button>
  <button v-if="ready&&used(s)>=stat(s,'store')" @click="emit('openSite','store')">Открыть склад</button>
 </section>
</template>
<div class="apiary-options">
 <template v-for="o in options" :key="o.item">
  <section class="honey-option" :class="{locked:level<o.def.level}" :data-honey="o.item">
   <div class="honey-line"><Icon :n="o.product[2]"/><div><b>{{o.product[0]}}</b><p>{{o.def.flowers}} · {{o.product[1]}} мон.</p></div><span class="honey-amount">×{{s.stock[o.item]??0}}</span></div>
   <p class="honey-season">{{seasons[o.def.season].name}}: на 25% быстрее<span v-if="s.calendar.index%4===o.def.season"> · сейчас</span></p>
   <button v-if="level>=o.def.level&&!job" :disabled="!!o.error" @click="start(o.item)">Засеять · {{o.def.fee}} мон. · {{o.def.water}} воды · {{o.seconds}} с</button>
   <p v-if="level<o.def.level" class="honey-locked">Пасека {{ranks[o.def.level]}}</p>
   <p v-else-if="!job&&o.error" class="honey-locked">{{o.error}}</p>
  </section>
 </template>
</div>
<p v-if="error" role="alert">{{error}}</p>
<button v-if="level" @click="emit('openSite','oven')">Медовые рецепты в пекарне →</button>
</template>
<style scoped>
.apiary-summary,.apiary-running,.honey-line,.apiary-resources{display:flex;align-items:center;gap:8px}
.apiary-summary{background:linear-gradient(120deg,#71502280,#235747);padding:8px;border:1px solid #d9b66b;border-radius:10px}
.apiary-emblem{display:grid;place-items:center;width:54px;flex:none}
.apiary-emblem i{width:52px}
.apiary-summary strong,.honey-line b,.apiary-running b{color:#ffe5a4}
.apiary-summary p,.apiary-running p,.honey-line p{margin:2px 0;color:#cee1cf;font-size:11px}
.apiary-tiers{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
.apiary-tiers>div{text-align:center;background:#083435;border:1px solid #52746b;border-radius:7px;padding:5px;font:600 12px/1.4 Georgia,serif;color:#b2c6b9}
.apiary-tiers b,.apiary-tiers span{display:block}.apiary-tiers .active{background:#695321;border-color:#edca80;color:#ffebaf}
.apiary-options{display:grid;gap:7px}.honey-option{background:#073b38;border:1px solid #6a8b73;padding:7px;border-radius:9px}
.honey-option.locked{background:#093435;border-color:#4b6258;color:#b5c7bb}
.honey-option.locked .honey-line i{opacity:.65}
.honey-line i,.apiary-running i{width:40px;flex:none}.honey-line>div{flex:1;min-width:0}
.honey-amount{font-weight:bold;color:#f8d793;white-space:nowrap}.honey-season,.honey-locked,.apiary-note{font-size:11px;color:#bcdbcc;margin:4px 0}
.honey-season span{color:#ffd888}.honey-locked{color:#d4b879}
.honey-option button{margin-top:3px;font-size:12px;min-height:40px}
.apiary-build{background:linear-gradient(#a17128,#67451c);color:#fff1c5}
.apiary-resources{flex-wrap:wrap;font-size:11px}.apiary-resources span{display:flex;align-items:center;gap:3px;white-space:nowrap}.apiary-resources span i{width:20px}
.apiary-resources button{width:auto;margin:0;margin-left:auto;font-size:11px;padding:4px 8px}
.apiary-job{border:1px solid #c6ac69;background:#473c23;padding:8px;border-radius:9px}.apiary-job.ready{border-color:#d4e98a;background:#3e5f31}
.apiary-job progress{width:100%;height:9px;accent-color:#edc359;display:block;margin:5px 0 3px}
.apiary-job button{margin-top:5px}
</style>
