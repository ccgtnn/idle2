<script setup lang="ts">
import PlantPortrait from './PlantPortrait.vue'
import {paths,rank,pathOf} from './care/effects'
import {artFor} from './wings/catalog'
import {wingArt} from './assets'
import {roles} from "./trial/squad"
import SecretBook from "./SecretBook.vue"
import GiftBook from './GiftBook.vue'
import EvolutionBook from './EvolutionBook.vue'
import {plantName} from './evolution'
import {computed} from 'vue'
import type {Grove} from './state'
import {clue} from './journal'
import {art} from './assets'
import {bank,colors,effects,elements,families,family,form,open,resources,seconds,title,tree,wings} from './catalog'
import {amberYield,evolve,expand,gather,plant,specialize,storePlant,yieldAt} from './grove'
import {element,rooted,cap} from './traits'
import {oldest,recipes,storageCap,pending} from './lab'
import type {Action} from './useGrove'
const props=defineProps<{s:Grove,i:number,act:Action,moving:boolean,preferred:number}>()
const emit=defineEmits<{care:[],wings:[],pick:[index:number],move:[],trap:[side:number],brew:[e:number],supply:[],water:[],bloom:[],focus:[id:number]}>()
const wanted=computed(()=>{
 const j=props.s.journal
 if(j.step<3||j.found[j.focus])return 0
 const c=clue(props.s,j.focus)
 return !c.path.length||c.candidates.includes(props.i)?c.needs:0
})
const f=computed(()=>props.s.beds[props.i])
const branch=computed(()=>f.value&&form(f.value.id))
const base=computed(()=>f.value?family(f.value.id):0)
function cycle(d:number){
 let j=props.i
 do{j=(j+d+16)%16}while(!open(props.s.size,j))
 emit('pick',j)
}
function grow(id:number){
 if(props.act(()=>evolve(props.s,props.i,id),title(id)+' привлекает новый вид бабочек.')){
  emit('trap',bank(props.i))
 }
}
</script>
<template>
 <div class="book-title">
  <button aria-label="Предыдущее место" @click="cycle(-1)" :disabled="moving">‹</button>
  <h2>{{f?plantName(f):open(s.size,i)?'Посадка':'Расширение'}}</h2>
  <button aria-label="Следующее место" @click="cycle(1)" :disabled="moving">›</button>
 </div>
 <template v-if="moving">
  <p class="hint">Выбери открытое место на поляне. Если оно занято, растения поменяются местами.</p>
  <button class="secondary wide" @click="emit('move')">Отменить перенос</button>
 </template>
 <template v-else-if="!open(s.size,i)">
  <p class="hint">Открой четыре новых места. Нужны 4 порции субстрата и по 2 ед. каждого ингредиента.</p>
  <button class="primary wide" :disabled="s.supply<4||s.materials.some(n=>n<2)" @click="act(()=>expand(s),'Открыты ещё четыре места.')">Расширить до {{s.size+4}} мест</button>
 </template>
 <template v-else-if="!f">
  <p class="hint">Место {{i+1}} · Для нового растения нужна 1 порция субстрата.</p>
  <div class="tray">
   <button v-for="(name,k) in families" :key="k" :disabled="!s.supply" @click="act(()=>plant(s,i,k),'Растение посажено.')" :aria-label="'Посадить '+name">
    <img :src="art('plant',k*4)" alt=""><b>{{name}}</b><small v-if="wanted&&tree[k].some(b=>b.element===wanted)" :style="{color:colors[wanted]}">✦ {{elements[wanted]}}</small><small>{{resources[k]}}</small>
   </button>
  </div>
  <h3 v-if="s.stock.length">В питомнике</h3>
  <div class="tray">
   <button v-for="(p,k) in s.stock" :key="k" :aria-label="'Вернуть '+plantName(p)" @click="act(()=>plant(s,i,k,true),'Растение возвращено.')">
    <PlantPortrait :plant="p"/><b>{{plantName(p)}}</b>
    <small v-if="p.role!==undefined">В отряде · {{roles[p.role]}}</small>
    <small>{{p.path?effects[form(p.id)!.paths[p.path-1]][0]:'Вернуть'}}</small>
   </button>
  </div>
 </template>
 <template v-else>
  <div class="sample">
   <PlantPortrait :plant="f"/>
   <div><strong>{{resources[base]}} · {{s.materials[base]}} в запасе</strong>
    <small>{{f.stored>=storageCap(f,cap(s,bank(i)))?'Запас заполнен':'Новый сбор через '+seconds(f.next-s.clock)}}{{rooted(s,i)?' · Соседи +'+rooted(s,i):''}}</small>
    <small v-if="amberYield(f)">В том числе янтарь · +{{amberYield(f)}}</small>
    <small v-if="f.reserve">Ручной сбор заберёт и запас для всплеска.</small>
    <small v-if="f.role!==undefined">В отряде · {{roles[f.role]}}</small>
    <small v-if="f.charges">{{recipes[f.tonic].name}} · Осталось сборов {{f.charges}}</small>
   </div>
   <button class="secondary" :disabled="!f.stored" @click="act(()=>gather(s,i),'Ингредиенты собраны.')">Сбор +{{yieldAt(s,i)}}</button>
  </div>
  <button v-if="branch" class="line-item" aria-label="Живой полив" @click="emit('care')">
   <img :src="art('bottle',f.care?.rate?f.tonic:6)" alt="">
   <span><b>Живой полив</b><small>{{f.care?.rate?paths[pathOf(f.tonic)]+' · +'+f.care.rate+' опыта за порцию':f.care?.active?paths[f.care.active]+' · ступень '+rank(f,f.care.active):'Урожай, приманка или энергия в бою'}}</small></span>›
  </button>
  <button v-if="branch" class="line-item" aria-label="Крылья троп" @click="emit('wings')">
   <img :src="wingArt(artFor(f.skill)?.wing??13)" alt="">
   <span><b>Крылья троп</b><small>{{f.skill?'Активно · '+artFor(f.skill)?.name:s.journey.best.some(Boolean)?'Изучить умение · '+(f.learned?.length??0)+'/6':'Открой умения в походе'}}</small></span>›
  </button>
  <SecretBook v-if="f.gift" :key="i+'-'+f.bloom" :s="s" :i="i" :act="act" @brew="emit('brew',$event)" @bloom="emit('bloom')"/>
  <template v-if="!branch">
   <h3>Выбери стихию</h3>
   <p class="gloss">Выбор закрепится за этим растением. Цена — 1 порция субстрата и указанный ингредиент.</p>
   <button v-for="(b,n) in tree[base]" :key="b.name" class="branch" :style="{'--tint':colors[b.element]}" :aria-label="'Вырастить '+b.name"
    :disabled="!s.materials[b.cost]||!s.supply" @click="grow(base*4+1+n)">
    <img :src="art('plant',base*4+1+n)" alt="">
    <span><b>{{b.name}}</b><em v-if="b.element===wanted">✦ Для исследования</em><em>{{elements[b.element]}} · {{wings[b.element]}}</em><small>{{effects[b.passive][1]}}</small>
    <small :class="{missing:!s.materials[b.cost]}">{{resources[b.cost]}} · {{s.materials[b.cost]}}/1</small></span>
    <img class="wing-preview" :src="art('wing',b.element)" alt="">
   </button>
   <p class="subtle">Для другой ветви посади второй экземпляр. Пары соседних стихий приманивают особых бабочек. Сочетания ищи в ловушках.</p>
  </template>
  <template v-else>
   <button class="line-item" @click="emit('trap',bank(i))"><img :src="art('wing',element(f))" alt=""><span><b :style="{color:colors[element(f)]}">{{elements[element(f)]}} · {{wings[element(f)]}}</b><small>{{effects[branch.passive][1]}}</small></span>›</button>
   <template v-if="!f.path">
    <h3>Вторая развилка</h3>
    <p class="gloss">Выбери одно дополнительное свойство навсегда. Нужны 2 порции субстрата и один флакон «{{recipes[element(f)].name}}». Сначала расходуется флакон низшей доступной ступени.</p>
    <button v-if="oldest(s,element(f))<0" class="primary wide" @click="emit('brew',element(f))">{{pending(s,element(f))?'Настой в работе':'К рецепту'}}</button>
    <button class="talent" v-for="(e,j) in branch.paths" :key="e" :disabled="s.supply<2||oldest(s,element(f))<0"
     @click="act(()=>specialize(s,i,j===0?1:2),'Свойство закреплено.')"><b>{{effects[e][0]}}</b><small>{{effects[e][1]}}</small></button>
   </template>
   <template v-else><div class="talent"><b>✦ {{effects[branch.paths[f.path-1]][0]}}</b><small>{{effects[branch.paths[f.path-1]][1]}}</small></div>
    <EvolutionBook :key="i" :s="s" :i="i" :act="act" :preferred="preferred" v-on:focus="emit('focus',$event)" v-on:brew="emit('brew',$event)" v-on:bloom="emit('bloom')"/>
    <GiftBook v-if="f.bloom" :key="'gift'+i" :s="s" :i="i" :act="act" @trap="emit('trap',bank(i))" @brew="emit('brew',$event)"/>
   </template>
  </template>
  <button v-if="!f.charges" class="wide secondary" @click="emit('water')">Полить зельем</button>
  <div class="two"><button class="secondary" @click="emit('move')">Переместить</button>
   <button class="secondary" :disabled="s.stock.length>=48" @click="act(()=>storePlant(s,i),'Растение в питомнике. Прогресс сохранён.')">В питомник</button></div>
 </template>
 <button v-if="s.supply<4" class="wide secondary" @click="emit('supply')">Получить субстрат</button>
</template>
