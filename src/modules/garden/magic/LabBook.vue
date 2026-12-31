<script setup lang="ts">
import {legend} from './legends'
import BrewQueue from './BrewQueue.vue'
import {substitutes,wingNames} from './rare'
import {plantName,waterBonus} from './evolution'
import {computed} from 'vue'
import {art,wingArt} from './assets'
import {colors,families,family,resources,wings,seconds,sourceNames,title,elements} from './catalog'
import {brew,accelerated,brewMs,possible,grades,recipes,forecast,irrigate,teamEffect,batchSize,batch,occupied,places} from './lab'
import {bulkPreview,gatherAll} from './harvest'
import {pairText} from './pairs'
import {labBoost} from './traits'
import type {Grove} from './state'
import type {Action} from './useGrove'
const p=defineProps<{s:Grove,e:number,i:number,act:Action,bag:boolean}>()
const emit=defineEmits<{experiments:[],care:[],journey:[],trial:[id:number,grade:number,stock:boolean],recipe:[id:number],bag:[b:boolean],back:[],trap:[],rank:[]}>()
const r=computed(()=>recipes[p.e])
const level=computed(()=>forecast(p.s).level)
const full=computed(()=>occupied(p.s)>=places)
const available=computed(()=>batchSize(p.s,p.e))
const stock=computed(()=>p.s.bottles.map((n,k)=>({k,id:Math.floor(k/5),g:k%5,n})).filter(x=>x.n>0))
const missing=computed(()=>[r.value.a,r.value.b].filter(k=>!p.s.materials[k]))
const ready=computed(()=>{const {gains}=bulkPreview(p.s);return missing.value.some(k=>gains[k]>0)})
const plant=computed(()=>p.s.beds[p.i])
</script>
<template>
 <div class="seg"><button :aria-pressed="!bag" @click="emit('bag',false)">Рецепты</button><button :aria-pressed="bag" @click="emit('bag',true)">Флаконы · {{stock.reduce((v,b)=>v+b.n,0)}}</button><button @click="emit('trial',e,level,false)">Испытания</button></div>
 <button class="route-link" aria-label="Поход" @click="emit('journey')">
  <img :src="art('boss',4)" alt=""><span><b>{{s.journey.run?'Продолжить поход':'Поход · Три тропы'}}</b>
  <small>{{s.journey.run?'Бой '+s.journey.run.legs.length+' из 3':'Свой отряд · Маршруты '+s.journey.best.filter(Boolean).length+'/3'}}</small></span>
  <img :src="wingArt(11)" alt=""> ›
 </button>
 <div class="inputs"><button class="secondary" @click="emit('care')">Живой полив</button>
  <button class="secondary" aria-label="Опыты" @click="emit('experiments')">Опыты · {{s.experiments.stock.reduce((a,b)=>a+b,0)}}</button>
 </div>
 <BrewQueue v-if="s.job" :s="s" :act="act"/>
 <template v-if="!bag">
  <div class="potions">
   <button v-for="(v,id) in recipes" :key="id" :aria-pressed="id===e" :aria-label="v.name" :title="v.name" @click="emit('recipe',id)">
    <img :src="art('bottle',id)" alt=""><small v-if="possible(s,id)||substitutes(s,id).some(k=>possible(s,id,k))">✦</small>
   </button>
  </div>
  <h2 :style="{color:colors[e]}">{{r.name}}</h2>
  <div class="line-item" v-for="k in substitutes(s,e)" :key="k">
   <img :src="wingArt(k)" alt=""><span><b>{{wingNames[k]}} ×{{s.wings[k]}}</b><small>{{legend(k)?'Два флакона без ингредиентов':'Вместо обычной бабочки · материалы на одну варку'}}</small></span>
   <button class="primary" :aria-label="k>=17?wingNames[k]+' · Варить ×2':undefined" :disabled="!possible(s,e,k)" @click="act(()=>brew(s,e,k),s.job?'Двойная порция в очереди.':'Готовятся два флакона.')">{{s.job?'В очередь ×2':'Варить ×2'}}</button>
  </div>
  <div class="line-item"><img :src="art('wing',e)" alt=""><span><b :class="{missing:!s.wings[e]}">{{wings[e]}} · {{s.wings[e]}}/1</b><small>{{sourceNames(e)||'Любая засаженная поляна'}}</small><small v-if="e">Или соседи · {{pairText(e)}}</small></span>
   <button class="secondary" @click="emit('trap')">Ловушки</button>
  </div>
  <div class="material-cost"><span v-for="n in [r.a,r.b]" :key="n" :class="{missing:!s.materials[n]}">{{resources[n]}} · {{s.materials[n]}}/1</span></div>
  <div v-if="missing.length" class="need">
   <p class="gloss" v-for="k in missing" :key="k">{{resources[k]}} — источник {{families[k]}}. {{s.beds.some(f=>f&&family(f.id)===k)?'':'Посади его на свободном месте.'}}</p>
   <button v-if="ready" class="secondary wide" @click="act(()=>gatherAll(s),'Урожай собран.')">Собрать ингредиенты</button>
  </div>
  <p v-if="accelerated(s,e)" class="hint">✦ Часоцвет сокращает время этой варки на 30%.</p>
  <p class="hint"><template v-if="plant">Полив · {{plantName(plant)}} +{{waterBonus(plant,e)}} за сбор. </template><template v-else>Полив даёт +2 за сбор{{e?' или +4 при совпадении стихии «'+elements[e]+'»':''}}. </template>Число сборов · {{3+level}}.{{e?' Открывает вторую развилку своей стихии.':''}}</p>
  <button class="combat" :class="{good:level>=3}" @click="emit('trial',e,level,false)">Команда · {{teamEffect(e,level)}}<small>Пробный бой · Без расхода зелья ›</small></button>
  <button class="wide primary" :disabled="!possible(s,e)" v-on:click="act(()=>brew(s,e),s.job?'Настой добавлен в очередь.':'Настой готовится.')">{{full?'Очередь заполнена':(s.job?'В очередь':'Настоять')+' · '+seconds(brewMs(s,e))}}</button>
  <button v-if="available>1" class="wide secondary" v-on:click="act(()=>batch(s,e,available),'Серия добавлена · '+available)">Серия ×{{available}} · {{wings[e]}}</button>
  <button class="text-btn" @click="emit('rank')">{{s.job?'Следующая варка · ':''}}{{grades[level].name}} · {{labBoost(s)?'Ускорение '+labBoost(s)+'% · ':''}}Исследования ›</button>
 </template>
 <template v-else>
  <p class="hint" v-if="!stock.length">Флаконов пока нет. Забери бабочек из ловушки и приготовь настой.</p>
  <p class="hint" v-else-if="!plant">Для полива выбери растение на поляне.</p>
  <p class="hint" v-else>Полив · {{plantName(plant)}} {{plant.charges?' · Осталось сборов '+plant.charges:''}}</p>
  <div v-for="x in stock" :key="x.k" class="line-item">
   <img :src="art('bottle',x.id)" alt=""><span><b>{{recipes[x.id].name}} ×{{x.n}}</b><small>{{grades[x.g].name}} · {{teamEffect(x.id,x.g)}}</small>
    <small>Урожай +{{plant?waterBonus(plant,x.id):2}} · Сборов {{3+x.g}}</small></span>
   <div class="flask-actions">
    <button class="secondary" :aria-label="'Испытать · '+recipes[x.id].name+' · '+grades[x.g].name" @click="emit('trial',x.id,x.g,true)">Испытать</button>
    <button class="secondary" :disabled="!plant||!!plant.charges" @click="act(()=>irrigate(s,i,x.k),'Полив выполнен.')&&emit('back')">Полить</button>
   </div>
  </div>
  <button v-if="plant" class="wide secondary" @click="emit('back')">К растению</button>
 </template>
</template>

<style scoped>
.inputs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}
.route-link{display:flex;width:100%;align-items:center;gap:8px;border-radius:12px;margin:7px 0;padding:3px 10px;background:linear-gradient(110deg,#344a30,#223c32 50%,#253c42);border:1px solid #a39d655e;text-align:left;color:#ffdc96}
.route-link span{flex:1}
.route-link img{height:42px;width:40px;object-fit:contain}
.route-link img:last-of-type{height:32px}
button.combat{width:100%;text-align:left}
.flask-actions{display:grid;gap:5px}
.flask-actions button{min-height:36px;font-size:12px;padding:6px 10px}
</style>
