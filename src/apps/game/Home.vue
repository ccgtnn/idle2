<script setup lang="ts">
import Expedition from './expedition/Expedition.vue'
import ForestDefense from './defense/ForestDefense.vue'
import Notifications from './Notifications.vue'
import Reset from './Reset.vue'
import DungeonDoor from "./DungeonDoor.vue"
import Install from './Install.vue'
import {ref,computed,onUnmounted} from 'vue'
import {terminal,backpack} from '../art'
import {icon,catalog} from '../../modules/inventory/wallet'
import house from './icons/headquarters.webp'
import heroes from './icons/heroines.webp'
import planet from './icons/planet.webp'
import map from './icons/world_map.webp'
import mail from './icons/mail.webp'
import events from './icons/events.webp'
import quests from './icons/quests.webp'
import settings from './icons/settings.webp'
import tavern from './icons/tavern.webp'
import summon from './icons/summon.webp'
import research from './icons/research.webp'
import {compact} from '../progress/resources'
import {pending} from '../progress/house'
import Meeting from './Meeting.vue'
import {cel} from '../../modules/summon/art'
import {portrait} from '../progress/album'
import Forge from '../progress/Forge.vue'
import {gearArt} from '../progress/gear-art'
import House from "../House.vue"
import type {Progress} from "../progress/session"
import {cardsHref} from '../cards/roster'
const props=defineProps<{progress:Progress,now:()=>number,away?:number}>()
const cardsLink=computed(()=>cardsHref(props.progress.current.value?.party?.book))
const talking=ref(false)
const wallet=computed(()=>props.progress.current.value?.wallet)
const clock=ref(Math.floor(props.now()))
const interval=setInterval(()=>clock.value=Math.floor(props.now()),5000)
onUnmounted(()=>clearInterval(interval))
const available=computed(()=>{
 const h=props.progress.current.value?.house
 if(!h)return
 const income=pending(h,clock.value)
 return income.gold||income.wood?{...income,elapsed:clock.value-h.at}:undefined
})
const emit=defineEmits<{open:[],crew:[name:'Алтарь'|'Героини'],stock:[item?:typeof resources[number]]}>()
const resources=['gold','xp','essence','crystals'] as const
const tabs=[[house,'Поселение'],[heroes,'Героини'],[planet,'Поход'],[map,'Окрестности'],[backpack,'Инвентарь']]
const tools=[[events,'События'],[mail,'Уведомления'],[quests,'Задания'],[settings,'Настройки']]
const buildings=[[house,'Главный дом'],[gearArt,'Кузница'],[research,'Исследования'],[tavern,'Таверна'],[backpack,'Склад'],[summon,'Алтарь'],[map,'Огород']]
const notes:Record<string,string>={'Таверна':'Место для встреч с героинями.','Исследования':'Исследования поселения.','Огород':'Здесь можно будет выращивать урожай.','Настройки':'Полный архив игры доступен в запасах.','События':'Сейчас нет активных событий.','Задания':'Запиши дело в Pip-Boy, чтобы получить награду.'}
const gardenHref=import.meta.env.VITE_GARDEN==='off'||location.protocol==='file:'?'':'./garden.html'
const returning=new URLSearchParams(location.search).get('view')==='surroundings'
const page=ref(returning?'Окрестности':''),visible=ref(true)
if(returning)history.replaceState(history.state,'',location.pathname+location.hash)
const forestAvailable=location.protocol!=='file:'
function go(n:string){
 if(n==='Героини'||n==='Алтарь')return emit('crew',n)
 if(['Инвентарь','Склад'].includes(n))return emit('stock')
 page.value=n
}
</script>
<template>
<main id="hub">
 <div class="scene"><img class="art" src="../fellaria.webp" alt=""></div>
 <div id="hud" v-show="visible">
 <header><button id="profile" @click="go('Настройки')" aria-label="Настройки профиля"><span class="portrait" aria-hidden="true"></span><small>Ур. 1</small></button>
 <div id="funds"><button v-for="k of resources" :key="k" :aria-label="catalog[k][0]+' '+(wallet?.[k]??0)" @click="emit('stock',k)"><i :style="icon(k)"/>{{wallet?compact(wallet[k]??0):'—'}}</button></div></header>
 <aside id="tools"><button v-for="[src,n] of tools" :key="n" @click="go(n)"><img :src="src" alt="">{{n}}<b v-if="n==='Уведомления'&&progress.current.value&&!progress.current.value.starterClaimed" class="unread" aria-hidden="true">1</b></button></aside>
 <p v-if="!progress.current.value && progress.warning.value" class="load-warning" role="alert">{{progress.warning.value}}</p>
 <button id="talk" v-if="progress.current.value" aria-label="Поговорить с Селестией" @click="talking=true">
  <img :src="portrait('cel')??cel" style="object-position:50% 0" alt=""><span>Селестия</span>
 </button>
 <button id="pip" class="case" @click="emit('open')"><img :src="terminal" alt="">Pip-Boy</button>
 <button v-if="available" id="income" @click="go('Главный дом')">
  <img :src="house" alt=""><span>Прошло {{Math.floor(available.elapsed/3600000)}} ч {{Math.floor(available.elapsed/60000)%60}} мин<br>
  <i :style="icon('gold')"/> +{{available.gold}} <i :style="icon('wood')"/> +{{available.wood}}</span>
 </button>
 <nav id="tabs"><button v-for="[src,n] of tabs" :key="n" @click="go(n)"><img :src="src" alt="">{{n}}</button></nav>
 </div>
 <button id="eye" @click="visible=!visible" :aria-label="visible?'Скрыть интерфейс':'Показать интерфейс'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12 Q12 -2 22 12 Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button>
 <section id="sheet" v-if="page && page!=='Поход'">
 <template v-if="page==='Окрестности'"><img class="art" src="./forest.webp" alt="Лес Фелларии"><DungeonDoor :progress="progress"/><ForestDefense :progress="progress"/>
  <div class="optional-games" v-if="progress.current.value">
   <a class="cards-entry" :href="cardsLink"><span>Хроники Скверны</span><small>Карточная игра ›</small></a>
   <a v-if="gardenHref" class="garden-entry" :href="gardenHref"><span>Сад Фелларии</span><small>Алхимия и бабочки ›</small></a>
   <a v-if="forestAvailable" class="lights-entry" href="./forest-lights.html"><span>Огни за лесом</span><small>Поход и автобой ›</small></a>
  </div>
  <button class="back" @click="page=''" aria-label="Назад">←</button></template>
 <template v-else>
 <div class="bar"><button aria-label="Назад" @click="page=buildings.some(a=>a[1]===page)?'Поселение':''">‹</button>{{page}}</div>
 <div id="content">
 <template v-if="page==='Поселение'"><button class="line" v-for="[src,n] of buildings" :key="n" @click="go(n)"><img :src="src" alt="">{{n}}<small v-if="n==='Кузница'">{{progress.current.value?.forge?'Ур. '+progress.current.value.forge.level:'Открыть'}}</small><small v-if="n===buildings[0][1]">{{progress.current.value?.house?'Ур. '+progress.current.value.house.level+' · SSR '+(progress.current.value.house.staff?.length??0)+'/'+progress.current.value.house.level:'Построить'}}</small></button></template>
 <Forge v-else-if="page==='Кузница'" :progress="progress" :now="now"/>
 <Notifications v-else-if="page==='Уведомления'" :progress="progress" @altar="emit('crew','Алтарь')"/>
 <House v-else-if="page===buildings[0][1]" :progress="progress" :now="now" :image="house" :away="away"/>
 <template v-else><p>{{notes[page]}}</p>
 <Install v-if="page==='Настройки'"/>
 <button v-if="page==='Настройки'" @click="emit('stock')">Запасы и архив</button>
 <Reset v-if="page==='Настройки'" :progress="progress"/>
 <button v-if="page==='Задания'" @click="emit('open')">Pip-Boy</button></template>
 </div></template>
 </section>
</main>
<Expedition v-if="page==='Поход'" :progress="progress" @close="page=''" @notifications="go('Уведомления')" @crew="emit('crew',$event)"/>
<Meeting v-if="talking" :progress="progress" @close="talking=false"/>
</template>
<style scoped src="./home.css"></style>
