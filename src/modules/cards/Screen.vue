<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {previewRoster,expandedPreviewRoster,trainingDeck,encounters,type EncounterId} from './scenario'
import {defaultSettings,type HeroStars,type Settings} from './model'
import {archetypeFor,pairedHero,singletonFocus} from './archetypes'
import {catalog} from './catalog'
import {arenas,type ArenaId} from './arena'
import {deckProblem,normalizeDeckBook,type DeckBook,type DeckPersistence} from './decks'
import {deckLimit,ownedSets} from './collection'
import {portrait,arenaArt} from './art'
import {campaignStages,chapterSelection,stageMeta,chapterMeta,normalizeCampaign,recordVictory,stageStatus,type ChapterId,type CampaignProgress,type StageId} from './campaign'
import type {Battle} from './model'
import Campaign from './Campaign.vue'
import Collection from './Collection.vue'
import Decks from './Decks.vue'
import BattleField from './BattleField.vue'
const props=defineProps<{roster?:readonly HeroStars[];initialSettings?:Settings;demo?:boolean;initialProgress?:CampaignProgress;persistProgress?:(progress:CampaignProgress)=>CampaignProgress|null;initialDecks?:DeckBook;persistDecks?:(book:DeckBook,revision:number)=>DeckPersistence;battleSeed?:()=>number}>()
const expandedDemo=ref(false)
const roster=computed(()=>props.roster??(props.demo!==false&&expandedDemo.value?expandedPreviewRoster:previewRoster))
const sets=computed(()=>ownedSets(catalog,roster.value))
const settings=ref<Settings>({...defaultSettings,...props.initialSettings})
const emit=defineEmits<{settings:[Settings]}>()
const focus=ref<HeroStars['id']|''>(''),unique=ref(false),paired=ref(false),encounter=ref<EncounterId>('acolytes')
watch(focus,id=>{unique.value=singletonFocus(id);paired.value=false})
const partner=computed(()=>sets.value.find(s=>s.id===pairedHero(focus.value)))
const automatic=computed(()=>trainingDeck(roster.value,focus.value||undefined,unique.value,paired.value&&!!partner.value))
const book=ref(normalizeDeckBook(catalog,props.initialDecks)),selectedDeckId=ref<number|''>(''),deckMessage=ref('')
let persistedRevision=book.value.revision
const selectedDeck=computed(()=>book.value.decks.find(d=>d.id===selectedDeckId.value))
const prepared=computed(()=>selectedDeck.value?.cards??automatic.value)
const preparedProblem=computed(()=>deckProblem(catalog,roster.value,prepared.value))
const deckOptions=computed(()=>book.value.decks.map(d=>({id:d.id,name:d.name,count:d.cards.length,problem:deckProblem(catalog,roster.value,d.cards)})))
watch(book,()=>{if(selectedDeckId.value!==''&&!selectedDeck.value)selectedDeckId.value=''})
function commitDeckBook(next:DeckBook){
 if(next.revision===book.value.revision)return true
 const result=props.persistDecks?.(next,persistedRevision)??'unavailable'
 if(result==='conflict'){deckMessage.value='Колоды изменены в другой вкладке. Сохранение отменено; обновите страницу.';return false}
 book.value=next
 if(result==='saved'){persistedRevision=next.revision;deckMessage.value=''}else deckMessage.value='Хранилище недоступно. Изменения останутся только в этой сессии.'
 return true
}
const deckBack=ref<'menu'|'campaign'>('menu')
function openDecks(from:'menu'|'campaign'){deckBack.value=from;screen.value='decks'}
function useDeck(id:number){
 if(!deckOptions.value.some(d=>d.id===id&&!d.problem))return
 selectedDeckId.value=id;screen.value='campaign'
}
const battleCards=ref<readonly string[]|undefined>(undefined)

