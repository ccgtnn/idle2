<script setup lang="ts">
import {computed,ref} from 'vue'
import {catalog} from './catalog'
import {portrait} from './art'
import {deckLimit} from './collection'
import {bookLimit,deckProblem,deckStats,deleteDeck,freshDraft,writeDeck,type DeckBook,type DeckDraft,type SavedDeck} from './decks'
import type {HeroStars} from './model'
import DeckEditor from './DeckEditor.vue'
const props=defineProps<{book:DeckBook;roster:readonly HeroStars[];preferred:readonly string[];message:string;commit:(book:DeckBook)=>boolean}>()
const emit=defineEmits<{back:[];use:[number]}>()
const editing=ref<DeckDraft|null>(null),error=ref('')
const items=computed(()=>props.book.decks.map(deck=>{
 const c=deck.cards.map(id=>catalog[id]).filter(Boolean),cover=c.find(c=>c.rarity==='legendary')??c[0]
 return {deck,stats:deckStats(catalog,deck.cards),problem:deckProblem(catalog,props.roster,deck.cards),art:cover?.art??'ssr46'}
}))
const begin=()=>{error.value='';editing.value=freshDraft(props.book)}
function edit(d:SavedDeck){error.value='';editing.value={...d,cards:[...d.cards]}}
function save(d:DeckDraft){
 error.value=''
 const result=writeDeck(catalog,props.roster,props.book,d)
 if(!result.ok){error.value=result.reason;return}
 if(props.commit(result.book))editing.value=null
}
function erase(id:number){error.value='';if(props.commit(deleteDeck(props.book,id)))editing.value=null}
</script>
<template>
 <DeckEditor v-if="editing" :initial="editing" :roster="roster" :preferred="preferred" :message="error||message" @save="save" @back="editing=null" @delete="erase"/>
 <section v-else class="screen decks-screen">
  <header class="topbar"><button class="back" aria-label="Назад" @click="emit('back')">‹</button><div><h1>Мои колоды</h1><p>{{book.decks.length}} / {{bookLimit}} наборов</p></div><span class="top-mark">✦</span></header>
  <button class="gold-button full new-deck" :disabled="book.decks.length>=bookLimit" @click="begin">＋ Новая колода</button>
  <p v-if="message" class="note builder-warning" role="status">{{message}}</p>
  <div v-if="!items.length" class="deck-empty" :style="{backgroundImage:'linear-gradient(180deg,#08131d08 0%,#08131d22 24%,#08131de8 72%,#08131d 100%),url('+portrait('ssr46')+')'}">
   <div><h2>Соберите свою колоду</h2><p>Выбирайте открытые карты любых героинь. Подготовьте отдельные наборы для разных противников.</p></div>
  </div>
  <div v-else class="saved-decks">
   <article v-for="item in items" :key="item.deck.id" class="saved-deck">
    <button class="saved-deck-cover" :aria-label="'Редактировать '+item.deck.name" :style="{backgroundImage:'linear-gradient(90deg,#08131dfc 9%,#08131dd6 48%,#08131d1a 100%),url('+portrait(item.art)+')'}" @click="edit(item.deck)">
     <span class="saved-deck-info"><h2>{{item.deck.name}}</h2><span class="saved-deck-meta">{{item.stats.total}} / {{deckLimit}} карт <span v-if="item.stats.total">· ◆ {{item.stats.average.toFixed(1).replace('.',',')}}</span></span><small :class="{available:!item.problem}">{{item.problem?(item.stats.total?'Нужно исправить':'Черновик'):(item.stats.unique?'Без повторов':'Готова к бою')}}</small></span><span class="saved-chevron">›</span>
    </button>
    <div class="saved-deck-actions"><button class="ghost" @click="edit(item.deck)">Редактировать</button><button class="gold-button" :disabled="!!item.problem" @click="emit('use',item.deck.id)">В бой</button></div>
   </article>
  </div>
 </section>
</template>
