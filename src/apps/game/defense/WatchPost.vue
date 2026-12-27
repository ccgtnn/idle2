<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue'
import {defenders,passive,type Recruit,type Watch} from '../../../modules/defense'
const props=defineProps<{run:Watch,pos:number,browse?:boolean,preferred?:number}>()
const emit=defineEmits<{choose:[hero:Recruit],close:[],change:[],preview:[hero?:Recruit]}>()
function runName(){return props.run.team.find(h=>h.i===props.preferred)?.name??''}
const query=ref(runName()),category=ref('Все'),cheap=ref(false),selected=ref<Recruit>()
const scroller=ref<HTMLElement>()
const run=props.run,post=run.world.units[props.pos]
const revision=ref(0)
const gold=computed(()=>run.view.gold)
const normalize=(s:string)=>s.toLowerCase().trim().replaceAll('ё','е')
const results=computed(()=>{
 const q=normalize(query.value)
 return run.team.filter(h=>{
  const d=defenders[h.i],tag=category.value
  if(tag!=='Все'&&!(tag==='Поддержка'?passive(h.i):d.key.startsWith(tag+'-')))return false
  if(cheap.value&&(!run.free(h)||d.cost>gold.value))return false
  return !q||normalize([h.name,d.key,d.role,d.base,...d.paths.flat()].join(' ')).includes(q)
 }).sort((a,b)=>Number(normalize(b.name)===q)-Number(normalize(a.name)===q)||defenders[a.i].cost-defenders[b.i].cost||a.i-b.i)
})
watch(results,heroes=>{
 selected.value=heroes.find(h=>h.i===selected.value?.i)??heroes[0]
 nextTick(()=>{if(scroller.value)scroller.value.scrollLeft=0})
},{immediate:true})
watch(selected,h=>emit('preview',h),{immediate:true})
const card=computed(()=>defenders[post?.i??selected.value?.i??-1])
const postHero=computed(()=>run.team.find(h=>h.i===post?.i))
const rarity=(i:number)=>defenders[i].key.split('-')[0]
function buy(){if(selected.value&&run.place(props.pos,selected.value.i))emit('close')}
function improve(i:number){if(run.improve(props.pos,i)){revision.value++;emit('change')}}
</script>
<template>
<div class="shop30" :data-revision="revision">
 <header class="shop-head" :class="{browsing:browse}">
  <div v-if="!browse"><h3>{{post?'Защитница':'Выбрать героиню'}}</h3><small>Пост {{pos+1}}</small></div>
  <div class="wallet"><i class="gold-coin" aria-hidden="true"/><strong>{{run.view.gold}}</strong></div>
 </header>
 <template v-if="post">
  <div class="hero-summary" :data-rarity="rarity(post.i)">
   <img v-if="postHero?.image" :src="postHero.image" alt=""/>
   <div><small>{{rarity(post.i)}} · {{card.role}}</small><h3>{{card.n}}</h3><p>{{card.base}}</p></div>
  </div>
  <div class="metrics"><div><small>Радиус</small><b>{{run.range(post.i,post)}}</b></div><div><small>Нанесено урона</small><b>{{Math.floor(post.damage)}}</b></div></div>
  <div class="paths">
   <article v-for="(path,i) in card.paths" :key="i" :class="{maxed:post.l[i]===5}">
    <div><b>{{path[0]}}</b><small>{{post.l[i]}} / 5</small></div>
    <div class="path-ranks"><i v-for="rank in 5" :key="rank" :class="{filled:rank<=post.l[i]}"/></div>
    <p>{{post.l[i]===5?'Максимум':path[post.l[i]+1]}}</p>
    <button class="upgrade-button" :disabled="!run.cost(post,i)||run.cost(post,i)>run.view.gold" @click="improve(i)">{{run.cost(post,i)?'Улучшить · '+run.cost(post,i)+' ◈':'Предел'}}</button>
   </article>
  </div>
  <button class="sell" @click="run.sell(pos);emit('close')">Продать · {{run.refund(post)}} ◈</button>
 </template>
 <template v-else>
  <input type="search" v-model="query" placeholder="Имя, роль или навык" aria-label="Поиск героини">
  <div class="filters">
   <div class="rarity-tabs">
    <button v-for="s in ['Все','R','SR','SSR']" :key="s" :aria-pressed="category===s" @click="category=s">{{s}}</button>
   </div>
   <button :aria-pressed="category==='Поддержка'" @click="category=category==='Поддержка'?'Все':'Поддержка'">Поддержка</button>
   <button :aria-pressed="cheap" aria-label="Хватает золота" @click="cheap=!cheap">Доступные</button>
  </div>
  <div ref="scroller" class="cards" :class="{single:results.length<=4,peek:results.length>8}" tabindex="0" aria-label="Героини, горизонтальная прокрутка">
   <button v-for="h in results" :key="h.i" :aria-label="h.name+' · '+rarity(h.i)" :data-rarity="rarity(h.i)" :aria-pressed="selected?.i===h.i" @click="selected=h">
    <div class="portrait-frame"><img v-if="h.image" :src="h.image" alt="" loading="lazy" decoding="async" draggable="false"/><span v-else>{{h.name.slice(0,2)}}</span><small>{{rarity(h.i)}}</small></div>
    <span class="hero-name">{{h.name}}</span>
    <b :class="{unavailable:!run.free(h)||defenders[h.i].cost>gold}">{{run.free(h)?defenders[h.i].cost+' ◈':'Лимит'}}</b>
   </button>
  </div>
  <div v-if="results.length>8" class="roster-caption"><span>{{results.length}} героинь</span><span>Листайте ↔</span></div>
  <template v-if="selected">
   <div class="selection" :data-rarity="rarity(selected.i)">
    <div class="selection-title"><h3>{{card.n}}</h3><small>{{rarity(selected.i)}} · {{card.role}}</small></div>
    <p>{{card.base}}</p>
    <div class="detail-line"><span>Радиус <b>{{run.range(card.i)}}</b></span><span>Свободно <b>{{run.free(selected)}}</b></span></div>
   </div>
   <button v-if="browse" class="confirm" :disabled="gold<card.cost" @click="emit('choose',selected)">{{gold<card.cost?'Не хватает '+(card.cost-gold)+' ◈':'Выбрать пост · '+card.n+' →'}}</button>
   <button v-else class="confirm" :disabled="!run.free(selected)||gold<card.cost" @click="buy">{{!run.free(selected)?'Лимит':gold<card.cost?'Не хватает '+(card.cost-gold):'Поставить · '+card.cost}} ◈</button>
  </template>
  <p v-else class="empty">Нет подходящих героинь</p>
 </template>
 <details v-if="card"><summary>Ветки усиления · 5 + 2</summary><section v-for="path in card.paths" :key="path[0]"><b>{{path[0]}}</b><ol><li v-for="s in path.slice(1)" :key="s">{{s}}</li></ol></section></details>
