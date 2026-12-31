<script setup lang="ts">
import {computed} from 'vue'
import {campaignStages,campaignChapters,chapterMeta,chapterStages,chapterInfo,previousChapter,stageMeta,stageStatus,type ChapterId,type CampaignProgress,type StageId} from './campaign'
import {portrait,heroToolArt} from './art'
import {heroPowers} from './hero'
const props=defineProps<{progress:CampaignProgress;stage:StageId}>()
const emit=defineEmits<{select:[StageId];chapter:[ChapterId]}>()
const current=computed(()=>stageMeta(props.stage)??campaignStages[0])
const power=computed(()=>heroPowers[current.value.power])
const chapter=computed(()=>chapterMeta(current.value.chapter))
const stages=computed(()=>chapterStages(chapter.value.id))
const info=computed(()=>chapterInfo(props.progress,chapter.value.id))
const chapters=computed(()=>campaignChapters.map(c=>({...c,...chapterInfo(props.progress,c.id)})))
const total=computed(()=>info.value.cleared)
</script>
<template>
 <div class="campaign-chapter">
  <nav class="chapter-switch" aria-label="Главы кампании">
   <button v-for="c in chapters" :key="c.id" :aria-label="'Глава '+c.number+' · '+c.name" :aria-pressed="chapter.id===c.id" :class="{locked:c.locked}" @click="emit('chapter',c.id)" :style="{backgroundImage:'linear-gradient(90deg,#080f1be8,#080f1b80),url('+portrait(c.art)+')'}">
    <span class="chapter-number">Глава {{c.number}} <span v-if="c.locked">· 🔒</span></span>
    <strong>{{c.name}}</strong>
    <small>{{c.cleared}} / {{c.total}}</small>
   </button>
  </nav>
  <div class="chapter-heading">
   <div><h2>{{chapter.name}}</h2><p>{{info.locked?'Сначала завершите главу '+previousChapter(chapter.id)?.number:total===info.total?chapter.completed:chapter.description}}</p></div>
   <b aria-label="Пройдено сражений">{{total}} / {{info.total}}</b>
  </div>
  <div class="chapter-progress" role="progressbar" aria-label="Прогресс главы" :aria-valuemin="0" :aria-valuemax="info.total" :aria-valuenow="total"><i :style="{width:100*total/info.total+'%'}"></i></div>
  <div class="stage-grid" :class="{'rift-stages':chapter.id==='rift'}" aria-label="Сражения главы">
   <button v-for="(s,i) in stages" :key="s.id" :class="['stage-choice',stageStatus(progress,s.id),{selected:stage===s.id}]" :aria-label="s.name+' · '+(stageStatus(progress,s.id)==='cleared'?'пройдено':stageStatus(progress,s.id)==='available'?'доступно':'закрыто')" :aria-pressed="stage===s.id" :disabled="stageStatus(progress,s.id)==='locked'" @click="emit('select',s.id)">
    <img :src="portrait(s.art)" alt="" draggable="false">
    <span class="stage-index">{{i+1}}</span><span class="stage-state">{{stageStatus(progress,s.id)==='cleared'?'✓':stageStatus(progress,s.id)==='locked'?'🔒':'›'}}</span>
    <span class="stage-name">{{s.name}}</span>
   </button>
  </div>
  <article class="boss-card" :style="{backgroundImage:'linear-gradient(90deg,#0a1420 0%,#0a1420 39%,#0a1420bb 57%,#0a142033 100%),url('+portrait(current.art)+')'}">
   <p class="boss-role">{{current.role}}</p><h2>{{current.name}}</h2>
   <div class="boss-stats"><span>♥ {{current.health}}</span><span v-if="current.armor">⛨ {{current.armor}}</span><span>{{current.deck.length}} карт</span></div>
   <p class="boss-intro">{{current.intro}}</p>
  </article>
  <div class="boss-ability">
   <img :src="heroToolArt(power.art)" alt="">
   <div><b>{{power.name}} <span class="boss-cost">◆ {{power.cost}}</span></b><p>{{power.text}}</p></div>
  </div>
  <p class="boss-tactic">{{current.tactic}}</p>
 </div>
</template>
