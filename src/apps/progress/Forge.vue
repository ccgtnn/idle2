<script setup lang="ts">
import {usePurchaseGuard} from './purchase-guard'
import {computed,onUnmounted,ref} from 'vue'
import {icon} from '../../modules/inventory/wallet'
import {roster,slots,primary,nextExtra,tiers,unlock,bonus,statNames,gearName,gearSets,gearSetIds,type GearSet,type Gear} from '../../modules/heroes'
import {oreReady,recipe,recipeName,expandPrice,refund,costText,canPay,type SmithAction} from './forge'
import type {Progress} from './session'
import GearIcon from './GearIcon.vue'
import GearSetCard from './GearSetCard.vue'
const {cooling,purchased}=usePurchaseGuard()
const props=defineProps<{progress:Progress,now:()=>number,initialSlot?:number}>()
const emit=defineEmits<{busy:[value:boolean]}>()
const game=props.progress.current
const forge=computed(()=>game.value?.forge)
const wallet=computed(()=>game.value?.wallet??{})
const busy=ref(false),message=ref(''),clock=ref(props.now())
const timer=setInterval(()=>clock.value=props.now(),500)
onUnmounted(()=>clearInterval(timer))
const slot=ref(props.initialSlot??0),tier=ref(0),count=ref(1),mode=ref('Ковка'),discard=ref<Gear>()
const pageSize=15
const page=ref(0)
const total=computed(()=>forge.value?.items.length??0)
const pages=computed(()=>Math.ceil(total.value/pageSize))
const visible=computed(()=>forge.value?.items.slice(page.value*pageSize,(page.value+1)*pageSize))
const list=ref<HTMLElement>()
function turn(n:number){
 if(busy.value||n<0||n>=pages.value)return
 discard.value=undefined
 page.value=n
 list.value?.scrollIntoView({block:'start'})
}
const options=[...slots,'Слиток']
const set=ref<GearSet>('bastion')
const selected=computed(()=>({slot:slot.value,tier:slot.value===4?0:tier.value,count:count.value,...(slot.value===4?{}:{set:set.value})}))
const plan=computed(()=>recipe(forge.value?.level??1,selected.value))
const sample=computed(()=>{
 const id=(forge.value?.last??0)+1
 return {id,...selected.value,level:1,extra:nextExtra(slot.value,id%4)}
})
const ore=computed(()=>forge.value?oreReady(forge.value,clock.value):0)
const remaining=computed(()=>Math.max(0,Math.ceil(((forge.value?.queue?.ready??0)-clock.value)/1000)))
const next=computed(()=>unlock.findIndex(n=>n>(forge.value?.level??1)))
async function run(action:SmithAction){
 if(busy.value||(action.kind==='expand'&&cooling.value))return
 busy.value=true;emit('busy',true)
 try{
  const r=await props.progress.smithing(action)
  if(action.kind==='expand')purchased()
  message.value=[r.title,r.info].filter(Boolean).join(' · ')
  discard.value=undefined
  if(action.kind==='salvage'&&page.value>0&&page.value>=pages.value)page.value--
  clock.value=props.now()
 }catch(e){message.value=(e as Error).message}
 finally{busy.value=false;emit('busy',false)}
}
</script>
<template>
 <section class="smithy" v-if="game">
  <div v-if="!forge" class="plate welcome">
   <div class="display"><GearIcon v-for="n in 4" :key="n" :slot="n-1"/></div>
   <h3>Кузница Фелларии</h3>
   <p>Куйте снаряжение за руду и золото. Надеть и улучшить его можно в карточке героини.</p>
   <button class="gold" :disabled="busy" @click="run({kind:'build'})">Открыть бесплатно · 100 руды в подарок</button>
  </div>
  <template v-else>
   <div class="funds">
    <span v-for="id in (['ore','gold','ingot'] as const)" :key="id"><i :style="icon(id)"/>{{(wallet[id]??0).toLocaleString('ru')}}</span>
   </div>
   <div class="ore"><div>Рудник<small>1 ед. за 3 мин · до 480</small></div>
    <button :disabled="busy||!ore" @click="run({kind:'mine'})">Собрать · {{ore}}</button>
   </div>
   <div class="plate job" v-if="forge.queue">
    <GearIcon :slot="forge.queue.slot" :tier="forge.queue.tier" :set="forge.queue.set"/>
    <div>{{recipeName(forge.queue)}}<small>{{remaining?'Готовится · '+remaining+' с':'Заказ готов'}}</small></div>
    <button :disabled="busy||!!remaining" class="gold" @click="run({kind:'collect'})">Забрать</button>
   </div>
   <div role="status" v-if="message">{{message}}</div>
   <div class="modes">
    <button v-for="m in ['Ковка','Разбор','Кузница']" :key="m" :aria-pressed="mode===m" @click="mode=m;discard=undefined;message=''">{{m}}{{m==='Кузница'?' · '+forge.level:''}}</button>
   </div>
   <div class="plate" v-if="mode==='Ковка'">
    <div class="recipes">
     <button v-for="(name,i) in options" :key="i" :aria-pressed="slot===i" @click="slot=i">
      <GearIcon :slot="i" :tier="i===4?0:tier" :set="i===4?undefined:set"/>{{name}}
     </button>
    </div>
    <div class="feature">
     <GearIcon :slot="slot" :tier="selected.tier" :set="selected.set"/>
     <div><h3>{{options[slot]}}</h3>
      <small v-if="slot===4">Переплавка руды для повышения редкости</small>
      <small v-else>{{statNames[primary[slot]]}} +{{bonus(sample)[primary[slot]]/10}}%{{tier?' · доп. свойство':''}}</small>
     </div>
    </div>
    <div class="selectors">
     <label v-if="slot!==4">Редкость<select v-model="tier">
      <option v-for="(t,i) in tiers" :key="i" :value="i" :disabled="forge.level<unlock[i]">{{t}}{{forge.level<unlock[i]?' · ур. '+unlock[i]:''}}</option>
     </select></label>
     <label>Количество<select v-model="count"><option v-for="i in 10" :key="i" :value="i">×{{i}}</option></select></label>
    </div>
    <div v-if="slot!==4" class="set-choice">
     <label>Комплект<select v-model="set" :disabled="busy" aria-label="Комплект">
      <option v-for="id in gearSetIds" :key="id" :value="id">{{gearSets[id].name}}</option>
     </select></label>
     <GearSetCard :id="set"/>
    </div>
    <p>{{costText(plan.cost)}}</p>
    <button class="gold" :disabled="busy||!!forge.queue||!canPay(wallet,plan.cost)" @click="run({kind:'craft',...selected})">{{forge.queue?'Кузница занята':(slot===4?'Переплавить':'Выковать')+' ×'+count+' · '+plan.duration/1000+' с'}}</button>
    <small v-if="!canPay(wallet,plan.cost)">Недостаточно ресурсов</small>
    <small v-else>Заказ выполняется и вне игры</small>
   </div>
   <div v-else-if="mode==='Разбор'" ref="list" class="plate">
    <nav v-if="pages>1" class="pages" aria-label="Страницы разбора">
     <button aria-label="Предыдущая страница" :disabled="busy||page===0" @click="turn(page-1)">‹</button>
     <select aria-label="Вещи для разбора" :disabled="busy" :value="page" @change="turn(Number(($event.target as HTMLSelectElement).value))">
      <option v-for="n in pages" :key="n" :value="n-1">{{(n-1)*pageSize+1}}–{{Math.min(n*pageSize,total)}} из {{total}}</option>
     </select>
     <button aria-label="Следующая страница" :disabled="busy||page+1===pages" @click="turn(page+1)">›</button>
    </nav>
    <p v-if="!forge.items.length">Вещей пока нет</p>
    <template v-for="item in visible" :key="item.id">
     <div class="job">
      <GearIcon :slot="item.slot" :tier="item.tier" :set="item.set"/>
      <div>{{gearName(item)}} · №{{item.id}}<small>{{tiers[item.tier]}}{{item.set?' · '+gearSets[item.set].name:''}} · {{item.owner?roster[item.owner].name:'+'+costText(refund(item))}}</small></div>
      <button :disabled="busy||!!item.owner" @click="discard=item">{{item.owner?'Надето':'Разобрать'}}</button>
     </div>
     <div v-if="discard?.id===item.id" class="confirm">Вернуть {{costText(refund(item))}}? Вещь исчезнет.
      <div class="modes"><button @click="discard=undefined">Отмена</button><button :disabled="busy" @click="run({kind:'salvage',id:item.id})">Подтвердить</button></div>
     </div>
    </template>
   </div>
   <div v-else class="plate">
    <h3>Кузница · ур. {{forge.level}}</h3>
    <p v-if="next>=0">{{tiers[next]}} экипировка откроется на уровне {{unlock[next]}}</p>
    <small>Скидка на руду и время ковки · {{forge.level-1}}%</small>
    <template v-if="forge.level<25">
     <p>{{costText(expandPrice(forge.level))}}</p>
     <button class="gold" :disabled="busy||cooling||!canPay(wallet,expandPrice(forge.level))" @click="run({kind:'expand'})">Улучшить до ур. {{forge.level+1}}</button>
    </template>
    <p v-else>Максимальный уровень</p>
   </div>
  </template>
  <p v-if="!forge&&message" role="alert">{{message}}</p>
 </section>
