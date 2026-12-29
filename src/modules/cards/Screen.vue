<script setup lang="ts">
import {computed,ref} from 'vue'
import {previewRoster} from './scenario'
import {defaultSettings,type HeroStars,type Settings} from './model'
import {catalog} from './catalog'
import {arenas,type ArenaId} from './arena'
import {ownedSets} from './collection'
import {portrait,arenaArt} from './art'
import Collection from './Collection.vue'
import BattleField from './BattleField.vue'
const props=defineProps<{roster?:readonly HeroStars[];initialSettings?:Settings;demo?:boolean}>()
const roster=computed(()=>props.roster??previewRoster)
const sets=computed(()=>ownedSets(catalog,roster.value))
const settings=ref<Settings>({...defaultSettings,...props.initialSettings})
const emit=defineEmits<{settings:[Settings]}>()
const focus=ref<HeroStars['id']|''>('')
const screen=ref<'menu'|'collection'|'campaign'|'battle'|'settings'>('menu')
const menu=()=>screen.value='menu'
function toggle(key:'animations'|'hints'|'confirmEnd'){settings.value={...settings.value,[key]:!settings.value[key]};emit('settings',settings.value)}
function setArena(arena:ArenaId){settings.value={...settings.value,arena};emit('settings',settings.value)}
</script>
<template>
 <main class="cards-app" :class="{'no-motion':!settings.animations}">
  <section v-if="screen==='menu'" class="screen main-menu" :style="{backgroundImage:'linear-gradient(180deg,#08171bc7,#07131adb 45%,#080f17),url('+portrait('ssr23')+')'}">
   <div class="menu-header"><div class="emblem">✧</div><h1>Idle II</h1><div class="subtitle">Хроники Скверны</div><div class="ornament">──── ✦ ────</div></div>
   <div class="menu-tiles">
    <button class="menu-tile campaign-tile" :style="{backgroundImage:'linear-gradient(90deg,#07101bdc 0%,#07101b40 70%),url('+portrait('cultist')+')'}" @click="screen='campaign'"><div><h2>Кампания</h2><p>Против тайного ордена</p></div><span>›</span></button>
    <button class="menu-tile" :style="{backgroundImage:'linear-gradient(90deg,#07101be0 0%,#07101b20 80%),url('+portrait('ssr46')+')'}" @click="screen='collection'"><div><h2>Коллекция</h2><p>{{sets.length}} героинь · {{sets.reduce((n,s)=>n+s.unlocked,0)}} карт</p></div><span>›</span></button>
    <button class="settings-tile" @click="screen='settings'"><span>⚙</span><h2>Настройки</h2><span>›</span></button>
   </div>
   <a v-if="demo===false" href="./index.html" class="return-game">Вернуться в Фелларию</a>
   <footer class="menu-footer"><span>V0.5 · {{demo===false?'Карточная игра':'Демонстрационная коллекция'}}</span><span class="ornament">✦</span></footer>
  </section>
  <Collection v-else-if="screen==='collection'" :roster="roster" @back="menu"/>
  <BattleField v-else-if="screen==='battle'" :roster="roster" :settings="settings" :focus="focus||undefined" @back="screen='campaign'"/>
  <section v-else-if="screen==='campaign'" class="screen">
   <header class="topbar"><button class="back" aria-label="Назад" @click="menu">‹</button><div><h1>Кампания</h1><p>Глава I · Тайный орден</p></div><span class="top-mark">✦</span></header>
   <div class="chapter-cover" :style="{backgroundImage:'linear-gradient(180deg,transparent,#070e17d9),url('+portrait('cultist')+')'}"><h2>След Скверны</h2><p>Первые столкновения с тайным орденом.</p></div>
   <div class="stage"><div class="stage-symbol">Ⅰ</div><div><h3>Послушники</h3><p>Учебный бой · без наград</p></div></div>
   <label v-if="sets.length>1" class="training-deck"><span>Набор боя</span><select v-model="focus" aria-label="Набор боя"><option value="">Смешанный набор</option><option v-for="s in sets" :key="s.id" :value="s.id">{{s.name}} · {{s.unlocked}} карт</option></select></label>
   <button class="gold-button full" :disabled="!sets.length" @click="screen='battle'">Начать бой</button>
   <p class="note">Противник действует по фиксированному сценарию. Полноценный ИИ и награды будут добавлены отдельно.</p>
  </section>
  <section v-else class="screen">
   <header class="topbar"><button class="back" aria-label="Назад" @click="menu">‹</button><div><h1>Настройки</h1><p>Карточная игра</p></div><span class="top-mark">✦</span></header>
   <div class="settings-list">
    <label><span>Анимации<small>Боевые эффекты и плавные переходы</small></span><input type="checkbox" role="switch" :checked="settings.animations" @change="toggle('animations')"></label>
    <label><span>Подсказки<small>Подсказывать доступные действия</small></span><input type="checkbox" role="switch" :checked="settings.hints" @change="toggle('hints')"></label>
    <label><span>Подтверждение хода<small>Спрашивать перед завершением</small></span><input type="checkbox" role="switch" :checked="settings.confirmEnd" @change="toggle('confirmEnd')"></label>
   </div>
   <div class="section-title">Поле боя</div>
   <div class="arena-grid"><button class="arena-choice" v-for="a in arenas" :key="a.id" :aria-pressed="settings.arena===a.id" :class="{active:settings.arena===a.id}" @click="setArena(a.id)"><img :src="arenaArt(a.id)" alt=""><span>{{a.name}}</span></button></div>
   <p class="note">Настройки относятся только к карточной мини-игре.</p>
  </section>
 </main>
</template>