</div>
</template>
<style scoped>
.shop30{font:500 3.4cqw/1.35 system-ui;text-align:left;color:#dce7e0;--gold:#f2d39a}
.shop30 *{box-sizing:border-box}
.shop30 h3{font:600 5cqw/1.15 Georgia;color:#ffe6b1;margin:0}.shop30 p{margin:0;color:#cfdfdf;font-weight:400}
.shop30 small{color:#a6bdc6;font-size:3cqw}
.shop-head{display:flex;align-items:center;justify-content:space-between;gap:1cqw;min-height:10cqw;padding-right:13cqw;margin-bottom:2cqw}
.shop-head.browsing{justify-content:flex-end;min-height:0;padding:0;margin-bottom:1cqw}
.shop-head h3{font-size:4.8cqw;margin-bottom:.7cqw}
.wallet{display:flex;align-items:center;gap:1.5cqw;color:var(--gold);background:#0c2231;border:1px solid #9b855d80;border-radius:1.7cqw;padding:1.5cqw 2.2cqw;white-space:nowrap;font:600 4.4cqw Georgia}
.gold-coin{width:4.2cqw;height:4.2cqw;border-radius:50%;background:radial-gradient(circle at 35% 26%,#fff6b4,#e9b44f 52%,#9a661d);border:1px solid #fff0a2;box-shadow:inset 0 0 0 1px #b87d27}
.shop30 button{font:600 3.2cqw/1.2 system-ui;cursor:pointer;min-height:10.5cqw;border:1px solid #69848d;border-radius:1.7cqw;background:linear-gradient(#2e4959,#172e3e);color:#dce9e5;margin:0;padding:1.4cqw;touch-action:manipulation}
.shop30 button:disabled{opacity:.5}
.shop30 button[aria-pressed=true]{background:#315d5d;border-color:#e3c48a;color:#ffe5af}
input{width:100%;display:block;background:#102531;color:#edf3ef;border:1px solid #617b89;padding:2.2cqw 2.5cqw;font:16px system-ui;border-radius:1.9cqw;margin:0 0 1.4cqw;outline-offset:1px;min-height:11cqw}
input::placeholder{color:#98afb9}.filters{display:flex;gap:1cqw;align-items:stretch;margin-bottom:2cqw}
.rarity-tabs{display:flex;flex:1;min-width:0;gap:.4cqw;background:#0e2130;border:1px solid #566a765e;border-radius:1.8cqw;padding:.5cqw}
.shop30 .filters button{font-size:3cqw;padding:1.1cqw 1.2cqw;min-height:9.5cqw;white-space:nowrap}
.rarity-tabs button{flex:1;border-color:transparent;background:transparent}
.cards{display:grid;grid-auto-flow:column;grid-template-rows:repeat(2,auto);grid-auto-columns:calc((100% - 3.75cqw)/4);gap:1.25cqw;margin:1.3cqw 0;padding:2px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;overscroll-behavior-x:contain;touch-action:pan-x pan-y;scrollbar-width:thin;scrollbar-color:#9c8865 #102433;user-select:none;min-width:0}
.cards.single{grid-template-rows:auto}.cards.peek{grid-auto-columns:calc((100% - 7cqw)/4)}
.shop30 .cards button{width:100%;min-width:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;gap:.5cqw;padding:0 0 1.4cqw;background:#101f30;border:1px solid #536b78;border-radius:1.6cqw;scroll-snap-align:start;touch-action:pan-x pan-y}
.cards button[data-rarity=R],.hero-summary[data-rarity=R],.selection[data-rarity=R]{--rare:#b9c7d4}
.cards button[data-rarity=SR],.hero-summary[data-rarity=SR],.selection[data-rarity=SR]{--rare:#a9ddc5}
.cards button[data-rarity=SSR],.hero-summary[data-rarity=SSR],.selection[data-rarity=SSR]{--rare:#f3cf81}
.shop30 .cards button[aria-pressed=true]{border-color:#f7d597;box-shadow:0 0 0 1px #f7d597;background:#24434a}
.portrait-frame{width:100%;height:19cqw;position:relative;overflow:hidden;background:radial-gradient(ellipse at top,#385263,#152330 75%);border-bottom:1px solid var(--rare,#78909c)}
.portrait-frame img{width:100%;height:100%;object-fit:cover;object-position:50% 21%;display:block}
.portrait-frame>span{display:grid;place-items:center;height:100%;font:600 5cqw Georgia}
.portrait-frame small{position:absolute;left:0;top:0;background:#102132d9;padding:.7cqw 1.1cqw;border-bottom-right-radius:1.2cqw;color:var(--rare);font-size:2.8cqw}
.hero-name{max-width:100%;padding:0 .4cqw;line-height:1.1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;font-size:3.15cqw;margin-top:.7cqw}
.cards b{font-size:3.15cqw;color:#f4d79c;white-space:nowrap}.cards b.unavailable{color:#c99d8c}
.roster-caption{display:flex;justify-content:space-between;gap:1cqw;color:#a8bdc4;font-size:3cqw;margin:0 0 1.7cqw}
.selection{background:#102433;border:1px solid #5f79834d;border-radius:2cqw;padding:2.6cqw;margin:1.5cqw 0}
.selection-title{display:flex;align-items:center;justify-content:space-between;gap:1.5cqw;margin-bottom:1.2cqw}
.selection-title h3{font-size:4.7cqw}.selection-title small,.hero-summary small{color:var(--rare,#b8cbd1);text-align:right}
.detail-line{display:flex;gap:3cqw;justify-content:space-between;font-size:3.15cqw;color:#9fb7c2;margin-top:1.4cqw}.detail-line b{color:#f6dda6}
.shop30 .confirm,.shop30 .upgrade-button{font-weight:700;background:linear-gradient(#f1dfb0,#c7a05f);border:1px solid #f4e2b8;color:#332717;text-shadow:none;box-shadow:inset 0 1px 1px #fff1cc9e}
.shop30 .confirm{font-size:4cqw;width:100%;min-height:12cqw;margin:1cqw 0 2cqw}
.hero-summary{display:flex;align-items:center;gap:2.8cqw;padding:2.2cqw;background:#102433;border:1px solid #64818a66;border-radius:2cqw}
.hero-summary img{width:18cqw;height:20cqw;border:1px solid var(--rare);border-radius:1.8cqw;object-fit:cover;object-position:top}
.hero-summary div{flex:1;min-width:0}.hero-summary h3{margin:.5cqw 0 1.2cqw}.hero-summary p{font-size:3.3cqw}
.metrics{display:grid;grid-template-columns:1fr 1fr;gap:1cqw;margin:2cqw 0;text-align:center;background:#0f2331;padding:2cqw;border-radius:1.7cqw}
.metrics>div:first-child{border-right:1px solid #81959b55}.metrics small{display:block}.metrics b{display:block;font:600 5cqw Georgia;color:#ffe5b1}
.paths{display:grid;grid-template-columns:1fr 1fr;gap:1.5cqw;margin:2cqw 0}
.paths article{min-width:0;background:#142b3a;border:1px solid #69858b66;border-radius:2cqw;padding:2.5cqw;display:flex;flex-direction:column;gap:1.5cqw}
.paths article>div:first-child{display:flex;align-items:center;justify-content:space-between;gap:1cqw}
.paths article b{font:600 4cqw Georgia;color:#ffe0a5}.paths article small{white-space:nowrap}
.path-ranks{display:flex;gap:.9cqw}.path-ranks i{height:1.5cqw;flex:1;border-radius:.5cqw;background:#304754;border:1px solid #82929a66}.path-ranks i.filled{background:#d1b475;border-color:#ead3a0}
.paths article p{font-size:3.2cqw;flex:1}
.paths .upgrade-button{font-size:3.15cqw;width:100%;min-height:11cqw}
.shop30 .sell{width:100%;margin:1cqw 0 2cqw;color:#e8bcae;background:#372d32;border-color:#aa8270}
details{border-top:1px solid #b6a07155;color:#c5d5d6;padding:1cqw 0 0}
summary{padding:2cqw 0;cursor:pointer;color:#e7cca1;font-size:3.4cqw}
details section{padding:1.5cqw 2cqw 0;background:#102433;border-radius:1.5cqw;margin:1.3cqw 0}
details section b{color:#f0d8aa}details ol{padding:0 0 1cqw 5cqw;margin:1cqw 0}details li{font-size:3.1cqw;padding:.6cqw 0}
.empty{text-align:center;padding:4cqw}
</style>
