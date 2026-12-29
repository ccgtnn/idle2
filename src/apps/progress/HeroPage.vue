<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {roster,maxStars,ceiling,starLabel,type Id} from '../../modules/heroes'
import {pool} from '../../modules/summon'
import {portrait} from './album'
import type {Progress} from './session'
import type {Game} from './settle'
import Forge from './Forge.vue'
import GearPanel from './GearPanel.vue'
import Upgrade from './Upgrade.vue'
import HeroStats from './HeroStats.vue'
import HeroSkills from './HeroSkills.vue'

const props=defineProps<{game:Game,progress:Progress,now:()=>number,initial:Id,cards:Id[],fromAltar:boolean}>()
const emit=defineEmits<{back:[],close:[],altar:[],top:[],busy:[value:boolean]}>()
const tabs=['Героиня','Навыки','Экипировка'] as const
type Tab=typeof tabs[number]
const tab=ref<Tab>('Героиня'),hero=ref(props.initial),smith=ref(false)
const pieces=props.game.forge?.items
const slot=ref(pieces?.find(x=>x.owner===hero.value)?.slot??pieces?.find(x=>!x.owner)?.slot??0)
const heading=ref<HTMLElement>(),art=ref<HTMLDialogElement>(),busy=ref(false)
const info=computed(()=>roster[hero.value])
const unit=computed(()=>props.game.party?.book[hero.value])
const nextCap=computed(()=>ceiling((unit.value?.stars??0)+1))
const deck=computed(()=>tab.value==='Экипировка'?props.cards.filter(id=>props.game.party?.book[id]):props.cards)
const at=computed(()=>deck.value.indexOf(hero.value))
const backLabel=computed(()=>tab.value!=='Героиня'?'К героине':props.fromAltar?'К результатам призыва':'К коллекции')
function lock(value:boolean){
 busy.value=value
 emit('busy',value)
}
function show(name:Tab){
 if(busy.value)return
 tab.value=name
 emit('top')
}
function move(step:number){
 const id=deck.value[at.value+step]
 if(!id||busy.value||smith.value||art.value?.open)return
 hero.value=id
 emit('top')
}
function forge(open:boolean){
 smith.value=open
 emit('top')
}
function back(){
 if(busy.value)return
 if(smith.value)forge(false)
 else if(tab.value!=='Героиня')show('Героиня')
 else emit('back')
}
defineExpose({back})
onMounted(()=>heading.value?.focus({preventScroll:true}))
</script>
<template>
 <div class="hero-profile" :data-rank="info.rarity" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
  <header v-if="smith">
   <div class="profilebar workshop">
    <button aria-label="К экипировке" :disabled="busy" @click="back">←</button>
    <h2>Кузница<small>{{info.name}} · Экипировка</small></h2>
    <button aria-label="Закрыть" :disabled="busy" @click="emit('close')">✕</button>
   </div>
  </header>
  <header v-else>
   <div class="profilebar">
    <button :aria-label="backLabel" :disabled="busy" @click="back">←</button>
    <button aria-label="Предыдущая героиня" :disabled="busy||at<=0" @click="move(-1)">‹</button>
    <h2 tabindex="-1" ref="heading" aria-live="polite">{{info.name}}<small>{{at+1}} / {{deck.length}}</small></h2>
    <button aria-label="Следующая героиня" :disabled="busy||at>=deck.length-1" @click="move(1)">›</button>
    <button aria-label="Закрыть" :disabled="busy" @click="emit('close')">✕</button>
   </div>
   <nav aria-label="Карточка героини">
    <button v-for="name of tabs" :key="name" :aria-pressed="tab===name" :disabled="busy||(!unit&&name==='Экипировка')" @click="show(name)">{{name}}</button>
   </nav>
  </header>
  <div class="folio" :key="hero">
   <p role="alert" v-if="progress.warning.value">{{progress.warning.value}}</p>
   <Forge v-if="smith" :progress="progress" :now="now" :initial-slot="slot" @busy="lock"/>
   <template v-else-if="tab==='Героиня'">
    <button class="portrait" :aria-label="'Открыть портрет · '+info.name" @click="art?.showModal()">
     <img :src="portrait(hero)" alt="">
     <span class="rank">{{info.rarity}}</span>
     <span class="expand" aria-hidden="true">⤢</span>
     <span class="caption"><strong>{{pool[hero].faction}}</strong>{{info.kind}} · {{info.role}}</span>
    </button>
    <dialog ref="art" class="full-art" :aria-label="info.name" @click="art?.close()">
     <img :src="portrait(hero)" :alt="info.name">
     <button aria-label="Закрыть портрет">✕</button>
    </dialog>
    <template v-if="unit">
     <Upgrade :hero="hero" :game="game" :progress="progress" @busy="lock"/>
     <p class="note">{{unit.stars===maxStars(hero)?'Следующая копия даст один осколок.':'Следующая копия → '+starLabel(unit.stars+1)+' · предел ур. '+(nextCap===Infinity?'∞':nextCap)}}</p>
    </template>
    <div v-else class="preview">
     <strong>Характеристики на 1-м уровне</strong>
     <HeroStats :hero="hero" :game="game"/>
     <p>{{info.rarity==='R'?'Доступна в призывах.':'Доступна в призывах и сундуках '+info.rarity+'.'}}</p>
     <button @click="emit('altar')">К алтарю ›</button>
    </div>
   </template>
   <HeroSkills v-else-if="tab==='Навыки'" :hero="hero"/>
   <GearPanel v-else-if="unit" v-model:slot="slot" @forge="forge(true)" :hero="hero" :progress="progress" @busy="lock"/>
  </div>
 </div>
