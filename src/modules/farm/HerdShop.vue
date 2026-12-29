<script setup lang="ts">
import {computed,ref} from 'vue'
import {adopt,buy,helpers,kinds,animalName,animalPrice,interval,cycle,mealYield,traits,trainingPrice,salePrice,trainingError,saleError,trainAnimal,sellAnimal,occupiedHerdSlots,reservedHerdSlots,herdLimit,breedingParent,type Farm,type Animal,type AnimalTrait} from './index'
import Icon from './Icon.vue'
import BreedShop from './BreedShop.vue'
import Collections from './Collections.vue'
import Breeding from './Breeding.vue'
import type {CollectionId} from './collections'
import {breeds} from './breed-catalog'
import {sec} from './layout'
const props=defineProps<{s:Farm,allowBreeding:boolean}>()
const emit=defineEmits<{done:[error:string,message:string],changed:[message:string]}>()
const mode=ref<'buy'|'herd'|'collections'|'breeding'>(props.allowBreeding&&props.s.breeding?.job?'breeding':'buy'),focus=ref<CollectionId>(),selected=ref<number|null>(null),confirmSale=ref(false),pendingTrait=ref<AnimalTrait|null>(null),message=ref('')
const active=computed(()=>props.s.animals.find(a=>a.id===selected.value))
const choices=Object.keys(traits) as AnimalTrait[]
function switchMode(next:'buy'|'herd'|'collections'|'breeding'){
 mode.value=next;focus.value=undefined;selected.value=null;confirmSale.value=false;pendingTrait.value=null;message.value=''
}
function openCollection(id:CollectionId){switchMode('collections');focus.value=id}
function select(id:number){selected.value=id;confirmSale.value=false;pendingTrait.value=null;message.value=''}
function info(a:Animal){
 return (a.trait?traits[a.trait].name:'Обычная')+' · '+mealYield(a.trait)+' за корм · '+interval(a)/10+' с'
}
function status(a:Animal,_tick:number){
 if(breedingParent(props.s,a.id))return 'Участвует в разведении'
 if(a.mood==='flee')return 'Испугана'
 if(!a.satiety)return a.food?'Идёт к корму':'Голодна'
 return 'Осталось '+Math.ceil(a.satiety/interval(a))+' · следующий через '+sec((a.satiety-1)%interval(a)+1)
}
function train(a:Animal,trait:AnimalTrait){
 const error=trainAnimal(props.s,a.id,trait)
 pendingTrait.value=null;message.value=error||'Специализация выбрана'
 if(!error)emit('changed',animalName(a)+' · '+traits[trait].name)
}
function sell(a:Animal){
 const error=sellAnimal(props.s,a.id)
 if(error){message.value=error;confirmSale.value=false;return}
 select(-1);message.value=animalName(a)+' продана · +'+salePrice(a)+' мон.'
 emit('changed',message.value)
}
</script>
<template>
<div class="herd-tabs" :class="{'herd-nav':allowBreeding}">
 <button :aria-pressed="mode==='buy'" @click="switchMode('buy')">Покупка</button>
 <button :aria-pressed="mode==='herd'" @click="switchMode('herd')">Стадо · {{s.animals.length}}{{reservedHerdSlots(s)?'+1':''}}/7</button>
 <button :aria-pressed="mode==='collections'" @click="switchMode('collections')">Коллекции</button>
 <button v-if="allowBreeding" :aria-pressed="mode==='breeding'" @click="switchMode('breeding')">{{s.breeding?.job&&s.tick>=s.breeding.job.readyAt?'Питомник · ✓':'Питомник'}}</button>
</div>
<template v-if="mode==='buy'">
 <div class="animals">
  <button v-for="cow in [false,true]" :key="String(cow)" :disabled="occupiedHerdSlots(s)>=herdLimit||s.money<animalPrice(cow)" @click="emit('done',buy(s,cow),cow?'Корова куплена':'Курица куплена')"><Icon :n="cow?16:4"/>{{cow?'Корова':'Курица'}} · {{animalPrice(cow)}}</button>
  <button v-for="k in kinds" :key="k" :disabled="!!s.pets[k]||s.money<helpers[k].price" @click="emit('done',adopt(s,k),helpers[k].name+' дома')">
   <Icon :n="helpers[k].frame+4"/>{{helpers[k].name}} · {{s.pets[k]?'дома':helpers[k].price}}<span>{{helpers[k].task}}</span>
  </button>
 </div>
 <p v-if="occupiedHerdSlots(s)>=herdLimit" class="herd-note">Все места заняты или зарезервированы. В стаде можно продать свободное животное.</p>
 <BreedShop :s="s" @collection="openCollection" @done="(err,msg)=>emit('done',err,msg)"/>
