<script setup lang="ts">
import {computed,ref} from 'vue'
import {heroes,pool,type Hero} from '../../modules/summon'
import {starLabel,starColor} from '../../modules/heroes'
import {portrait,factions} from './album'
import Album from './Album.vue'
import StoryAtlas from '../atlas/StoryAtlas.vue'
import type {Game} from './settle'
const props=defineProps<{game:Game}>()
const emit=defineEmits<{altar:[],inspect:[id:Hero,cards:Hero[]]}>()
const book=computed(()=>props.game.party?.book)
const owned=computed(()=>heroes.filter(h=>book.value?.[h]))
const filter=ref('Все'),query=ref('')
const emptyBook=computed(()=>filter.value==='Мои'&&!owned.value.length&&!query.value.trim())
const cards=computed(()=>{
 const q=query.value.trim().toLocaleLowerCase('ru')
 return [...owned.value,...heroes.filter(id=>!book.value?.[id])].filter(id=>{
  const h=pool[id]
  return (filter.value==='Все'||(filter.value==='Мои'&&book.value?.[id])||filter.value===h.rank||filter.value===h.faction)
   && h.name.toLocaleLowerCase('ru').includes(q)
 })
})
</script>
<template>
 <div class="lineup">
  <div class="count"><strong>Коллекция · {{owned.length}} / {{heroes.length}}</strong><span>Осколки · {{game.wallet.shard??0}}</span></div>
  <Album :book="book"/>
  <StoryAtlas/>
  <div class="filters">
   <input type="search" placeholder="Имя героини" aria-label="Найти героиню" v-model="query">
   <select v-model="filter" aria-label="Фильтр коллекции">
    <option v-for="f of ['Все','Мои','SSR','SR','R',...factions]" :key="f">{{f}}</option>
   </select>
  </div>
  <div v-if="!cards.length" class="empty">
   <p>{{emptyBook?'В коллекции пока нет героинь':'Нет подходящих героинь'}}</p>
   <button v-if="emptyBook" @click="emit('altar')">К алтарю ›</button>
   <button v-else @click="filter='Все';query=''">Сбросить фильтры</button>
  </div>
  <div v-else class="cards">
   <button v-for="id of cards" :key="id" :class="pool[id].rank" :data-hero="id" @click="emit('inspect',id,cards)">
    <img :src="portrait(id)" loading="lazy" :class="{locked:!book?.[id]}" alt="">
    <small>{{pool[id].rank}}</small>
    <span>{{pool[id].name}}</span>
    <div v-if="book?.[id]">Ур. {{book[id]!.level}} <b :style="{color:starColor(book[id]!.stars)}">{{starLabel(book[id]!.stars)}}</b></div>
    <div v-else>Закрыта</div>
   </button>
  </div>
 </div>
</template>
<style scoped>
.count,.cards{display:flex;justify-content:space-between;align-items:center;gap:7px}
.count span{font-size:13px;color:#bbccdf}
.filters{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}
.filters>*{min-width:0;width:100%;background:#102136;border-radius:9px;border:1px solid #837348;color:#ffebc6;font-size:14px;padding:9px 6px;box-sizing:border-box}
.empty{text-align:center;margin-top:24px}
.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:12px 0;align-items:stretch}
.lineup .cards button{--rank:#ffda87;padding:0 0 6px;position:relative;overflow:hidden;background:#0a172c;border-color:color-mix(in srgb,var(--rank) 65%,#21324d);font-size:clamp(13px,3.7vw,16px)}
.lineup .cards .SR{--rank:#dfb4ff}.lineup .cards .R{--rank:#a2ccff}
.cards img{display:block;width:100%;aspect-ratio: .87;object-fit:cover;object-position:50% 10%;mask-image:linear-gradient(#000 70%,transparent)}
.locked{filter:grayscale(.85) brightness(.65)}
.cards small{position:absolute;top:0;left:0;color:var(--rank);padding:2px 6px;background:#071225de;border-radius:0 0 8px 0;font-weight:bold}
.cards span{position:relative;display:block;color:#fff3d7;font-weight:650;margin-top:-16px;text-shadow:0 1px 4px #000}
.cards div{font-size:11px;color:#bfcee2;letter-spacing:normal}
</style>
