<script setup lang="ts">
import {ref,computed} from 'vue'
import {featured,simulateChests,odds,initial,draw,limit,family,pool,empty,issue,openChest,simulate,chances,type Banner,type Hit} from './index'
import {portrait} from '../../core/gallery'
import * as art from './art'
const online=['http:','https:'].includes(location.protocol)
const options={normal:'Обычный',featured:'Избранный',chest:'Сокровища'}
const tab=ref<keyof typeof options>('featured'),focus=ref<typeof featured[number]>('cel')
const banner=computed<Banner>(()=>tab.value==='normal'?'normal':focus.value)
const cursor=ref(initial()),pity=computed(()=>cursor.value[family(banner.value)])
const chests=ref(empty()),opened=computed(()=>Object.keys(chests.value.receipts).length)
const log=ref<Hit[]>([]),results=ref<Hit[]>([]),repeat=ref(false)
const modal=ref<''|'История'|'Шансы'|'Лаборатория'|'Результат'>('')
const page=ref(0),amount=ref(10000),seed=ref(42)
const valid=computed(()=>Number.isInteger(seed.value)&&seed.value>=0&&seed.value<=4294967295)
const report=computed(()=>modal.value==='Лаборатория'&&tab.value!=='chest'&&valid.value?simulate(initial(seed.value),banner.value,amount.value):null)
const chestReport=computed(()=>modal.value==='Лаборатория'&&tab.value==='chest'&&valid.value?simulateChests(seed.value,amount.value):null)
const titles:Partial<Record<Banner,string>>={cel:'Хранительница Фелларии',tiger:'Тигрица рассвета'}
const history=computed(()=>log.value.slice(Math.max(0,log.value.length-(page.value+1)*20),log.value.length-page.value*20).reverse())
function show(hits:Hit[],again=false){
 results.value=hits
 repeat.value=again
 if(!again)log.value.push(...hits)
 modal.value='Результат'
}
function summon(n:1|10){
 const next=draw(cursor.value,banner.value,n)
 cursor.value=next.cursor
 show(next.hits)
}
function open(again=false){
 const next=openChest(chests.value,opened.value+(again?0:1))
 chests.value=next.state
 show([next.hit],next.repeated)
}
function reset(){
 cursor.value=initial()
 chests.value=empty()
 log.value=[]
 modal.value=''
 focus.value='cel'
 tab.value='featured'
 seed.value=42
 amount.value=10000
}
function restart(){
 if(!valid.value)return
 cursor.value=initial(seed.value)
 chests.value=empty()
 log.value=[]
 modal.value=''

}
function boundary(){
 reset()
 const run=draw(initial(1),'cel',49)
 cursor.value=run.cursor
 log.value=run.hits
}
function source(h:Hit){
 return h.source==='chest'?'Сундук':h.source==='normal'?'Обычный':'Баннер · '+pool[h.source].name
}
</script>
<template>
<main class="altar" @keydown.esc="modal=''">
<header><a v-if="online" href="./index.html" aria-label="Назад">‹</a><h1>Призывы</h1><small>Тест · до выхода</small><button @click="reset">↻ Сбросить</button></header>
<nav><button v-for="(title,key) in options" :key="key" :aria-pressed="tab===key" @click="tab=key">{{title}}</button></nav>
<section :style="{backgroundImage:'url('+art.altar+')'}" :class="{veil:tab!=='featured'||focus!=='cel'}">
<h2>{{tab==='chest'?'Сундук героини':tab==='normal'?'Алтарь Фелларии':(titles[focus]??pool[focus].name)}}</h2>
<img v-if="tab==='chest'" class="treasure" :src="art.chest" alt="">
<div v-else-if="tab==='normal'" class="pair"><img :src="art.cel" alt="Селестия"><img :src="art.tiger" alt="Райна"></div>
<img v-else-if="focus!=='cel'" class="solo" :src="portrait(focus)" alt="">
<div class="caption">
<div><strong>SSR</strong> {{tab==='chest'?'Гарантирована':tab==='normal'?'· '+featured.length+' героинь':pool[focus].name}}
<p>{{tab==='chest'?'Не влияет на счётчик призывов':tab==='normal'?'Равные шансы среди SSR':chances.featured+'% среди выпавших SSR'}}</p></div>
<select v-if="tab==='featured'" aria-label="Избранная SSR" v-model="focus"><option v-for="id in featured" :key="id" :value="id">{{pool[id].name}}</option></select>
</div>
</section>
<div class="console">
<template v-if="tab!=='chest'">
<article><div class="row">До гарантированной SSR <b>{{limit-pity}}</b></div>
<div class="track"><i :style="{width:pity/limit*100+'%'}"></i></div>
<div class="row muted">{{tab==='normal'?'Обычный':'Избранный'}} · без SSR <span>{{pity}} / {{limit}}</span></div></article>
<div class="buttons"><button @click="summon(1)">Призвать ×1</button><button class="gold" @click="summon(10)">Призвать ×10</button></div>
</template>
<template v-else>
<article><div class="row">Тестовые сундуки <b>{{chests.issued-opened}}</b></div>
<button class="replay" :disabled="!opened" @click="open(true)">Повторить запрос {{opened?'№'+opened:''}}</button></article>
<div class="buttons"><button @click="chests=issue(chests)">Выдать сундук</button><button class="gold" :disabled="opened===chests.issued" @click="open()">Открыть</button></div>
</template>
<footer><button @click="modal='Шансы'">Шансы</button><button @click="page=0;modal='История'">История · {{log.length}}</button><button @click="modal='Лаборатория'">Лаборатория</button></footer>
</div>
<div v-if="modal" class="overlay" @click.self="modal=''">
<article role="dialog" aria-modal="true" :aria-label="modal">
<header><h2>{{modal}}</h2><button aria-label="Закрыть" @click="modal=''">✕</button></header>
<template v-if="modal==='Результат'">
<div class="loot" :class="{single:results.length===1}">
<div v-for="(h,i) in results" :key="i" :class="pool[h.id].rank">
<img :src="portrait(h.id)" alt=""><b>{{pool[h.id].rank}}</b>{{pool[h.id].name}}
</div></div>
<p>{{repeat?'Уже открыто · повторной выдачи нет':results.some(h=>h.forced)?'Сработал гарант SSR':tab==='chest'?'Счётчики призывов сохранены':'До гарантированной SSR · '+(limit-pity)}}</p>
<button class="gold wide" @click="modal=''">Продолжить</button>
</template>
<template v-else-if="modal==='История'">
<p v-if="!log.length">Здесь появятся призывы и открытые сундуки.</p>
<div class="row record" v-for="(h,i) in history" :key="i"><span>{{log.length-page*20-i}} · {{source(h)}}</span><b :class="pool[h.id].rank">{{h.forced?'Гарант · ':''}}{{pool[h.id].rank}} {{pool[h.id].name}}</b></div>
<div class="buttons" v-if="log.length>20"><button :disabled="(page+1)*20>=log.length" @click="page++">Раньше</button><button :disabled="!page" @click="page--">Позже</button></div>
</template>
<template v-else-if="modal==='Шансы'">
<p v-if="tab!=='chest'">{{pity===limit-1?'Следующий призыв гарантирует SSR':'До гарантированной SSR · '+(limit-pity)}}</p>
<div class="rates"><span>Героиня</span><span>{{tab==='chest'?'Сундук':'База'}}</span><span v-if="tab!=='chest'">Следующий</span></div>
<div v-for="(h,k) in pool" :key="k" class="rates record" v-show="tab!=='chest'||h.rank==='SSR'">
<b :class="h.rank">{{h.rank}} · {{h.name}}</b>
<span>{{odds(k,tab==='chest'?'chest':banner).toLocaleString('ru-RU',{maximumFractionDigits:5})}}%</span>
<b v-if="tab!=='chest'">{{odds(k,banner,pity).toLocaleString('ru-RU',{maximumFractionDigits:5})}}%</b></div>
<p v-if="tab==='chest'">В каждом сундуке одна SSR. Ни один счётчик не изменится.</p>
<template v-else><p>Базовый шанс SSR — {{chances.SSR.toLocaleString('ru-RU')}}%. После {{limit-1}} неудач следующий призыв даёт SSR. Любая SSR обнуляет счётчик своего типа.</p>
<p>Обычный и избранный счётчики раздельные. При смене избранной героини прогресс остаётся. Гарант сохраняет шансы внутри SSR.</p></template>
</template>
<template v-else>
<p v-if="tab==='chest'">Симуляция сундуков SSR · без расхода сундуков и записей в историю</p>
<p v-else>Симуляция с нуля · {{banner==='normal'?'Обычный':pool[banner].name}}. История и гарант не изменятся до сброса.</p>
<label>Код серии <input type="number" min="0" max="4294967295" v-model.number="seed"></label>
<div class="buttons"><button v-for="n in [100,1000,10000]" :key="n" :aria-pressed="amount===n" @click="amount=n">{{n}}</button></div>
<template v-if="chestReport">
<div v-for="id in featured" :key="id" class="row record"><b>{{pool[id].name}}</b><span>{{chestReport[id]}} · {{(100*chestReport[id]/amount).toLocaleString('ru-RU')}}%</span></div>
<p>Открыто в симуляции · {{amount}}. Гарант призывов не меняется.</p>
</template>
<template v-else-if="report">
<div v-for="rank in (['SSR','SR','R'] as const)" :key="rank" class="row record"><b :class="rank">{{rank}}</b><span>{{report[rank]}} · {{(100*report[rank]/amount).toLocaleString('ru-RU')}}%</span></div>
<p>{{featured.map(id=>pool[id].name+' '+report?.byHero[id]).join(' · ')}}<br>Срабатываний гаранта · {{report.forced}}<br>Макс. ожидание SSR · {{report.longest}}</p>
</template><p v-else>Введите целое число от 0 до 4 294 967 295.</p>
<template v-if="tab!=='chest'">
<button class="wide" :disabled="!valid" @click="restart">Сбросить и играть эту серию</button>
<hr><p>Сценарий сбросит опыт и выполнит 49 избранных призывов без SSR.</p>
<button class="gold wide" @click="boundary">Начать с 49 / 50</button>
</template>
</template>
</article></div>
</main>
</template>
<style scoped>
.altar{min-height:100dvh;padding:0;display:flex;flex-direction:column;background:linear-gradient(#102737,#0b212d);color:#f9e8bf}
header{padding:0 12px;min-height:48px}
header a{font-size:27px;padding:0 4px}
header button,footer button,.replay{background:none;border:0;color:#ebd29e;font-size:13px;padding:0}
h1,h2{font:22px Georgia;margin:0;color:#ffe4a6}
small{letter-spacing:0}
nav{gap:4px;padding:0 10px 7px;margin:0;border-bottom:1px solid #99845f}
nav button{font-size:14px}
button{border-color:#a88c5c;background:linear-gradient(#214454,#0b2934);color:#ffedc9}
button[aria-pressed=true]{background:linear-gradient(#143845,#25736f);border-color:#ffdc8d;box-shadow:inset 0 -4px 9px #33fbf94a;color:white}
section{position:relative;isolation:isolate;flex:1;min-height:224px;display:grid;place-items:center;background-size:cover;background-position:50% 34%}
section:before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(#09202dd9,transparent 22%,transparent 63%,#0c2330)}
section.veil:before{backdrop-filter:blur(13px);background:#0c21347a}
section h2{position:absolute;top:8px;font-size:18px;text-shadow:0 2px 3px #000;background:#072633aa;border-block:1px solid #bda671;padding:5px 14px}
.caption{position:absolute;bottom:8px;left:5%;right:5%;display:flex;align-items:center;justify-content:space-between;text-shadow:0 2px 4px #000;font-size:18px}
.caption strong{font:italic bold 23px Georgia;color:#ffda73}
.caption p{font-size:12px;margin:3px 0;color:#fff3cf}
.caption select{min-width:0;max-width:44%;padding:8px;background:#0e233a;color:#ffda73;border:1px solid #ad9059;font-size:13px;border-radius:24px}
.pair{display:flex;gap:12px}
.pair img,.solo{aspect-ratio:1;object-fit:cover;object-position:top;width:min(31vw,125px);border-radius:50%;border:3px double #ffd784;box-shadow:0 0 26px #fac46480}
.treasure{width:min(48%,190px);mask-image:radial-gradient(ellipse,#000 53%,transparent 73%)}
.console{padding:0 12px max(3px,env(safe-area-inset-bottom))}
article{background:linear-gradient(140deg,#102938,#153c43);border:1px solid #b79b64;padding:12px 15px}
.row,.buttons,label{display:flex;align-items:center;justify-content:space-between;gap:8px}
.row b{color:#ffdc83}
.muted{color:#a3c8c9;font-size:12px}
.track{margin:9px 0;height:9px;border:1px solid #b79b64;background:#071e2b;border-radius:9px;overflow:hidden}
i{display:block;height:100%;background:linear-gradient(90deg,#cb9037,#fff29e)}
.buttons{margin:12px 0 5px}
.buttons button,.wide{flex:1;padding:8px 2px;min-height:49px;border-radius:24px;font-size:15px}
.gold{background:linear-gradient(#ffedb8,#d59c41);color:#412a11;font-weight:bold;border:2px solid #ffe3a6}
button:disabled{opacity:.48}
footer{justify-content:space-around}
.overlay{position:fixed;inset:0;z-index:3;background:#03121acd;display:grid;place-items:center;padding:12px}
.overlay article{width:min(100%,420px);max-height:94dvh;overflow:auto;box-shadow:0 16px 42px #0009}
.overlay header{padding:0;border-bottom:1px solid #b49a6055;margin-bottom:12px}
.overlay header button{width:44px;font-size:18px}
.overlay p{line-height:1.45;color:#c6e0dc}
.record{font-size:13px;padding:9px 0;border-bottom:1px solid #96cac622}
.loot{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px 4px}
.loot div{display:grid;gap:3px;text-align:center;font-size:clamp(9px,2.6vw,12px);min-width:0}
.loot img{width:100%;aspect-ratio:1;border:2px solid currentColor;border-radius:8px}
.single{display:block;width:125px;margin:auto}
.single div{font-size:17px}
.row .R,.R{color:#92ceff}.row .SR,.SR{color:#e6adff}.row .SSR,.SSR{color:#ffdc83}
.wide{width:100%}
hr{border:0;border-top:1px solid #ba9d6744}
@media(max-width:350px){nav button,header button,.buttons button{font-size:12px}.caption{font-size:15px}.record{font-size:11px}}
.rates{display:grid;grid-template-columns:1fr 20% 31%;text-align:right;align-items:center;font-size:clamp(11px,3.4vw,14px);font-variant-numeric:tabular-nums}
.rates :first-child{text-align:left}
.rates :last-child{grid-column:3;color:#84eac7}
</style>