</template>
<Collections v-else-if="mode==='collections'" :s="s" :focus="focus"/>
<Breeding v-else-if="mode==='breeding'" :s="s" @changed="emit('changed',$event)"/>
<template v-else-if="active">
 <button class="herd-back" @click="switchMode('herd')">← Всё стадо</button>
 <div class="herd-profile">
  <Icon :n="active.cow?16:4" :breed="active.breed"/>
  <div><b>{{animalName(active)}}</b><span>{{info(active)}}</span><span>{{status(active,s.tick)}}</span><span v-if="active.lineage">Поколение {{active.lineage.generation}} · родители №{{active.lineage.parents.join(' и №')}}</span><span v-if="active.breed">Последний продукт · <Icon :n="breeds[active.breed].icon"/> особый товар</span></div>
 </div>
 <template v-if="!active.trait">
  <p class="herd-note">Одна постоянная специализация на выбор.</p>
  <template v-if="!pendingTrait">
  <button v-for="trait in choices" :key="trait" class="herd-trait" :disabled="!!trainingError(s,active.id,trait)" @click="pendingTrait=trait;confirmSale=false">
   <span><b>{{traits[trait].name}}</b><span>{{mealYield(trait)}} за корм · каждые {{cycle(active.cow,trait)/10}} с</span></span>
   <strong>{{trainingPrice(active)}} мон.</strong>
  </button>
  <p class="herd-note" v-if="s.money<trainingPrice(active)">Не хватает {{trainingPrice(active)-s.money}} мон.</p>
  </template>
  <template v-else>
   <p class="herd-note">{{traits[pendingTrait].name}} · {{trainingPrice(active)}} мон. {{traits[pendingTrait].detail}}. Выбор нельзя изменить.</p>
   <div class="herd-tabs"><button @click="pendingTrait=null">Отмена</button><button :disabled="!!trainingError(s,active.id,pendingTrait)" @click="train(active,pendingTrait)">Обучить</button></div>
  </template>
 </template>
 <template v-if="!confirmSale">
  <button class="herd-sell" :disabled="!!saleError(s,active.id)" @click="confirmSale=true;pendingTrait=null">Продать · {{salePrice(active)}} мон.</button>
  <p v-if="saleError(s,active.id)" class="herd-note">{{saleError(s,active.id)}}</p>
 </template>
 <template v-else>
  <p class="herd-note">Продать {{animalName(active).toLowerCase()}} за {{salePrice(active)}} мон.? Улучшение и остаток корма не возвращаются.</p>
  <div class="herd-tabs"><button @click="confirmSale=false">Отмена</button><button class="herd-sell" :disabled="!!saleError(s,active.id)" @click="sell(active)">Подтвердить продажу</button></div>
 </template>
</template>
<template v-else>
 <div class="herd-list">
  <button v-for="a in s.animals" :key="a.id" :data-animal="a.id" @click="select(a.id)">
   <Icon :n="a.cow?16:4" :breed="a.breed"/>
   <span><b>{{animalName(a)}}</b><span>{{info(a)}}</span><span>{{status(a,s.tick)}}</span></span>
   <strong aria-hidden="true">›</strong>
  </button>
 </div>
 <p v-if="!s.animals.length" class="herd-note">На ферме нет животных.</p>
</template>
<p v-if="message" class="herd-message" role="status">{{message}}</p>
</template>
<style>
.herd-tabs{display:flex;gap:5px;flex:none}
.compact .herd-tabs button{flex:1;min-width:0;font-size:11px;padding:4px 2px}
.herd-tabs.herd-nav{display:grid;grid-template-columns:1fr 1fr;gap:4px}.compact .herd-nav button{min-height:38px}
.herd-tabs button[aria-pressed=true]{background:#2d6840;border-color:#dbd17b;color:#fff1b0}
.herd-list{display:grid;gap:5px;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.herd-list button,.herd-profile,.herd-trait{display:flex;align-items:center;text-align:left;gap:6px}
.herd-list button>span,.herd-profile>div,.herd-trait>span{flex:1;min-width:0}
.herd-list button>span>span,.herd-profile span,.herd-trait span span{display:block;font-size:11px;line-height:1.3;color:#c7e7d0;font-weight:500}
.herd-list button strong{color:#ffe0a0;font-size:21px}
.herd-profile{padding:6px;background:#062e31;border-radius:9px}
.herd-profile>i{width:42px}.herd-profile span i{width:16px}
.herd-trait{justify-content:space-between;border-color:#9bc478!important;background:linear-gradient(#255744,#113e36)}
.herd-trait strong{white-space:nowrap;color:#ffe0a0;font-size:12px}
.herd-back{color:#ffe0a0;text-align:left}
.herd-note{font-size:11px;color:#c6e4d2;font-weight:500}
.herd-sell{border-color:#d29162!important;background:#704629}
.herd-message{font-size:12px;color:#ffe0a0}
.herd-trait:disabled,.herd-sell:disabled{opacity:.65}
</style>
