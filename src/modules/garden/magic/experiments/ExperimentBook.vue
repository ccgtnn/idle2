<script setup lang="ts">
import StudyBook from '../studies/StudyBook.vue'
import {matches} from '../studies/rules'
import {studies} from '../studies/catalog'
import DoseEffect from '../experiments/DoseEffect.vue'
import {computed,ref} from 'vue'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {art,wingArt} from '../assets'
import {bank,resources,sum,family,families,sourceNames} from '../catalog'
import {gather} from '../grove'
import {recipes,grades} from '../formula'
import {wingNames} from '../rare'
import {count} from '../net/flight'
import {visitors} from '../traps'
import {pairs,traits,qualities,offset} from './catalog'
import {affinity,indexOfPair,plan,runs,experiment} from './rules'
import Shelf from './Shelf.vue'
const props=defineProps<{s:Grove,act:Action,i:number,initial:number,draft:number}>()
const emit=defineEmits<{back:[],remember:[id:number],trap:[side:number],trial:[slot:number],journey:[]}>()
const s=props.s
const tab=ref(props.initial>=offset?1:0),selected=ref(props.initial)
const study=ref(Math.max(0,s.experiments.reports.indexOf(null)))
const preparing=ref(false)
function prepare(k:number){preparing.value=true;choose(k)}
const a=ref(pairs[props.draft].a),b=ref(pairs[props.draft].b)
const id=computed(()=>indexOfPair(a.value,b.value))
const pair=computed(()=>pairs[id.value])
const attempts=computed(()=>runs(s,id.value))
const owned=computed(()=>s.wings.flatMap((n,k)=>k<count&&n?[k]:[]))
const wing=ref(owned.value[0]??0)
const result=computed(()=>plan(s,id.value,wing.value)!)
const learned=computed(()=>pairs.map((_,k)=>runs(s,k)))
const discovered=computed(()=>learned.value.filter(Boolean).length)
const samples=computed(()=>sum(s.experiments.stock))
function recommend(){
 const ids=owned.value
 wing.value=(attempts.value>=2?ids.find(k=>affinity(id.value,k)):undefined)??ids[0]??0
}
function choose(k:number){
 a.value=pairs[k].a;b.value=pairs[k].b;recommend();emit('remember',k);tab.value=0
}
function swapInput(first:boolean,item:number){
 if(first){if(item===b.value)b.value=a.value;a.value=item}
 else{if(item===a.value)a.value=b.value;b.value=item}
 recommend()
 emit('remember',id.value)
}
function mix(){
 const slot=result.value.slot
 if(!props.act(()=>experiment(s,id.value,wing.value),(attempts.value?'Смесь готова · ':'Открыта смесь · ')+pair.value.name))return
 selected.value=slot
 if(preparing.value&&matches(study.value,slot)){preparing.value=false;tab.value=3}
 else tab.value=1
}
const missing=computed(()=>[a.value,b.value].filter(n=>!s.materials[n]))
const source=(item:number)=>s.beds.findIndex(p=>p&&family(p.id)===item&&p.stored)
function trap(){
 const target=attempts.value>=2?pair.value.wing:0
 const side=[0,1].find(k=>visitors(s,k).includes(target))
 emit('trap',side??bank(props.i))
}
function known(item:number){
 return pairs.some((p,k)=>learned.value[k]&&(item===p.a||item===p.b))
}
recommend()
</script>
<template>
 <section class="experiments">
  <div class="book-title"><button aria-label="Назад в алхимию" @click="emit('back')">‹</button><h2>Опыты</h2><span></span></div>
  <div class="seg"><button v-for="(name,k) in ['Смешать','Смеси · '+samples,'Записи · '+discovered+'/15']" :key="k" :aria-pressed="tab===k" @click="tab=k">{{name}}</button></div>
  <button class="study-link" aria-label="Задания алхимика" :aria-pressed="tab===3" @click="tab=3;preparing=false">
   <img :src="wingArt(studies[study].wing)" alt="">
   <span>Задания алхимика · {{s.experiments.reports.filter(Boolean).length}}/6<small>{{studies[study].name}}</small></span>›
  </button>
  <StudyBook v-if="tab===3" :s="s" :act="act" :k="study" :preferred="selected" @select="study=$event" @mix="prepare"/>
  <template v-else-if="tab===0">
   <div class="reaction">
    <img :src="art('plant',a*4)" alt=""><span>+</span>
    <img :src="art('plant',b*4)" alt=""><span>+</span>
    <img v-if="owned.length" :src="wingArt(wing)" alt=""><b v-else>?</b>
   </div>
   <h3>{{attempts?pair.name:'Неизвестная смесь'}}</h3>
   <p class="hint">Два разных ингредиента и одна бабочка. По 1 шт. каждого. Порядок не важен.</p>
   <div class="inputs">
    <select v-for="(item,j) in [a,b]" :key="j" :aria-label="j?'Второй ингредиент':'Первый ингредиент'" :value="item" @change="swapInput(!j,Number(($event.target as HTMLSelectElement).value))">
     <option v-for="(r,k) in resources" :key="k" :value="k">×{{s.materials[k]}} · {{r}}</option>
    </select>
   </div>
   <select v-if="owned.length" aria-label="Бабочка для опыта" v-model.number="wing">
    <option v-for="k in owned" :key="k" :value="k">{{wingNames[k]}} ×{{s.wings[k]}}{{attempts>=2&&affinity(id,k)?' · подходит':''}}</option>
   </select>
   <div class="note">
    <b>{{qualities[result.q]}} · {{grades[result.sample.grade].name}}</b>
    <small v-if="!attempts">Первый опыт раскроет оба свойства. Побочный эффект всегда вреден для отряда.</small>
    <template v-else>
     <small><DoseEffect :sample="result.sample"/></small>
     <small v-if="attempts===1">Повтори опыт с любой бабочкой, чтобы узнать стабилизатор.</small>
     <small v-else>Стабилизатор · {{wingNames[pair.wing]}} или подходящая редкая бабочка.</small>
    </template>
    <small v-if="result.sample.grade<3" class="warning-text">До ранга мастера оба эффекта вредят отряду.</small>
   </div>
   <div v-for="item in missing" :key="item">
    <button v-if="source(item)>=0" class="secondary wide" @click="act(()=>gather(s,source(item)),'Ингредиенты собраны.')">Собрать · {{resources[item]}}</button>
    <small v-else>{{resources[item]}} · нужен урожай растения «{{families[item]}}».</small>
   </div>
   <small v-if="attempts>=2&&result.q!==2&&!visitors(s,0).includes(pair.wing)&&!visitors(s,1).includes(pair.wing)">Приманивают · {{sourceNames(pair.wing)||'Любое растение'}}</small>
   <button v-if="!owned.length||attempts>=2&&result.q!==2" class="secondary wide" @click="trap">{{owned.length?'К ловушке · '+wingNames[pair.wing]:'Забрать бабочек из ловушки'}}</button>
   <button class="primary wide" :disabled="!result.ready" @click="mix">Провести опыт</button>
   <small>Мгновенное смешивание. Очередь варки продолжает работать. Опыты не повышают ранг алхимика.</small>
  </template>
  <Shelf v-else-if="tab===1" :s="s" :act="act" :i="i" :preferred="selected" @trial="emit('trial',$event)" @journey="emit('journey')" @repeat="choose" @compose="tab=0"/>
  <template v-else>
   <p class="hint">Каждый ресурс влияет на один показатель. Выбери любую пару, чтобы повторить опыт или открыть новый рецепт.</p>
   <div class="traits"><div v-for="(r,k) in resources" :key="k"><img :src="art('plant',k*4)" alt=""><div>{{r}}<small>{{known(k)?recipes[traits[k]].stat:'Не изучено'}}</small></div></div></div>
   <button v-for="(v,k) in pairs" :key="k" class="line-item" @click="choose(k)">
    <img :src="art(learned[k]?'bottle':'plant',learned[k]?traits[v.a]:v.a*4)" alt="">
    <span><b>{{learned[k]?v.name:'Неизвестная смесь'}}</b><small>{{resources[v.a]}} + {{resources[v.b]}} · {{learned[k]}} оп.</small>
    <small v-if="learned[k]">{{learned[k]>=2?'Стабилизатор · '+wingNames[v.wing]:'Ещё один опыт до подсказки'}}</small></span>›
   </button>
  </template>
 </section>
</template>
<style scoped src="./experiments.css"></style>
