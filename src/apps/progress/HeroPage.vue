<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {roster,maxStars,ceiling,starLabel,type Id} from '../../modules/heroes'
import {pool} from '../../modules/summon'
import {portrait,photo} from './album'
import type {Progress} from './session'
import type {Game} from './settle'
import Forge from './Forge.vue'
import GildedFrame from './GildedFrame.vue'
import HeroFlare from './HeroFlare.vue'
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
const direction=ref(0)
const heading=ref<HTMLElement>(),art=ref<HTMLDialogElement>(),busy=ref(false)
const info=computed(()=>roster[hero.value])
const photos=ref(new Set<Id>())
const alternate=computed(()=>photo(hero.value))
const selected=computed(()=>photos.value.has(hero.value))
const picture=computed(()=>selected.value && alternate.value || portrait(hero.value))
function selectPhoto(enabled:boolean){
 if(enabled && alternate.value)photos.value.add(hero.value)
 else photos.value.delete(hero.value)
}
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
 direction.value=0
 tab.value=name
 emit('top')
}
function move(step:number){
 const id=deck.value[at.value+step]
 if(!id||busy.value||smith.value||art.value?.open)return
 direction.value=step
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
  <div class="folio" :key="hero+tab" :style="{'--from':direction*18+'px'}">
   <p role="alert" v-if="progress.warning.value">{{progress.warning.value}}</p>
   <Forge v-if="smith" :progress="progress" :now="now" :initial-slot="slot" @busy="lock"/>
   <template v-else-if="tab==='Героиня'">
    <button class="portrait" :aria-label="'Открыть портрет · '+info.name" @click="art?.showModal()">
     <img :src="picture" alt="">
     <GildedFrame/>
     <HeroFlare v-if="unit" :value="unit.level+'-'+unit.breaks.length"/>
     <span class="rank">{{info.rarity}}</span>
     <svg class="expand" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 10V5H10M14 5H19V10M19 14V19H14M10 19H5V14"/></svg>
     <span class="caption"><strong>{{pool[hero].faction}}</strong>{{info.kind}} · {{info.role}}</span>
    </button>
    <dialog ref="art" class="full-art" :aria-label="info.name" @click="art?.close()"
     @keydown.left.stop.prevent="selectPhoto(false)" @keydown.right.stop.prevent="selectPhoto(true)">
     <img :src="picture" :alt="info.name">
     <div v-if="alternate" class="photo-switch" role="group" aria-label="Вариант портрета" @click.stop>
      <button :aria-pressed="!selected" @click="selectPhoto(false)">Арт</button>
      <button :aria-pressed="selected" @click="selectPhoto(true)">Фото</button>
     </div>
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
   <HeroSkills v-else-if="tab==='Навыки'" :hero="hero" illustrated/>
   <GearPanel v-else-if="unit" v-model:slot="slot" @forge="forge(true)" :hero="hero" :progress="progress" @busy="lock"/>
  </div>
 </div>
</template>
<style scoped>
.hero-profile{
 --accent:#ffcb60;--halo:color-mix(in srgb,var(--accent) 24%,transparent);
 --enamel:color-mix(in srgb,var(--accent) 16%,#0c172d);
 --gold:linear-gradient(#fff1ba,#ffd779 26%,#e8b458 65%,#c6883a);
 min-height:100%;overflow-x:clip;background:radial-gradient(ellipse at 50% 20%,var(--halo),transparent 46%),linear-gradient(#080d20b8,#101932c9 50%,#060d20ef);
 font-variant-numeric:tabular-nums
}
.hero-profile[data-rank=SR]{--accent:#dda2ff}.hero-profile[data-rank=R]{--accent:#86dfff}
.hero-profile header{
 z-index:3;padding-inline:8px;background:radial-gradient(ellipse at 50% -70%,var(--halo),transparent 78%),linear-gradient(#11203b,#080e21);
 border-bottom-color:#997443;box-shadow:0 2px #060b1a,0 6px 18px #030616aa
}
.hero-profile .profilebar{gap:1px}
.profilebar h2{text-align:center;font:700 clamp(18px,5.8vw,25px)/1.12 Georgia,serif;outline:none;overflow-wrap:anywhere;color:#fff1cb;text-shadow:0 1px 2px #0a0f24,0 0 15px var(--halo)}
.profilebar small,.caption strong,.hero-profile :deep(.upgrade>strong:first-child){display:flex;align-items:center;justify-content:center;gap:7px}
.profilebar small{font:12px system-ui;color:var(--accent);margin-top:4px;letter-spacing:1px}
.profilebar small::before,.profilebar small::after,.caption strong::before,.caption strong::after,.hero-profile :deep(.upgrade>strong:first-child)::before,.hero-profile :deep(.upgrade>strong:first-child)::after{
 content:"";flex:0 1 48px;height:9px;background:linear-gradient(90deg,#cb8e3a33,#ffe8a5);clip-path:polygon(0 50%,66% 40%,84% 20%,76% 50%,84% 80%,66% 60%,0 50%,88% 50%,94% 0,100% 50%,94% 100%,88% 50%)
}
.profilebar small::after,.caption strong::after,.hero-profile :deep(.upgrade>strong:first-child)::after{transform:scaleX(-1)}
.profilebar:not(.workshop) small{white-space:nowrap}
.workshop small::before,.workshop small::after{display:none}
.profilebar small::before,.profilebar small::after{flex-basis:30px;height:7px}
.hero-profile .profilebar button:not([data-item]){flex-shrink:0;background:radial-gradient(ellipse at top,#293f5a,#0b1429 72%);border-color:#b99158;box-shadow:inset 0 0 0 3px #0a1428,inset 0 0 0 4px #b68a504f;color:#ffe0a0}
.workshop{padding-bottom:8px}
.hero-profile .profilebar button:nth-child(2),.hero-profile .profilebar button:nth-child(4){background:none;border:0;box-shadow:none;font:32px/1 Georgia,serif}
.hero-profile nav button{padding-inline:2px}
.hero-profile nav button:last-child{flex:1.23}
.hero-profile header nav button[aria-pressed=true]{color:#fff1ce;text-shadow:0 0 8px var(--accent);box-shadow:inset 0 -2px var(--accent);background:radial-gradient(ellipse at 50% 115%,var(--halo),transparent 75%)}
.hero-profile nav button[aria-pressed=true]::after{background:var(--accent);border-color:#fff7c7;box-shadow:0 0 9px var(--accent)}
.hero-profile button:disabled{opacity:.48}
.folio{padding:15px 12px max(16px,env(safe-area-inset-bottom))}
.hero-profile .folio .portrait{
 display:block;position:relative;isolation:isolate;width:100%;height:clamp(182px,32dvh,312px);overflow:hidden;
 padding:0;margin-bottom:10px;border:1px solid #f4d288;border-radius:13px;background:#101c30;
 box-shadow:0 0 0 2px #071122,0 0 0 3px #c9935066,0 4px 22px var(--halo)
}
.portrait img,.portrait::after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 18%;z-index:-1}
.portrait::after{content:"";background:linear-gradient(transparent 46%,#070d2633 59%,#060a1bee 96%);box-shadow:inset 0 0 26px #06102298}
.rank,.expand{position:absolute;top:23px;border:1px solid #e3b962;color:var(--accent);box-shadow:0 2px 6px #02081988,inset 0 0 0 2px #09132a}
.rank{
 left:23px;font:700 16px Georgia,serif;letter-spacing:1px;min-width:31px;padding:6px 5px 10px;
 border-radius:6px 6px 50% 50%;text-shadow:0 0 9px var(--accent);background:linear-gradient(#07122c,var(--enamel))
}
.rank::after{content:"";position:absolute;left:50%;bottom:-5px;transform:translateX(-50%) rotate(45deg);width:7px;height:7px;border:1px solid #ffeaac;background:var(--accent);box-shadow:0 0 6px var(--accent)}
.expand{right:23px;color:#fff6db;width:32px;height:32px;padding:4px;border-radius:50%;background:#09162ec7}
.caption{position:absolute;inset:auto 12px 12px;color:#f3f6ff;font-size:14px;text-shadow:0 1px 4px #02051a}
.caption strong{font:700 clamp(17px,5vw,21px)/1.35 Georgia,serif;color:color-mix(in srgb,var(--accent) 80%,white)}
.caption strong::before,.caption strong::after{flex-basis:36px;filter:drop-shadow(0 1px 2px #000)}
.full-art{background:#050a16;padding:0;border:0;width:min(100%,620px);max-width:100%;max-height:100dvh}
.full-art::backdrop{background:#040914f5}
.full-art img{display:block;width:100%;height:100dvh;object-fit:contain}
.full-art > button{position:absolute;right:10px;top:max(10px,env(safe-area-inset-top));width:44px}
.note,.preview{text-align:center}
.note{color:#b9cce0;font-size:13px;margin:6px 0}
.photo-switch{position:absolute;bottom:max(12px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;padding:3px;background:#080f20ed;border:1px solid #b69961;border-radius:28px}
.full-art .photo-switch button{width:84px;min-height:44px;border-radius:24px;border:0;background:transparent;color:#fff1ce;box-shadow:none}
.full-art .photo-switch button[aria-pressed=true]{background:linear-gradient(#fff0be,#d6aa62);color:#241704;text-shadow:none}
.preview button{width:100%}
.hero-profile :deep(.quantities button){border-radius:7px;background:linear-gradient(#20314e,#0e1a30);border-color:#867455;box-shadow:inset 0 0 0 2px #06091680}
.hero-profile :deep(.quantities button[aria-pressed=true]){background:var(--gold);color:#281b0f;border-color:#ffeba9;box-shadow:inset 0 0 0 2px #a66e2d}
.hero-profile :deep(.upgrade h4){color:#ffdfa1;font-family:Georgia,serif;font-size:17px}
.hero-profile :deep(.price){background:linear-gradient(90deg,transparent,#1928439c 20%,#1928439c 80%,transparent);padding:3px 6px;border-block:1px solid #b4c4e013}
.hero-profile :deep(.upgrade .raise:enabled),.hero-profile .preview button,.hero-profile :deep(.gear .detail button.gold){
 position:relative;overflow:hidden;background:var(--gold);border:1px solid #fff2bf;border-radius:10px;color:#2a1c14;
 box-shadow:inset 0 0 0 2px #b77b2c,inset 0 0 0 3px #ffea9c,0 3px 12px #040b17,0 0 18px #ffd98124;
 font:700 16px Georgia,serif;text-shadow:0 1px #fff5bc95;padding-inline:24px
}
.hero-profile :deep(.raise:enabled)::before,.hero-profile :deep(.raise:enabled)::after,.preview button::before,.preview button::after{
 content:"";position:absolute;left:10px;top:50%;margin-top:-9px;width:12px;height:18px;clip-path:polygon(50% 0,63% 38%,100% 50%,63% 62%,50% 100%,37% 62%,0 50%,37% 38%);background:#805225
}
.hero-profile :deep(.raise:enabled)::after,.preview button::after{left:auto;right:10px}
@media(prefers-reduced-motion:no-preference){
 .folio{animation:open-card .32s cubic-bezier(.15,.72,.18,1)}
 .hero-profile :deep(.upgrade [role=status]){animation:notify .52s ease-out}
 .hero-profile header nav button[aria-pressed=true]::after{animation:ignite .44s ease-out}
 @keyframes open-card{from{opacity:.3;transform:translate(var(--from),5px)}}
 @keyframes ignite{from{box-shadow:0 0 20px 5px var(--accent)}}
 @keyframes notify{from{opacity:.2;transform:translateY(6px);text-shadow:0 0 12px #80ffca}}
}
</style>