const uniquePrepared=computed(()=>new Set(prepared.value).size===prepared.value.length)
const screen=ref<'menu'|'collection'|'campaign'|'battle'|'settings'|'decks'>('menu')
const menu=()=>screen.value='menu'
const progress=ref(normalizeCampaign(props.initialProgress)),persistFailed=ref(false)
const mode=ref<'story'|'training'>('story'),stage=ref<StageId>(campaignStages[Math.min(progress.value.cleared.length,campaignStages.length-1)].id)
const chapter=computed(()=>chapterMeta(stageMeta(stage.value)!.chapter))
function selectChapter(id:ChapterId){stage.value=chapterSelection(progress.value,id)}
const stageLocked=computed(()=>mode.value==='story'&&stageStatus(progress.value,stage.value)==='locked')
const battleStage=computed(()=>mode.value==='story'?stage.value:undefined)
function finishBattle(battle:Battle){
 if(!battleStage.value)return
 const next=recordVictory(progress.value,battleStage.value,battle)
 if(next.cleared.length===progress.value.cleared.length)return
 progress.value=next
 const saved=props.persistProgress?.(next)
 if(saved){progress.value=saved;persistFailed.value=false}else persistFailed.value=true
}
function returnCampaign(){
 if(mode.value==='story'&&stageStatus(progress.value,stage.value)==='cleared'&&progress.value.cleared.length<campaignStages.length)
  stage.value=campaignStages[progress.value.cleared.length].id
 screen.value='campaign'
}
function start(){
 if(!preparedProblem.value&&(mode.value==='training'||stageStatus(progress.value,stage.value)!=='locked')){battleCards.value=selectedDeck.value?[...prepared.value]:undefined;screen.value='battle'}
}

