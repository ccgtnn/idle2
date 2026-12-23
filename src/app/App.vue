<script setup lang="ts">
import {serial} from './queue'
import {ref,computed,onMounted} from 'vue'
import {stages as plants} from '../modules/grove'
import {stages as lights} from '../modules/beacon'
import {apply,dawn,initial,type Action} from './model'
import {open,write,type Save} from './store'
import {clock,day,minute} from '../core/time'
const offline=location.protocol==="file:"
const lab=location.hash!=='#game'
const seed=lab?dawn():initial(Date.now())
const data=ref<Save>(), msg=ref(''), pending=ref(0), name=ref('Перед рассветом')
const tab=ref<'grove'|'beacon'>('grove')
const world=computed(()=>data.value!.world)
const rows=computed(()=>tab.value==='grove'?plants.map(s=>s.rate+' кап./ч'):lights.map(s=>s.radius+' м · '+s.cost+' кап.'))
let db:IDBDatabase
const enqueue=serial()
function run(plan:(s:Save)=>void,note='Сохранено'){
 const id=crypto.randomUUID(),now=Date.now()
 pending.value++
 return enqueue(async()=>{
 try{
   db??=await open(lab?'lab':'game')
   data.value=await write(db,seed,id,data.value?.rev??null,s=>{
     if(!lab)s.world=apply(s.world,{kind:'advance',to:now})
     plan(s)
   })
   msg.value=note
 }catch(e){msg.value=e instanceof Error?e.message:'Ошибка записи'}
 finally{pending.value--}
 })
}
const act=(a:Action)=>run(s=>s.world=apply(s.world,a))
const jump=(minutes:number)=>run(s=>s.world=apply(s.world,{kind:'advance',to:s.world.time+minutes*minute}))
const restore=(key:string)=>run(s=>s.world=structuredClone(s.scenes[key]),"Сценарий восстановлен")
function snapshot(){
 const key=name.value.trim()
 if(!key)return
 run(s=>{s.scenes['@'+key]=structuredClone(s.world)},'Снимок сохранён')
}
function switchMode(){location.hash=lab?'game':'lab';location.reload()}
onMounted(()=>run(()=>{},lab?'Тестовые часы остановлены':'Доход начисляется при входе и действиях'))
</script>
<template>
<main :aria-busy="pending>0">
<header><strong>ФЕЛЛАРИЯ</strong><small>V0.2.0</small><button :disabled="pending>0" @click="switchMode">{{lab?'В игру':'В лабораторию'}} ↗</button></header>
<a v-if="!offline" :aria-disabled="pending>0" :href="pending ? undefined : './index.html'" @click="pending && $event.preventDefault()" >← Все режимы</a><h1>{{lab?'Лаборатория':'Лесная поляна'}}</h1>
<template v-if="data">
<section class="hero">
<svg viewBox="0 0 360 165" aria-hidden="true">
<defs><radialGradient id="halo"><stop stop-color="#6cf6cf" stop-opacity=".7"/><stop offset="1" stop-color="#4cead2" stop-opacity="0"/></radialGradient></defs>
<circle cx="264" cy="66" r="72" fill="url(#halo)"/>
<path fill="#144547" d="M0 60L60 31 148 96 203 55 295 96 360 33V165H0Z"/>
<path fill="#0c3035" d="M0 88Q110 150 240 96T360 67V165H0Z"/>
<path v-for="i in 23" :key="i" fill="#07252c" :transform="'translate('+(i*53%370-8)+' 147) scale('+(i%7+2)/7+')'" d="M0 -98L-18 -48H-10L-26 -19H-16L-32 0H32L16 -19H26L10 -48H18Z"/>
<path fill="#09242d" d="M0 165V146Q220 128 360 148V165Z"/>
<g stroke="#edc17c" stroke-width="2" fill="#15474a"><path d="M242 144L255 80H273L286 144ZM241 81H287L264 55Z"/><path fill="#b6ffdb" d="M264 31L274 52L264 69L254 52Z"/></g>
<circle v-for="i in 20" :key="i" :cx="i*131%360" :cy="i*i*37%148" r="1.2" fill="#f8db90"/>
</svg>
<div><small>ЕКАТЕРИНБУРГ</small><b>{{clock(world.time)}}</b>{{new Date(world.time+300*minute).toISOString().slice(0,10)}}</div>
<footer>Игровой день <strong>{{day(world.time)}}</strong></footer>
</section>
<section v-if="lab" class="line"><button v-for="m in [1,60,1440,10080]" :key="m" @click="jump(m)">{{m===1?'+1 мин':m===60?'+1 час':m===1440?'+1 день':'+7 дней'}}</button></section>
<div class="stats"><span>Роса <strong>{{Math.floor(world.work/minute)}}</strong></span><span>Вспышки <strong>{{world.flashes}}</strong></span></div>
<nav><button @click="tab='grove'" :class="{on:tab==='grove'}">Роща</button><button @click="tab='beacon'" :class="{on:tab==='beacon'}">Маяк</button></nav>
<article>
<small>{{tab==='grove'?'СБОР РОСЫ':'РАДИУС И РАСХОД'}} · УР. {{world[tab]}}</small>
<h2>{{rows[world[tab]-1]}}</h2>
<template v-if="lab">
<p>Развитие · выбери ступень</p>
<div class="line"><button v-for="(_,i) in rows" :key="i" :class="{on:world[tab]===i+1}" @click="act({kind:tab,level:i+1})">{{i+1}}</button></div>
</template>
<button class="accent" v-if="tab==='beacon'" @click="act({kind:'light'})">Зажечь маяк</button>
<button v-else-if="!lab" class="accent" @click="run(()=>{})">Обновить сбор</button>
</article>
</template>
<p role="status">{{msg}}</p>
<article v-if="lab && data"><small>СЦЕНАРИИ</small>
<div class="line"><input v-model="name" aria-label="Название сценария" maxlength="40"><button @click="snapshot">Сохранить</button></div>
<button class="restore" v-for="(_,key) in data.scenes" :key="key" @click="restore(String(key))">↶ {{key.slice(1)}}</button>
<button class="restore" @click="run(s=>s.world=dawn(),'Начальное состояние')">↶ Сброс к 03:59</button></article>
</main>
</template>