</template>
<style scoped>
.hero-profile{--accent:#ffcf78;min-height:100%;background:linear-gradient(transparent,#091528b0)}
.hero-profile[data-rank=SR]{--accent:#d7a5ff}.hero-profile[data-rank=R]{--accent:#91cdff}
.hero-profile header{padding-inline:8px}
.hero-profile .profilebar{gap:1px}
.profilebar h2{text-align:center;font:700 clamp(17px,5.5vw,23px)/1.05 Georgia,serif;outline:none;overflow-wrap:anywhere}
.profilebar small{display:block;font:12px system-ui;color:var(--accent);margin-top:4px;letter-spacing:1px}
.profilebar button{flex-shrink:0}
.workshop{padding-bottom:8px}
.hero-profile .profilebar button:nth-child(2),.hero-profile .profilebar button:nth-child(4){background:none;border:0;font:30px/1 Georgia,serif}
.hero-profile nav button{padding-inline:2px}
.hero-profile nav button:last-child{flex:1.23}
.hero-profile button:disabled{opacity:.45}
.folio{padding:14px 12px max(16px,env(safe-area-inset-bottom))}
.hero-profile .folio .portrait{display:block;position:relative;isolation:isolate;width:100%;height:clamp(182px,32dvh,312px);overflow:hidden;padding:0;margin-bottom:12px;border-color:var(--accent);border-radius:16px;background:#101c30;box-shadow:0 5px 18px #02091f99}
.portrait img,.portrait::after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 13%;z-index:-1}
.portrait::after{content:"";background:linear-gradient(transparent 52%,#08142961 69%,#071226fa 100%);box-shadow:inset 0 0 0 4px #06102240,inset 0 0 0 5px #ffdb992e;border-radius:inherit}
.rank,.expand{position:absolute;top:9px;background:#09172edf;color:var(--accent);border:1px solid currentColor}
.rank{left:10px;font:700 16px Georgia,serif;letter-spacing:1px;padding:5px 9px;border-radius:8px}
.expand{right:10px;color:#fff6db;font:22px/30px system-ui;width:30px;border-radius:50%}
.caption{position:absolute;inset:auto 8px 11px;color:#f3f6ff;font-size:14px;text-shadow:0 1px 4px #02051a}
.caption strong{display:block;font:700 20px/1.3 Georgia,serif;color:var(--accent)}
.full-art{background:#050a16;padding:0;border:0;width:min(100%,620px);max-width:100%;max-height:100dvh}
.full-art::backdrop{background:#040914f5}
.full-art img{display:block;width:100%;height:100dvh;object-fit:contain}
.full-art button{position:absolute;right:10px;top:max(10px,env(safe-area-inset-top));width:44px}
.note,.preview{text-align:center}
.folio .skill-list{background:#0b182bcc;padding:14px;border:1px solid #556987;border-radius:15px}
.note{color:#b9cce0;font-size:13px;margin:5px 0}
.preview button{width:100%}
.hero-profile :deep(.quantities button[aria-pressed=true]){background:linear-gradient(#ffe7a0,#c29650);color:#281b0f}
.hero-profile :deep(.upgrade .raise:enabled){box-shadow:inset 0 0 0 2px #f9d894,0 4px 10px #080f1d}
@media(prefers-reduced-motion:no-preference){
.folio{animation:open-card .24s ease-out}
@keyframes open-card{from{opacity:.4;transform:translateY(5px)}}
}
</style>
