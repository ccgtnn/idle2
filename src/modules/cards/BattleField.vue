<script setup lang="ts">
import {computed,ref,shallowRef} from 'vue'
import {catalog} from './catalog'
import {training,trainingOpponent} from './scenario'
import {dispatch} from './engine'
import {aims,attackTargets,sameTarget} from './targets'
import {portrait} from './art'
import {type Command,type HeroStars,type Settings,type Slot,type Target,type Card} from './model'
import CardView from './CardView.vue'
import UnitToken from './UnitToken.vue'
const props=defineProps<{roster:readonly HeroStars[];settings:Settings}>()
const emit=defineEmits<{back:[]}>()
const state=shallowRef(training(props.roster)),selectedHand=ref<number|null>(null),attacker=ref<Slot|null>(null),placement=ref<Slot|null>(null),message=ref(''),inspected=ref<Card|null>(null),confirm=ref(false)
const player=computed(()=>state.value.sides[0]),enemy=computed(()=>state.value.sides[1])
const chosen=computed(()=>{const h=player.value.hand.find(h=>h.uid===selectedHand.value);return h?catalog[h.card]:null})
const legal=computed<Target[]>(()=>attacker.value!==null?attackTargets(catalog,state.value,0,attacker.value):chosen.value?.aim?aims(state.value,0,chosen.value.aim):[])
const hint=computed(()=>message.value||(!chosen.value&&attacker.value===null?'Выберите карту или готовое существо':attacker.value!==null?'Выберите цель атаки':chosen.value?.type==='unit'&&placement.value===null?'Выберите свободную ячейку':'Выберите цель'))
const ready=(slot:Slot)=>attackTargets(catalog,state.value,0,slot).length>0
function clear(){selectedHand.value=null;attacker.value=null;placement.value=null;message.value=''}
function run(cmd:Command){
 const r=dispatch(catalog,state.value,cmd)
 if(!r.ok){message.value=r.reason;return false}
 state.value=r.state;clear();return true
}
function isTarget(t:Target){return legal.value.some(a=>sameTarget(a,t))&&(attacker.value!==null||chosen.value?.type==='spell'||placement.value!==null)}
function selectHand(uid:number){
 if(state.value.winner!==null)return
 if(selectedHand.value===uid){clear();return}
 clear();const h=player.value.hand.find(h=>h.uid===uid)!
 if(catalog[h.card].mana>player.value.mana){inspected.value=catalog[h.card];message.value='Недостаточно маны';return}
 selectedHand.value=uid
}
function play(target?:Target){
 if(selectedHand.value===null)return
 const cmd:Command={kind:'play',side:0,hand:selectedHand.value,slot:placement.value??undefined,target}
 run(cmd)
}
function own(slot:Slot){
 if(state.value.winner!==null)return
 const u=player.value.board[slot]
 if(chosen.value?.type==='unit'&&!u){
  placement.value=slot;message.value=''
  if(!chosen.value.aim||legal.value.length===0)play()
  return
 }
 if(u){clear();if(ready(slot))attacker.value=slot;else inspected.value=catalog[u.card]}
}
function target(t:Target){
 if(state.value.winner!==null)return
 if(isTarget(t)){if(attacker.value!==null)run({kind:'attack',side:0,slot:attacker.value,target:t});else play(t)}
 else if(t.kind==='unit'){const u=state.value.sides[t.side].board[t.slot];if(u)inspected.value=catalog[u.card]}
}
function end(){
 confirm.value=false
 if(run({kind:'end',side:0}))state.value=trainingOpponent(state.value)
}
function restart(){state.value=training(props.roster);clear()}
const rows=[[0,1,2,3],[4,5,6,7]] as const
</script>
<template>
 <section class="screen battle-screen">
  <header class="topbar battle-top"><button class="back" aria-label="В меню" @click="emit('back')">‹</button><div><h1>Тайный орден</h1><p>Ход {{Math.ceil(state.turn/2)}} · Учебный бой</p></div><button class="ghost" @click="restart">↻</button></header>
  <div class="battle-board" :style="{backgroundImage:'linear-gradient(#081018c7,#101d18c2),url('+portrait('cultist')+')'}">
   <button class="fighter enemy-fighter" :class="{targetable:isTarget({kind:'hero',side:1})}" @click="target({kind:'hero',side:1})">
    <img :src="portrait('cultist')" alt=""><span>Орден<small>{{enemy.hand.length}} карт в руке</small></span><b class="hero-hp">{{enemy.health}} ♥</b><b class="hero-mana">{{enemy.mana}}/{{enemy.maxMana}}</b>
   </button>
   <div v-for="(row,r) in rows" :key="'e'+r" class="board-row" :class="{rowtarget:isTarget({kind:'row',side:1,row:r as 0|1})}">
    <button v-for="slot in row" :key="slot" class="board-slot" :class="{targetable:isTarget({kind:'unit',side:1,slot})}" :aria-label="'Враг '+(slot+1)" @click="target({kind:'unit',side:1,slot})">
     <UnitToken v-if="enemy.board[slot]" :unit="enemy.board[slot]!"/><span v-else class="slot-empty"></span>
    </button>
    <button v-if="isTarget({kind:'row',side:1,row:r as 0|1})" class="row-pick" @click="target({kind:'row',side:1,row:r as 0|1})">Выбрать ряд</button>
   </div>
   <div class="field-divider"><i></i><span>✦</span><i></i></div>
   <div v-for="(row,r) in rows" :key="'p'+r" class="board-row">
    <button v-for="slot in row" :key="slot" class="board-slot" :class="{ready:ready(slot),chosen:attacker===slot||placement===slot,placeable:chosen?.type==='unit'&&!player.board[slot]}" :aria-label="'Ваш отряд '+(slot+1)" @click="own(slot)">
     <UnitToken v-if="player.board[slot]" :unit="player.board[slot]!"/><span v-else class="slot-empty">+</span>
    </button>
   </div>
   <div class="fighter player-fighter"><img :src="portrait('ssr46')" alt=""><span>Вы<small>{{player.deck.length}} карт в колоде</small></span><b class="hero-hp">{{player.health}} ♥</b><b class="hero-mana">{{player.mana}}/{{player.maxMana}}</b></div>
  </div>
  <div class="battle-controls"><p v-if="settings.hints||message" role="status">{{hint}}</p><button v-if="chosen||attacker!==null" class="ghost" @click="clear">Отмена</button><button class="gold-button end-turn" :disabled="state.winner!==null" @click="settings.confirmEnd?confirm=true:end()">Конец хода</button></div>
  <div class="hand" aria-label="Ваша рука">
   <button v-for="h in player.hand" :key="h.uid" class="hand-card" :class="{selected:selectedHand===h.uid,unaffordable:catalog[h.card].mana>player.mana}" :aria-label="catalog[h.card].name" @click="selectHand(h.uid)"><CardView :card="catalog[h.card]" compact/></button>
  </div>
  <button v-if="chosen" class="text-link" @click="inspected=chosen">Посмотреть карту · {{chosen.name}}</button>
  <div v-if="confirm" class="overlay" @click.self="confirm=false"><section class="modal"><h2>Завершить ход?</h2><button class="gold-button" @click="end">Да</button><button class="ghost" @click="confirm=false">Продолжить ход</button></section></div>
  <div v-if="inspected" class="overlay" @click.self="inspected=null"><section class="modal detail-modal" role="dialog" aria-modal="true"><button class="close" @click="inspected=null" aria-label="Закрыть">×</button><CardView :card="inspected"/><div class="detail-info"><h2>{{inspected.name}}</h2><p>{{inspected.text}}</p></div></section></div>
  <div v-if="state.winner!==null" class="overlay"><section class="modal result-modal"><div class="emblem">✦</div><h2>{{state.winner===0?'Победа':state.winner===1?'Поражение':'Ничья'}}</h2><p>Учебный бой завершён</p><button class="gold-button" @click="restart">Сыграть снова</button><button class="ghost" @click="emit('back')">В меню</button></section></div>
 </section>
</template>
