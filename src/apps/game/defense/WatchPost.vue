<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {defenders,passive,type Recruit,type Watch} from '../../../modules/defense'
const props=defineProps<{run:Watch,pos:number,browse?:boolean,preferred?:number}>()
const emit=defineEmits<{choose:[hero:Recruit],close:[],change:[],preview:[hero?:Recruit]}>()
function runName(){return props.run.team.find(h=>h.i===props.preferred)?.name??''}
const query=ref(runName()),category=ref('Все'),cheap=ref(false),page=ref(0),selected=ref<Recruit>()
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
const pages=computed(()=>Math.ceil(results.value.length/8))
const list=computed(()=>results.value.slice(page.value*8,page.value*8+8))
watch(results,()=>page.value=0)
watch(list,l=>selected.value=l[0],{immediate:true})
watch(selected,h=>emit('preview',h),{immediate:true})
const card=computed(()=>defenders[post?.i??selected.value?.i??-1])
function buy(){if(selected.value&&run.place(props.pos,selected.value.i))emit('close')}
function improve(i:number){if(run.improve(props.pos,i)){revision.value++;emit('change')}}
</script>
<template>
<div class="shop30" :data-revision="revision">
<b v-if="browse">Стартовое золото · {{run.view.gold}} ◈</b>
<b v-else>Пост {{pos+1}} · {{run.team.length}} героинь · {{run.view.gold}} ◈</b>
<template v-if="post">
<h3>{{card.n}} · {{card.role}}</h3>{{card.base}}
<p>Радиус {{run.range(post.i,post)}} · Урон {{Math.floor(post.damage)}}</p>
<div class="paths">
<div v-for="(path,i) in card.paths" :key="i">
<b>{{path[0]}} · {{post.l[i]}}</b>
<p>{{post.l[i]===5?'Максимум':path[post.l[i]+1]}}</p>
<button :disabled="!run.cost(post,i)||run.cost(post,i)>run.view.gold" @click="improve(i)">{{run.cost(post,i)?'↑ '+run.cost(post,i)+' ◈':'Предел'}}</button>
</div>
</div>
<button @click="run.sell(pos);emit('close')">Продать за {{run.refund(post)}} ◈</button>
</template>
<template v-else>
<input type="search" v-model="query" placeholder="Имя, роль или навык" aria-label="Поиск героини">
<div class="tabs"><button v-for="s in ['Все','R','SR','SSR','Поддержка']" :key="s" :aria-pressed="category===s" @click="category=s">{{s}}</button><button :aria-pressed="cheap" @click="cheap=!cheap">Хватает</button></div>
<div class="cards">
<button v-for="h in list" :key="h.i" :aria-pressed="selected?.i===h.i" @click="selected=h"><img :src="h.image" alt="">{{h.name}}<br><b>{{run.free(h)?defenders[h.i].cost+' ◈':'Лимит'}}</b></button>
</div>
<div v-if="pages>1" class="tabs"><button :disabled="!page" @click="page--">‹</button>{{page+1}} / {{pages}} · {{results.length}}<button :disabled="page+1>=pages" @click="page++">›</button></div>
<template v-if="selected">
<b>{{card.n}} · {{card.key}} · {{card.role}}</b><br>{{card.base}}
<div>Радиус {{run.range(card.i)}} · Осталось {{run.free(selected)}}</div>
<button v-if="browse" class="confirm" :disabled="gold<card.cost" @click="emit('choose',selected)">{{gold<card.cost?'Не хватает '+(card.cost-gold)+' ◈':'Выбрать пост · '+card.n+' →'}}</button>
<button v-else class="confirm"  :disabled="!run.free(selected)||gold<card.cost" @click="buy">{{!run.free(selected)?'Лимит':gold<card.cost?'Не хватает '+(card.cost-gold):'Поставить · '+card.cost}} ◈</button>
</template>
<p v-else>Нет подходящих героинь</p>
</template>
<details v-if="card"><summary>Ветки усиления · 5 + 2</summary><div v-for="path in card.paths" :key="path[0]"><b>{{path[0]}}</b><ol><li v-for="s in path.slice(1)" :key="s">{{s}}</li></ol></div></details>
</div>
</template>
<style scoped>
.shop30{font-size:3.45cqw;line-height:1.35}.shop30 b{color:#ffe098}
input{clear:both;width:100%;display:block;background:#112531;color:white;border:1px solid #405a62;padding:1.8cqw;font-size:16px;border-radius:2cqw;margin:1cqw 0}
.cards,.paths{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1cqw;margin:1cqw 0}.paths{grid-template-columns:1fr 1fr}
.paths div{padding:2cqw;background:#203947;border-radius:2cqw;display:grid;align-content:space-between}
.tabs{display:flex;align-items:center;gap:.5cqw;justify-content:space-between}
.shop30 button{padding:1cqw;font-size:3.1cqw;min-height:9cqw;margin:.5cqw auto}
.tabs button{flex:auto}.cards button{width:100%;overflow:hidden;background:#253b48}
.shop30 button[aria-pressed=true],button.confirm{background:#1e6259;border-color:#ffdb82}
button.confirm{font-size:4cqw;width:100%;margin:2cqw 0}
.cards img{width:100%;height:12cqw;object-fit:cover;object-position:50% 17%;border-radius:1cqw;display:block}
details{text-align:left}summary{padding:2cqw}
</style>
