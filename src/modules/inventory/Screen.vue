<script setup lang="ts">
import {ref,computed} from 'vue'
import {items,ids,type ItemId,groups,rarity,loot,label,initial,unpack} from './index'
import {items as atlas,chest} from './art'
const colors=['#b6b9be','#6dca82','#6ab4f0','#c08cf5','#f7c764']
const bag=ref(initial()), group=ref(0), current=ref<ItemId>("chest_ssr"), count=ref(1)
const note=ref(''), detail=ref(false), confirm=ref(false)
const selected=computed(()=>items[current.value])
const visible=computed(()=>ids.filter(i=>!group.value||items[i].group===group.value))
const amount=computed(()=>bag.value[current.value])
const fmt=(v:number)=>v.toLocaleString('ru-RU')
const compact=(n:number)=>n>=1e6?(n/1e6).toFixed(2)+'M':n>=10000?(n/1e3).toFixed(1)+'K':fmt(n)
function art(id:ItemId){
 const i=items[id].tile
 return {backgroundImage:'url('+atlas+')',backgroundPosition:(i%5*25)+'% '+Math.floor(i/5)*25+'%',borderColor:colors[items[id].grade]}
}
function select(i:ItemId){
 current.value=i;count.value=1;detail.value=false;confirm.value=false;note.value=''
}
function setCount(n:number){
 count.value=n;confirm.value=false;note.value=''
}
const delta=ref(0), effect=ref(0)
function open(){
 const i=current.value,n=count.value
 if(items[i].confirmBatch&&n>1&&!confirm.value){confirm.value=true;return}
 const next=unpack(bag.value,i,n)
 delta.value=next.gold-bag.value.gold
 effect.value++
 bag.value=next
 setCount(1)
 note.value='Получено · '+loot[i]!.map(([id,k])=>label(id)+' ×'+n*k).join(', ')
}
const offline=!['http:','https:'].includes(location.protocol)
</script>
<template>
<main class="pack">
<header><a v-if="!offline" href="./index.html" aria-label="Назад">‹</a><h1>Инвентарь</h1>
<span class="coins">🪙 {{compact(bag.gold)}}<b v-if="delta" :key="effect" @animationend="delta=0">+{{fmt(delta)}}</b></span><span>💎 {{fmt(bag.crystals)}}</span></header>
<div class="tips"><span>Лаборатория · до выхода</span><button @click="bag=initial();group=0;select('chest_ssr');delta=0">↻ Сбросить</button></div>
<nav><button v-for="(g,i) in groups" :key="g" :class="{on:i===group}" @click="group=i;select(visible[0])">{{g}}</button></nav>
<div class="grid">
<button v-for="i in visible" :key="i" class="tile" :aria-label="label(i)" :aria-pressed="current===i" :style="art(i)" :class="{empty:!bag[i]}" @click="select(i)"><b>{{compact(bag[i])}}</b></button>
</div>
<article>
<div class="summary">
<img v-if="current==='chest_ssr'"  :src="chest" alt="">
<div v-else class="tile big" :style="art(current)"><b>×{{compact(amount)}}</b></div>
<div><h2 :style="{color:colors[selected.grade]}">{{selected.name}}</h2>
<div>{{rarity[selected.grade]}} · {{fmt(amount)}} шт.</div>
<p>{{selected.description}}</p></div>
</div>
<template v-if="loot[current]">
<button class="peek" @click="detail=!detail;confirm=false">{{detail?'Скрыть':'Содержимое'}} ▾</button>
<p v-if="detail">Тестовая выдача за 1 шт. · {{loot[current]?.map(([i,k])=>label(i)+' ×'+k).join(', ')}}</p>
<div v-if="amount" class="line">
<button aria-label="Меньше" :disabled="count<=1" @click="setCount(count-1)">−</button>
<strong>{{count}}</strong>
<button aria-label="Больше" :disabled="count>=amount" @click="setCount(count+1)">+</button>
<button @click="setCount(amount)">Макс.</button>
<button class="gold" @click="open">{{confirm?'Точно ×'+count+'?':'Открыть'}}</button>
</div>
<p v-else>Запас исчерпан</p>
</template>
<p role="status">{{note||('Тестовые копии · SSR '+bag.copy_ssr+' / SR '+bag.copy_sr)}}</p>
</article>
</main>
</template>
<style scoped>
.coins{position:relative}
.coins b{position:absolute;z-index:2;top:100%;left:0;white-space:nowrap;background:#103437;color:#ffdf77;padding:4px 9px;border-radius:10px;animation:reward 2s forwards}
@keyframes reward{0%,70%{opacity:1}100%{opacity:0;transform:translateY(-6px)}}
.pack{height:100dvh;min-height:0;padding:0 12px 8px;display:flex;flex-direction:column;background:radial-gradient(ellipse at 45% 47%,#735038,#342e28 45%,#09202a 80%)}
header{border-bottom:1px solid #b99862;color:#ffdf9e;font-size:13px;padding:4px 0}
header a{font-size:30px;padding:0 8px;color:inherit}
h1{font-size:22px;margin:8px auto 8px 0}
.tips{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:#a7d9cd}
.tips button,.peek{border:0;background:none;padding:0 4px;color:#f7d497}
nav{gap:2px}nav button{padding:0;font-size:clamp(11px,3.2vw,14px);color:#fbe6bd}
.grid{flex:1;min-height:68px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-auto-rows:max-content;gap:9px;overflow:auto;align-content:start;padding:6px;scrollbar-width:thin}
.grid .tile{width:100%;padding:0}
.tile{position:relative;aspect-ratio:1;background-size:500% 500%;min-height:0;border:2px solid;border-radius:8px;box-shadow:0 3px 5px #0008;overflow:hidden}
.tile[aria-pressed=true]{outline:2px solid #fff4c9;outline-offset:2px;box-shadow:0 0 14px #ffd46e}
.tile b{position:absolute;right:0;bottom:0;text-align:right;background:#14222f;font-size:clamp(11px,3.2vw,14px);padding:1px 3px;min-width:56%;border-radius:5px 0 0}
.empty{opacity:.55}
article{flex:none;border-color:#be9d64;background:linear-gradient(150deg,#122532,#16444a);padding:10px 12px;font-size:13px;max-height:47dvh;overflow:auto}
.summary{display:grid;grid-template-columns:29% 1fr;gap:14px;align-items:center}
img,.big{width:100%;border-radius:9px}
h2{font:bold 17px system-ui;margin:0 0 4px}
p{font-size:13px;margin:5px 0}
.peek{display:block;margin:auto}
.line{margin:0}.line strong{min-width:20px;text-align:center}
.line .gold{background:linear-gradient(#fae3a4,#ca8b37);color:#361e12;font-weight:bold;flex:2.2;border:1px solid #ffe6ac}
[role=status]{text-align:center;color:#ffe7b7;margin:8px 0 0}
button:disabled{opacity:.6}
@media(max-height:740px){.grid{gap:5px 9px}nav{margin-bottom:2px}h1{margin-block:4px}article{padding-block:6px}.summary p{margin-block:2px}}
</style>