</template>
<style scoped>
.smithy{font:14px/1.4 system-ui;color:#ffeec8;text-align:center;max-width:460px;margin:auto}
.smithy .plate{border:1px solid #a98b59;background:radial-gradient(ellipse at top,#334966,#0c1b30 80%);padding:14px;border-radius:16px;box-shadow:inset 0 0 0 3px #0b192d,0 6px 18px #02091944}
.smithy h3{font:bold 21px Georgia;margin:5px 0;color:#ffe3a3}
.smithy .welcome{margin-top:6vh;padding:24px 16px}
.smithy button,.smithy select{background:#163547;color:#ffe7b4;border:1px solid #78939288;border-radius:9px;padding:9px;font:600 13px system-ui;min-height:40px}
.smithy button:disabled{opacity:.53}
.smithy button.gold,.modes button[aria-pressed=true]{background:linear-gradient(#ffedba,#d59d50);border-color:#ffdc92;color:#271d17}
.plate>button.gold{width:100%}
.display,.funds,.funds span,.ore,.job,.modes,.feature,.selectors{display:flex;align-items:center;gap:7px}
.display,.funds,.feature{justify-content:center}
.funds{gap:16px}
.funds i{width:25px;height:25px;background-size:500% 500%}
.ore button,.job button{flex:none}
.ore,.job,.feature{text-align:left;justify-content:space-between;padding:12px 0}
.job>div,.feature>div{flex:1;min-width:0}
.smithy .job.plate{padding:10px}
.pages{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:6px;position:sticky;top:0;z-index:2;background:#142b42;padding:4px 0}
.pages select{min-width:0;text-align:center}
.smithy .pages button{font-size:24px;line-height:1}
.job+.job{border-top:1px solid #90aace33}
.feature{--size:68px;gap:14px;padding:18px 4px}
.smithy small{font:12px system-ui;letter-spacing:normal;display:block;color:#b4cedf;margin-top:4px}
.modes{margin:10px 0}
.modes button,.selectors label{flex:auto;min-width:0}
.recipes{display:grid;grid-template-columns:repeat(5,1fr);gap:3px}
.recipes button{display:grid;justify-items:center;gap:6px;--size:clamp(34px,11vw,52px);font:11px system-ui;padding:5px 0;background:none;border-color:transparent}
.recipes button[aria-pressed=true]{background:#f7ca6d20;border-color:#ffd57e}
.selectors label{display:grid;text-align:left;gap:4px;font-size:12px;color:#cfdbeb}
.selectors select{min-width:0;width:100%;padding:6px}
.set-choice{display:grid;gap:7px;text-align:left;margin:12px 0 4px}.set-choice label{display:grid;gap:4px;font-size:12px;color:#cfdbeb}.set-choice select{width:100%;min-width:0}
[role=status],.confirm{color:#a1efc7;margin:9px 0}
</style>
