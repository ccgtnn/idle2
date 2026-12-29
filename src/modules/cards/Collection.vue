<script setup lang="ts">
import {computed,ref} from 'vue'
import {catalog} from './catalog'
import {ownedSets} from './collection'
import {portrait} from './art'
import CardView from './CardView.vue'
import type {HeroStars,Card} from './model'
import type {Hero} from '../../core/cast'
const props=defineProps<{roster:readonly HeroStars[]}>()
const emit=defineEmits<{back:[]}>()
const query=ref(''),selected=ref<Hero|null>(null),detail=ref<Card|null>(null)
const sets=computed(()=>ownedSets(catalog,props.roster))
const filtered=computed(()=>sets.value.filter(s=>s.name.toLowerCase().includes(query.value.trim().toLowerCase())))
const current=computed(()=>sets.value.find(s=>s.id===selected.value))
const cardCount=computed(()=>sets.value.reduce((n,s)=>n+s.unlocked,0))
const lockedDetail=computed(()=>!!(current.value&&detail.value&&(detail.value.unlockAt??0)>current.value.stars))
function back(){if(detail.value)detail.value=null;else if(selected.value)selected.value=null;else emit('back')}
</script>
<template>
 <section class="screen collection-screen">
  <header class="topbar"><button class="back" aria-label="Назад" @click="back">‹</button><div><h1>{{current?.name??'Коллекция'}}</h1><p>{{current?'Карты героини':sets.length+' героинь · '+cardCount+' открытых карт'}}</p></div><span class="top-mark">✦</span></header>
  <template v-if="!current">
   <label class="search"><span>⌕</span><input v-model="query" placeholder="Найти героиню" aria-label="Найти героиню"></label>
   <div class="section-title"><span>Героини</span><small>{{filtered.length}}</small></div>
   <div class="card-grid">
    <button v-for="s in filtered" :key="s.id" class="card-button" :aria-label="'Открыть набор '+s.name" @click="selected=s.id">
     <CardView :card="s.hero" :stars="s.stars"/>
     <div class="collection-caption"><span>{{s.unlocked}} / {{s.entries.length}} карт</span><span>‹</span></div>
    </button>
   </div>
   <p v-if="!filtered.length" class="empty">Героини не найдены.</p>
  </template>
  <template v-else>
   <div class="hero-banner" :style="{backgroundImage:'linear-gradient(90deg,#071019 8%,#071019a5 52%,transparent),url('+portrait(current.hero.art)+')'}">
    <div class="eyebrow">{{({legendary:'Легендарная',epic:'Эпическая',rare:'Редкая',common:'Обычная'})[current.hero.rarity]}}</div><h2>{{current.name}}</h2><p>★ {{current.stars}} / {{current.cap}}</p>
    <div class="progress"><i :style="{width:current.stars/current.cap*100+'%'}"></i></div>
    <small>{{current.unlocked}} из {{current.entries.length}} карт доступно</small>
   </div>
   <div class="section-title"><span>Набор героини</span><small>{{current.entries.length}}</small></div>
   <div class="card-grid">
    <button v-for="entry in current.entries" :key="entry.card.id" class="card-button" :aria-label="entry.card.name" @click="detail=entry.card">
     <CardView :card="entry.card" :locked="!entry.unlocked" :stars="entry.card.unlockAt===0?current.stars:undefined"/>
     <div class="collection-caption"><span>{{entry.card.unlockAt===0?'Карта героини':entry.unlocked?'★ '+entry.card.unlockAt:'Откроется на '+entry.card.unlockAt+'★'}}</span><span v-if="entry.unlocked" class="available">✓</span></div>
    </button>
   </div>
   <p class="note">Новые карты появляются при повышении звёздности в основной игре.</p>
  </template>
  <div v-if="detail" class="overlay" @click.self="detail=null"><section class="modal detail-modal" role="dialog" aria-modal="true" :aria-label="detail.name">
   <button class="close" aria-label="Закрыть" @click="detail=null">×</button>
   <CardView :card="detail" :locked="lockedDetail"/>
   <div class="detail-info"><h2>{{detail.name}}</h2><p>{{detail.text}}</p><p v-if="lockedDetail" class="gold">Требуется {{detail.unlockAt}}★</p><div v-if="detail.type==='unit'" class="detail-stats">Мана {{detail.mana}} · Атака {{detail.attack}} · Здоровье {{detail.health}}</div><div v-else-if="detail.type==='weapon'" class="detail-stats">Мана {{detail.mana}} · Атака {{detail.attack}} · Прочность {{detail.durability}}</div><div v-else class="detail-stats">Мана {{detail.mana}} · Заклинание</div></div>
  </section></div>
 </section>
</template>
