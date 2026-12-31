<script setup lang="ts">
import {computed,onBeforeUnmount,ref,shallowRef} from 'vue'
import type {Battle,HandCard,Result,Card} from './model'
import type {ArenaId} from './arena'
import {arenaArt,portrait} from './art'
import {catalog} from './catalog'
import {openingLimit} from './opening'
import CardView from './CardView.vue'
import KeywordNote from './KeywordNote.vue'

const props=defineProps<{battle:Battle;arena:ArenaId;enemyName:string;enemyArt:string;animations:boolean;resolve:(uids:readonly number[])=>Result}>()
const emit=defineEmits<{complete:[Battle];back:[]}>()
const cards=shallowRef<readonly HandCard[]>(props.battle.sides[0].hand)
const selected=ref<number[]>([]),changed=ref<number[]>([])
const phase=ref<'choose'|'returning'|'revealing'>('choose')
const detail=ref<Card|null>(null),error=ref(''),screen=ref<HTMLElement|null>(null)
const limit=computed(()=>openingLimit(props.battle))
const busy=computed(()=>phase.value!=='choose')
let timer:ReturnType<typeof setTimeout>|undefined
function toggle(uid:number){
 if(busy.value)return
 if(selected.value.includes(uid))selected.value=selected.value.filter(id=>id!==uid)
 else if(selected.value.length<limit.value)selected.value=[...selected.value,uid]
 error.value=''
}
function confirm(){
 if(busy.value)return
 const result=props.resolve(selected.value)
 if(!result.ok){error.value=result.reason;return}
 if(!selected.value.length||!props.animations||screen.value?.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches){emit('complete',result.state);return}
 changed.value=cards.value.flatMap((h,i)=>selected.value.includes(h.uid)?[i]:[])
 phase.value='returning'
 timer=setTimeout(()=>{
  cards.value=result.state.sides[0].hand.slice(0,cards.value.length)
  selected.value=[]
  phase.value='revealing'
  timer=setTimeout(()=>emit('complete',result.state),570)
 },240)
}
onBeforeUnmount(()=>{if(timer!==undefined)clearTimeout(timer)})
</script>
<template>
 <section ref="screen" class="screen opening-screen" :class="phase" :style="{'--opening-arena':'url('+arenaArt(arena)+')'}" :aria-busy="busy">
  <header class="opening-top">
   <button class="back" aria-label="Назад к кампании" :disabled="busy" @click="emit('back')">‹</button>
   <div class="opening-opponent"><img :src="portrait(enemyArt)" alt=""><div><small>Противник</small><b>{{enemyName}}</b><span><i class="opening-heart">♥</i> {{battle.sides[1].health}}<template v-if="battle.sides[1].armor"> · {{battle.sides[1].armor}} брони</template></span></div></div>
  </header>
  <div class="opening-scroll">
   <div class="opening-heading"><h1>Стартовая рука</h1><p v-if="limit">Коснитесь карт, которые хотите заменить.</p><p v-else>В колоде нет запасных карт для замены.</p></div>
   <div class="opening-grid" :class="'count-'+cards.length">
    <article v-for="(h,i) in cards" :key="i" class="opening-item" :class="{marked:selected.includes(h.uid),changed:changed.includes(i)}" :style="{'--deal-delay':i*85+'ms'}">
     <button class="opening-card" :aria-label="'Заменить: '+catalog[h.card].name" :aria-pressed="selected.includes(h.uid)" :disabled="busy||(!selected.includes(h.uid)&&selected.length>=limit)" @click="toggle(h.uid)">
      <CardView :card="catalog[h.card]"/>
      <span v-if="selected.includes(h.uid)" class="replace-ring" aria-hidden="true">↻</span>
     </button>
     <div class="opening-card-actions">
      <button class="opening-select" :disabled="busy||(!selected.includes(h.uid)&&selected.length>=limit)" :aria-label="(selected.includes(h.uid)?'Оставить: ':'Выбрать: ')+catalog[h.card].name" @click="toggle(h.uid)"><span v-if="phase==='revealing'&&changed.includes(i)">Новая карта</span><span v-else>{{selected.includes(h.uid)?'↻ Отменить':'Заменить'}}</span></button>
      <button class="opening-info" :disabled="busy" :aria-label="'Подробнее: '+catalog[h.card].name" @click="detail=catalog[h.card]">i</button>
     </div>
    </article>
   </div>
  </div>
  <footer class="opening-footer">
   <div class="opening-summary" aria-live="polite"><span>{{phase==='returning'?'Возвращаем карты…':phase==='revealing'?'Новая стартовая рука':'Выбрано для замены'}}</span><b v-if="phase==='choose'">{{selected.length}} / {{limit}}</b></div>
   <p v-if="error" role="alert">{{error}}</p>
   <button class="gold-button opening-confirm" aria-label="Подтвердить стартовую руку" :disabled="busy" @click="confirm">{{busy?'Подготовка…':selected.length?'Заменить '+selected.length+' и в бой':'Оставить карты и в бой'}}</button>
  </footer>
  <div v-if="detail" class="overlay" @click.self="detail=null"><section class="modal detail-modal opening-detail" role="dialog" aria-modal="true" :aria-label="detail.name"><button class="close" aria-label="Закрыть" @click="detail=null">×</button><CardView :card="detail"/><KeywordNote :card="detail"/></section></div>
 </section>
</template>