function toggle(key:'animations'|'hints'|'confirmEnd'){settings.value={...settings.value,[key]:!settings.value[key]};emit('settings',settings.value)}
function setArena(arena:ArenaId){settings.value={...settings.value,arena};emit('settings',settings.value)}
</script>
<template>
 <main class="cards-app" :class="{'no-motion':!settings.animations}">
  <section v-if="screen==='menu'" class="screen main-menu" :style="{backgroundImage:'linear-gradient(180deg,#08171bc7,#07131adb 45%,#080f17),url('+portrait('ssr23')+')'}">
   <div class="menu-header"><div class="emblem">✧</div><h1>Idle II</h1><div class="subtitle">Хроники Скверны</div><div class="ornament">──── ✦ ────</div></div>
   <div class="menu-tiles">
    <button class="menu-tile campaign-tile" :style="{backgroundImage:'linear-gradient(90deg,#07101bdc 0%,#07101b40 70%),url('+portrait('cultist')+')'}" @click="screen='campaign'"><div><h2>Кампания</h2><p>Против тайного ордена · {{progress.cleared.length}} / {{campaignStages.length}}</p></div><span>›</span></button>
    <button class="menu-tile" :style="{backgroundImage:'linear-gradient(90deg,#07101be0 0%,#07101b20 80%),url('+portrait('ssr46')+')'}" @click="screen='collection'"><div><h2>Коллекция</h2><p>{{sets.length}} героинь · {{sets.reduce((n,s)=>n+s.unlocked,0)}} карт</p></div><span>›</span></button>
    <div class="menu-utility"><button class="settings-tile" @click="openDecks('menu')"><span>▤</span><h2>Колоды</h2><span>›</span></button><button class="settings-tile" @click="screen='settings'"><span>⚙</span><h2>Настройки</h2><span>›</span></button></div>
   </div>
   <a v-if="demo===false" href="./index.html" class="return-game">Вернуться в Фелларию</a>
   <footer class="menu-footer"><span>V0.30.1 · {{demo===false?'Карточная игра':'Демонстрационная коллекция'}}</span><span class="ornament">✦</span></footer>
  </section>
  <Collection v-else-if="screen==='collection'" :roster="roster" @back="menu"/>
  <Decks v-else-if="screen==='decks'" :book="book" :roster="roster" :preferred="automatic" :message="deckMessage" :commit="commitDeckBook" @back="screen=deckBack" @use="useDeck"/>
  <BattleField v-else-if="screen==='battle'" :roster="roster" :settings="settings" :focus="focus||undefined" :unique="unique" :paired="paired&&!!partner" :encounter="encounter" :stage="battleStage" :progress="progress" :custom-cards="battleCards" :battle-seed="battleSeed" @finish="finishBattle" @back="returnCampaign"/>
  <section v-else-if="screen==='campaign'" class="screen">
   <header class="topbar"><button class="back" aria-label="Назад" @click="menu">‹</button><div><h1>Кампания</h1><p>{{mode==='story'?'Глава '+chapter.number+' · Тайный орден':'Учебные сражения'}}</p></div><span class="top-mark">✦</span></header>
   <div class="campaign-tabs" role="group" aria-label="Режим игры"><button :aria-pressed="mode==='story'" @click="mode='story'">История</button><button :aria-pressed="mode==='training'" @click="mode='training'">Тренировка</button></div>
   <Campaign v-if="mode==='story'" :progress="progress" :stage="stage" @select="stage=$event" @chapter="selectChapter"/>
   <div v-else class="chapter-cover" :style="{backgroundImage:'linear-gradient(180deg,transparent,#070e17d9),url('+portrait('cultist')+')'}"><h2>След Скверны</h2><p>Первые столкновения с тайным орденом.</p></div>
   <label v-if="mode==='training'" class="training-deck encounter-select"><span>Учебный бой · без наград</span><select v-model="encounter" aria-label="Сражение"><option v-for="e in encounters" :key="e.id" :value="e.id">{{e.name}}</option></select></label>
   <div class="campaign-deck-label"><span>Колода</span><button @click="openDecks('campaign')">Мои колоды ›</button></div>
   <div v-if="book.decks.length" class="campaign-deck-select"><select v-model="selectedDeckId" aria-label="Выбор колоды"><option value="">Автоматический набор</option><option v-for="d in deckOptions" :key="d.id" :value="d.id" :disabled="!!d.problem">{{d.name}} · {{d.count}}/{{deckLimit}}{{d.problem?' · недоступна':''}}</option></select></div>
   <label v-if="!selectedDeck&&sets.length>1" class="training-deck"><span>Набор боя</span><select v-model="focus" aria-label="Набор боя"><option value="">Смешанный набор</option><option v-for="s in sets" :key="s.id" :value="s.id">{{s.name}} · {{s.unlocked}} карт</option></select></label>
   <label v-if="!selectedDeck&&partner" class="deck-unique"><input v-model="paired" type="checkbox" aria-label="Парная героиня"><span>{{archetypeFor(focus)?.name}} · добавить {{partner.name}}</span></label>
   <label v-if="!selectedDeck" class="deck-unique"><input v-model="unique" type="checkbox" aria-label="Колода без повторов"><span>Только одна копия каждой карты</span></label>
   <p class="deck-count">{{prepared.length}} / {{deckLimit}} карт · {{uniquePrepared?'без повторов':'с повторами'}}</p>
   <button class="gold-button full" :disabled="!!preparedProblem||stageLocked" @click="start">{{mode==='story'?'Вступить в бой':'Начать бой'}}</button>
   <p v-if="stageLocked" class="note" role="status">Сначала завершите предыдущие сражения.</p>
   <p v-if="selectedDeck&&preparedProblem" class="note builder-warning">{{preparedProblem}}. Исправьте набор в конструкторе.</p>
   <p v-if="prepared.length>0&&prepared.length<10" class="note">Мало карт: колода быстро закончится. Открывайте героинь и звёздные карты в основной игре.</p>
   <p v-if="persistFailed&&mode==='story'" class="note" role="status">Сохранение недоступно. Прогресс сохранён только в этой сессии.</p>
   <p class="note">{{mode==='story'?'Победа открывает следующий бой. Награды основной игры пока не начисляются.':'Противник действует по фиксированному сценарию. Тренировка не влияет на прогресс.'}}</p>
  </section>
  <section v-else class="screen">
   <header class="topbar"><button class="back" aria-label="Назад" @click="menu">‹</button><div><h1>Настройки</h1><p>Карточная игра</p></div><span class="top-mark">✦</span></header>
   <div class="settings-list">
    <label><span>Анимации<small>Боевые эффекты и плавные переходы</small></span><input type="checkbox" role="switch" :checked="settings.animations" @change="toggle('animations')"></label>
    <label><span>Подсказки<small>Подсказывать доступные действия</small></span><input type="checkbox" role="switch" :checked="settings.hints" @change="toggle('hints')"></label>
    <label><span>Подтверждение хода<small>Спрашивать перед завершением</small></span><input type="checkbox" role="switch" :checked="settings.confirmEnd" @change="toggle('confirmEnd')"></label>
    <label v-if="demo!==false&&!props.roster"><span>Расширенная коллекция<small>Открыть все реализованные карты в этой демо-сессии</small></span><input v-model="expandedDemo" type="checkbox" role="switch"></label>
   </div>
   <div class="section-title">Поле боя</div>
   <div class="arena-grid"><button class="arena-choice" v-for="a in arenas" :key="a.id" :aria-pressed="settings.arena===a.id" :class="{active:settings.arena===a.id}" @click="setArena(a.id)"><img :src="arenaArt(a.id)" alt=""><span>{{a.name}}</span></button></div>
   <p class="note">Настройки относятся только к карточной мини-игре. Поле кампании определяется противником.</p>
  </section>
 </main>
</template>
