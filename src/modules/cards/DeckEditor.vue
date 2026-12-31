<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {catalog} from './catalog'
import {copyLimit,deckLimit,ownedSets} from './collection'
import {archetypeFor} from './archetypes'
import {portrait} from './art'
import {addDeckCard,deckProblem,deckStats,fillDeck,nameLimit,removeDeckCard,sortedDeckCards,type DeckDraft} from './decks'
import type {Card,HeroStars} from './model'
import CardView from './CardView.vue'
import KeywordNote from './KeywordNote.vue'

const props=defineProps<{initial:DeckDraft;roster:readonly HeroStars[];preferred:readonly string[];message:string}>()
const emit=defineEmits<{save:[DeckDraft];back:[];delete:[number]}>()
const draft=ref<DeckDraft>({...props.initial,cards:[...props.initial.cards]})
const tab=ref<'collection'|'deck'>('collection'),query=ref(''),hero=ref(''),kind=ref(''),mana=ref(''),rarity=ref(''),detail=ref<Card|null>(null)
const prompt=ref<'leave'|'delete'|null>(null),scroll=ref<HTMLElement|null>(null)
const sets=computed(()=>ownedSets(catalog,props.roster))
const unlocked=computed(()=>sets.value.flatMap(s=>s.entries.filter(e=>e.unlocked).map(e=>e.card)))
const unlockedIds=computed(()=>new Set(unlocked.value.map(c=>c.id)))
const heroNames=computed(()=>new Map(sets.value.map(s=>[s.id,s.name])))
const stats=computed(()=>deckStats(catalog,draft.value.cards))
const problem=computed(()=>deckProblem(catalog,props.roster,draft.value.cards))
const entries=computed(()=>sortedDeckCards(catalog,draft.value.cards))
const cardCounts=computed(()=>new Map(entries.value.map(e=>[e.card.id,e.count])))
const counts=(id:string)=>cardCounts.value.get(id)??0
const manaPeak=computed(()=>Math.max(1,...stats.value.buckets))
const dirty=computed(()=>JSON.stringify(draft.value)!==JSON.stringify(props.initial))
const canSave=computed(()=>!!draft.value.name.trim())
const index=computed(()=>[...unlocked.value].sort((a,b)=>a.mana-b.mana||a.name.localeCompare(b.name,'ru')).map(card=>({card,terms:[card.name,card.text,card.hero?heroNames.value.get(card.hero):'',card.hero?archetypeFor(card.hero)?.name:''].map(s=>s?.toLocaleLowerCase('ru')??'')})))
const pageSize=30,limit=ref(pageSize)
const filtered=computed(()=>{
 const q=query.value.trim().toLocaleLowerCase('ru')
 return index.value.filter(({card:c,terms})=>(!hero.value||c.hero===hero.value)&&(!kind.value||c.type===kind.value)&&(!rarity.value||c.rarity===rarity.value)&&(!mana.value||(mana.value==='7+'?c.mana>=7:c.mana===Number(mana.value)))&&(!q||terms.some(s=>s.includes(q)))).map(e=>e.card)
})
const visible=computed(()=>filtered.value.slice(0,limit.value))
watch([tab,query,hero,kind,mana,rarity],()=>{limit.value=pageSize;if(scroll.value)scroll.value.scrollTop=0})
const canAdd=(card:Card)=>unlockedIds.value.has(card.id)&&draft.value.cards.length<deckLimit&&counts(card.id)<copyLimit(card,draft.value.singleton)
const add=(id:string)=>{draft.value=addDeckCard(catalog,props.roster,draft.value,id)}
const remove=(id:string)=>{draft.value=removeDeckCard(draft.value,id)}
function autoFill(){
 draft.value=fillDeck(catalog,props.roster,draft.value,props.preferred)
 tab.value='deck'
}
function toggleSingleton(e:Event){
 const checked=(e.target as HTMLInputElement).checked
 if(checked&&!stats.value.unique)return
 draft.value={...draft.value,singleton:checked}
}
function back(){if(dirty.value)prompt.value='leave';else emit('back')}
function save(){if(!canSave.value)return;prompt.value=null;emit('save',{...draft.value,cards:[...draft.value.cards]})}
function erase(){if(draft.value.id!==undefined){prompt.value=null;emit('delete',draft.value.id)}}
const schoolNames={ice:'Лёд',fire:'Огонь',nature:'Природа',water:'Вода',arcane:'Магия',shadow:'Тьма',steel:'Сталь'} as const
const rarityNames={common:'Обычная',rare:'Редкая',epic:'Эпическая',legendary:'Легендарная'} as const
const typeNames={unit:'Существо',spell:'Заклинание',weapon:'Оружие',secret:'Секрет'} as const
</script>
<template>
 <section class="screen deck-builder">
  <header class="topbar builder-header"><button class="back" aria-label="Назад" @click="back">‹</button><div><h1>Конструктор</h1><p>Соберите свой набор карт</p></div><span class="builder-count" :class="{complete:stats.total===deckLimit}">{{stats.total}}<small>/{{deckLimit}}</small></span></header>
  <label class="builder-name"><input v-model="draft.name" :maxlength="nameLimit" aria-label="Название колоды" placeholder="Название колоды" autocomplete="off"><span v-if="dirty" aria-label="Есть несохранённые изменения">●</span></label>
  <div class="campaign-tabs builder-tabs" role="group" aria-label="Конструктор колоды"><button :aria-pressed="tab==='collection'" @click="tab='collection'">Карты</button><button :aria-pressed="tab==='deck'" @click="tab='deck'">Колода · {{stats.total}}</button></div>
  <template v-if="tab==='collection'">
   <label class="search builder-search"><span>⌕</span><input v-model="query" aria-label="Поиск карт" placeholder="Название, героиня, способность"></label>
   <div class="builder-filters">
    <select v-model="hero" aria-label="Героиня"><option value="">Все героини</option><option v-for="s in sets" :key="s.id" :value="s.id">{{s.name}}</option></select>
    <select v-model="kind" aria-label="Тип карты"><option value="">Все типы</option><option v-for="(name,id) in typeNames" :key="id" :value="id">{{name}}</option></select>
    <select v-model="rarity" aria-label="Редкость карты"><option value="">Все редкости</option><option v-for="(name,id) in rarityNames" :key="id" :value="id">{{name}}</option></select>
    <select v-model="mana" aria-label="Стоимость маны"><option value="">Мана</option><option v-for="n in [0,1,2,3,4,5,6,'7+']" :key="n" :value="String(n)">{{n}}</option></select>
   </div>
  </template>
  <div ref="scroll" class="builder-scroll">
   <template v-if="tab==='collection'">
    <div class="builder-results"><span>{{filtered.length}} карт</span><button v-if="query||hero||kind||mana||rarity" class="text-button" @click="query='';hero='';kind='';mana='';rarity=''">Сбросить</button></div>
    <div v-if="filtered.length" class="card-grid builder-grid">
     <article v-for="card in visible" :key="card.id" class="builder-card" :class="{chosen:counts(card.id)>0}">
      <button class="card-button builder-card-preview" :aria-label="'Подробнее: '+card.name" @click="detail=card"><CardView :card="card" lazy/></button>
      <div class="copy-stepper">
       <button :aria-label="'Убрать '+card.name" :disabled="counts(card.id)===0" @click="remove(card.id)">−</button>
       <span :class="{filled:counts(card.id)>0}">{{counts(card.id)}} / {{copyLimit(card,draft.singleton)}}</span>
       <button :aria-label="'Добавить '+card.name" :disabled="!canAdd(card)" @click="add(card.id)">+</button>
      </div>
     </article>
    </div>
    <p v-else class="empty">{{unlocked.length?'Нет карт по этим фильтрам.':'Откройте героинь в основной игре, чтобы собрать колоду.'}}</p>
    <button v-if="visible.length<filtered.length" class="ghost builder-more" @click="limit+=pageSize">Показать ещё {{Math.min(pageSize,filtered.length-visible.length)}} · {{visible.length}} / {{filtered.length}}</button>
   </template>
   <template v-else>
    <div class="deck-analysis">
     <div class="analysis-top"><div><h2>Кривая маны</h2><p>{{stats.total?stats.average.toFixed(1).replace('.',',')+' · средняя стоимость':'Добавьте карты для анализа'}}</p></div><b>◆</b></div>
     <div class="mana-curve" aria-label="Распределение карт по стоимости">
      <div v-for="(n,i) in stats.buckets" :key="i" class="mana-column" :aria-label="(i===7?'7 и более':i)+' маны: '+n"><span>{{n}}</span><div><i :style="{height:n?Math.max(5,n/manaPeak*100)+'%':'0%'}"></i></div><small>{{i===7?'7+':i}}</small></div>
     </div>
     <div class="analysis-counts"><span>Существа <b>{{stats.types.unit}}</b></span><span>Заклинания <b>{{stats.types.spell}}</b></span><span>Оружие <b>{{stats.types.weapon}}</b></span><span>Секреты <b>{{stats.types.secret}}</b></span></div>
     <p class="analysis-status"><span>✦ Легендарных: {{stats.legendary}}</span><span :class="{available:stats.unique&&stats.total}">{{stats.total?(stats.unique?'Без повторов':'С повторами'):'Пустая колода'}}</span></p>
    </div>
    <label class="deck-unique builder-unique"><input type="checkbox" :checked="draft.singleton" :disabled="!stats.unique" aria-label="Только уникальные карты" @change="toggleSingleton"><span>Только одна копия каждой карты<small v-if="!stats.unique">Уберите повторы, чтобы включить</small></span></label>
    <div class="section-title builder-list-title"><span>Состав</span><small>{{entries.length}} разных</small></div>
    <div v-if="entries.length" class="deck-entries">
     <article v-for="entry in entries" :key="entry.card.id" :class="['deck-entry',entry.card.rarity,{unavailable:!unlockedIds.has(entry.card.id)}]">
      <button class="deck-entry-main" :aria-label="'Подробнее: '+entry.card.name" @click="detail=entry.card"><img :src="portrait(entry.card.art)" alt="" loading="lazy"><span class="entry-mana">{{entry.card.mana}}</span><span class="entry-label"><b>{{entry.card.name}}</b><small>{{unlockedIds.has(entry.card.id)?typeNames[entry.card.type]:'Карта не открыта'}}</small></span></button>
      <div class="entry-controls"><button :aria-label="'Убрать '+entry.card.name" @click="remove(entry.card.id)">−</button><b>{{entry.count}}</b><button :aria-label="'Добавить '+entry.card.name" :disabled="!canAdd(entry.card)" @click="add(entry.card.id)">+</button></div>
     </article>
    </div>
    <p v-else class="empty">Колода пуста. Добавьте карты из коллекции или заполните автоматически.</p>
    <button v-if="draft.id!==undefined" class="delete-deck" @click="prompt='delete'">Удалить колоду</button>
   </template>
  </div>
  <footer class="builder-footer">
   <p v-if="message" class="builder-warning" role="alert">{{message}}</p>
   <p v-else-if="problem&&stats.total" class="builder-warning">{{problem}} · исправьте перед боем</p>
   <p v-else-if="stats.total<deckLimit" class="builder-hint">{{stats.total?'Можно добавить ещё '+(deckLimit-stats.total)+' карт':'Можно сохранить черновик'}}</p>
   <p v-else class="builder-hint available">Колода готова к бою</p>
   <div class="builder-actions"><button class="ghost" :disabled="stats.total>=deckLimit||!unlocked.length" @click="autoFill">Заполнить</button><button class="gold-button" :disabled="!canSave" @click="save">Сохранить</button></div>
  </footer>
  <div v-if="detail" class="overlay" @click.self="detail=null"><section class="modal detail-modal builder-detail" role="dialog" aria-modal="true" :aria-label="detail.name">
   <button class="close" aria-label="Закрыть" @click="detail=null">×</button><CardView :card="detail" :locked="!unlockedIds.has(detail.id)"/>
   <KeywordNote :card="detail"/><p class="detail-stats">{{typeNames[detail.type]}} · {{detail.school?schoolNames[detail.school]:'Без школы'}}</p>
   <div class="copy-stepper"><button :disabled="!counts(detail.id)" :aria-label="'Убрать '+detail.name" @click="remove(detail.id)">−</button><span>{{counts(detail.id)}} / {{copyLimit(detail,draft.singleton)}}</span><button :disabled="!canAdd(detail)" :aria-label="'Добавить '+detail.name" @click="add(detail.id)">+</button></div>
  </section></div>
  <div v-if="prompt" class="overlay" @click.self="prompt=null"><section class="modal" role="dialog" aria-modal="true">
   <h2>{{prompt==='delete'?'Удалить колоду?':'Сохранить изменения?'}}</h2><p>{{prompt==='delete'?'Карты останутся в коллекции, будет удалён только этот набор.':'Несохранённые изменения будут потеряны.'}}</p>
   <template v-if="prompt==='delete'"><button class="gold-button" @click="erase">Удалить</button><button class="ghost" @click="prompt=null">Отмена</button></template>
   <template v-else><button class="gold-button" :disabled="!canSave" @click="save">Сохранить</button><button class="ghost" @click="emit('back')">Не сохранять</button><button class="text-button" @click="prompt=null">Продолжить редактирование</button></template>
  </section></div>
 </section>
</template>
