<script setup>
import {computed,ref,onMounted,onUnmounted,watch} from 'vue'
import {catalog,sheets,groups} from './catalog'
import {rig,kinds,drawFx,placement,cadence,groundShadow,pad,steps} from './motion'
import {onRoad,end} from '../src/modules/defense'
import {reaction,fracture,debris} from './reactions'
import forest from '../src/apps/game/defense/forest.webp'
const index=ref(30),group=ref(0),drawer=ref(false),field=ref(false),paused=ref(false),tab=ref(0)
const active=computed(()=>catalog[index.value])
const filtered=computed(()=>catalog.filter(e=>!group.value||e.group===group.value))
const storage='idle2.td.bestiary.lab.v1'
const settings=ref(catalog.map(e=>({...e.defaults})))
const cfg=computed(()=>settings.value[index.value])
const notice=ref(''),zoom=ref(1),rate=ref(1),progress=ref(0)
const play=ref(),file=ref()
const action=ref(''),slow=ref(false)
let elapsed=0,folds=[]
function preview(kind){
 action.value=kind
 elapsed=0
 paused.value=false
 fire=-100
}
let images=[],frames=[],shadows=[],prev=-1,seconds=0,walk=0,fire=-100,stamp=0,handle=0,timer
const basic=[['size','Размер',40,330,1,' px'],['pace','Скорость',0,16,.1,''],['hp','Здоровье',1,10000,1,''],['gold','Золото',0,200,1,'']]
const fx=[['intensity','Яркость',0,100,1,'%'],['radius','Радиус',35,180,1,'%'],['duration','Длительность',300,2500,50,' мс']]
function report(msg){notice.value=msg;clearTimeout(timer);timer=setTimeout(()=>notice.value='',2600)}
function apply(data){
 if(!Array.isArray(data)||data.length!==catalog.length)throw Error()
 const result=data.map((x,i)=>{
  const v={...catalog[i].defaults}
  for(const [key,,min,max,step] of [...basic,...fx,['kind','',0,kinds.length-1,1]]){
   if(!Number.isFinite(x[key])||x[key]<min||x[key]>max||Math.abs(x[key]/step-Math.round(x[key]/step))>1e-5)throw Error()
   v[key]=x[key]
  }
  if(!/^#[0-9a-f]{6}$/i.test(x.color))throw Error()
  v.color=x.color
  if(i===21)v.pace=0
  return v
 })
 settings.value=result
}
try{const data=localStorage.getItem(storage);if(data)apply(JSON.parse(data))}catch{report('Хранилище недоступно или настройки повреждены')}
watch(settings,()=>{try{localStorage.setItem(storage,JSON.stringify(settings.value))}catch{report('Настройки доступны только в этой сессии')}},{deep:true})
function save(){
 const link=document.createElement('a')
 link.download='Fellaria-Bestiary.json'
 link.href=URL.createObjectURL(new Blob([JSON.stringify(settings.value.map((v,i)=>({name:catalog[i].name,...v})),null,2)],{type:'application/json'}))
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
async function restore(e){
 const f=e.target.files[0];if(!f)return
 e.target.value=''
 try{
  const data=JSON.parse(await f.text())
  if(!Array.isArray(data)||data.some((v,i)=>v.name!==catalog[i]?.name))throw Error()
  if(confirm('Заменить настройки всех существ из файла?')){apply(data);report('Настройки загружены')}
 }catch{report('Проверь файл настроек бестиария')}
}
function adjust(key,min,max,step,e){
 const n=e.target.valueAsNumber
 if(Number.isFinite(n))cfg.value[key]=Math.min(max,Math.max(min,Math.round(n/step)*step)).toFixed(1)*1
 e.target.value=cfg.value[key]
}
function select(i){
 action.value=""
 index.value=i;drawer.value=false;progress.value=i===21?.45:0;fire=-100;walk=0;zoom.value=1
}
function next(dir){
 const list=filtered.value,at=list.findIndex(e=>e.i===index.value)
 select(list[at<0?0:(at+dir+list.length)%list.length].i)
}
function trigger(){action.value="";fire=performance.now()}
function paint(now){
 const g=play.value.getContext('2d'),v=cfg.value,id=index.value
 const dt=paused.value?0:Math.min((now-stamp)/1000,.06)*(slow.value?.35:1)*(field.value&&!action.value?rate.value:1)
 stamp=now;seconds+=dt
 if(prev!==id){folds=[];frames=rig(images[Math.floor(id/8)],id,folds);shadows=frames.map(f=>groundShadow(f,id));prev=id;play.value.dataset.sprite=String(id)}
 const pose=reaction(action.value,elapsed)
 if(pose)elapsed+=dt
 else action.value=''
 play.value.dataset.action=action.value||'walk'
 const travel=pose?.death?0:dt
 walk=(walk+travel*cadence(v.pace,id>=24))%1
 if(field.value&&v.pace&&travel)progress.value=(progress.value+travel*v.pace*20/end)%1
 const w=g.canvas.width,h=g.canvas.height
 g.clearRect(0,0,w,h)
 const d=progress.value*end,p=onRoad(d)
 const from=onRoad(Math.max(0,d-56)),to=onRoad(Math.min(end,d+56))
 const size=field.value?v.size*416/394:Math.min(484,338*zoom.value)
 const {flip,tilt,left,top}=placement(id,size,Math.atan2(to.y-from.y,to.x-from.x))
 const margin=size*pad/416,extent=size+2*margin
 const frame=Math.floor(walk*steps)%frames.length
 const x=field.value?left:-size/2,y=field.value?top:-size/2
 g.save()
 if(field.value){
  g.translate(p.x,p.y)
  g.scale(flip,1)
  g.rotate(tilt)
  g.globalAlpha=pose?.shadow??1
  g.drawImage(shadows[frame],x-margin,y-margin,extent,extent)
  g.globalAlpha=1
 }else g.translate(w/2,h/2)
 g.translate(x+size/2,y+size/2)
 g.save()
 g.scale(size,size)
 const phase=walk*2*Math.PI
 const stride=id!==21&&v.pace&&!pose?.death
 const kick=(pose?.kick??0)*(id>=24?.09:.17)
 const fold=pose?.burst&&pose.opacity?0:pose?.fold??0
 const curl=fold/4
 const image=folds[fold-1]??frames[frame]
 const span=extent/size
 g.save()
 g.translate(-kick,curl*.065-kick*.36-(stride?.012*Math.sin(phase)**2:0))
 g.rotate(-kick*.62+(stride?.021*Math.sin(phase):0))
 if(id===21)g.scale(1,1+.018*Math.sin(seconds*3))
 if(pose?.burst)fracture(g,image,span,pose.burst)
 if(!pose?.burst||pose.opacity){
  g.globalAlpha=pose?.burst?pose.opacity:1
  g.drawImage(image,-span/2,-span/2,span,span)
  if(pose?.flash){
   g.globalCompositeOperation='lighter'
   g.globalAlpha=pose.flash
   g.drawImage(image,-span/2,-span/2,span,span)
  }
 }
 g.restore()
 if(pose)debris(g,pose,v.color,id>=24)
 g.restore()
 drawFx(g,v,(now-fire)/v.duration,size)
 g.restore()
 handle=requestAnimationFrame(paint)
}
onMounted(async()=>{
 try{
  images=await Promise.all(sheets.map(async src=>{let im=new Image();im.src=src;await im.decode();return im}))
  handle=requestAnimationFrame(paint)
 }catch{notice.value='Ошибка загрузки атласа'}
})
onUnmounted(()=>{cancelAnimationFrame(handle);clearTimeout(timer)})
const thumb=i=>({backgroundImage:'url('+sheets[Math.floor(i/8)]+')',backgroundPosition:(i%4)*100/3+'% '+(Math.floor(i%8/4)*100)+'%'})
</script>
<template>
<header><div><small>ФЕЛЛАРИЯ　 /　 ОБОРОНА</small><h1>Бестиарий роя</h1></div>
<button class="open" @click="drawer=true">▦　Все 32</button><span class="desktop">ЛАБОРАТОРИЯ　✦　32 ОБРАЗЦА</span></header>
<main @keydown.esc="drawer=false">
 <aside :class="{shown:drawer}">
  <div class="row mobile"><b>Бестиарий</b><button @click="drawer=false">Закрыть</button></div>
  <nav><button v-for="(label,i) in groups" :class="{on:group===i}" @click="group=i">{{label}}</button></nav>
  <div class="grid">
   <button v-for="e in filtered" :key="e.i" :class="{current:e.i===index}" @click="select(e.i)">
    <i :style="thumb(e.i)"></i>{{e.name}}
   </button>
  </div>
 </aside>
 <section>
  <div class="row title"><button aria-label="Назад" @click="next(-1)">‹</button>
   <div><small>{{active.stage?'БОСС　·　УРОВЕНЬ '+active.stage:groups[active.group].toUpperCase()+'　·　№ '+(index+1)}} </small>
    <h2>{{active.name}}</h2><div>{{active.region}}</div></div>
   <button aria-label="Вперёд" @click="next(1)">›</button>
  </div>
  <div class="switch"><button :class="{on:!field}" @click="field=false">Портрет</button><button :class="{on:field}" @click="field=true">Поле боя</button></div>
  <div class="scene" :class="{field}" :style="{'--tone':cfg.color,'--forest':'url('+forest+')'}">
   <canvas ref="play" :width="field?1152:660" :height="field?2048:502" :aria-label="active.name" @click="trigger"></canvas>
  </div>
  <div class="transport">
   <button :aria-label="paused?'Продолжить':'Пауза'" @click="paused=!paused">{{paused?'▶':'Ⅱ'}}</button>
   <input v-if="field" aria-label="Положение на пути" type="range" min="0" max="1" step=".001" v-model.number="progress">
   <input v-else aria-label="Увеличение" type="range" min=".7" max="1.45" step=".05" v-model.number="zoom">
   <button v-if="field" :disabled="slow||!!action" @click="rate=rate===1?2:rate===2?4:1">×{{rate}}</button>
   <button class="gold" @click="trigger">✦ Эффект</button>
  </div>
  <div class="actions">
   <button :class="{on:action==='hit'}" @click="preview('hit')">Удар</button>
   <button :class="{on:action==='death'}" @click="preview('death')">Гибель</button>
   <button :aria-pressed="slow" :class="{on:slow}" @click="slow=!slow">Замедлить</button>
  </div>
  <div class="stats"><span v-for="[key,label] in basic">{{label}}<b>{{cfg[key]}}</b></span></div>
 </section>
 <article>
  <nav><button v-for="(label,i) in ['Тактика','Параметры','Эффекты']" :class="{on:tab===i}" @click="tab=i">{{label}}</button></nav>
  <div v-if="tab===0" class="info">
   <small>{{active.live?'ЕСТЬ В БОЮ':'ПРОЕКТ СПОСОБНОСТИ'}}</small>
   <h3>{{active.skill}}</h3><p>{{active.description}}</p>
   <b>Как противостоять</b><p>{{active.tip}}</p>
  </div>
  <div v-else class="tune">
   <div v-if="tab===2" class="row">
    <select aria-label="Тип эффекта" v-model.number="cfg.kind" @change="trigger"><option v-for="(k,i) in kinds" :value="i">{{k}}</option></select>
    <input type="color" aria-label="Цвет" v-model="cfg.color" @change="trigger">
   </div>
   <label v-for="[key,label,min,max,step,unit] in tab===1?basic:fx" :key="key">{{label}}{{unit.trim()?' · '+unit:''}}
    <input type="number" :aria-label="label" :value="cfg[key]" :min="min" :max="max" :step="step" :disabled="key==='pace'&&index===21" @change="adjust(key,min,max,step,$event)">
    <input type="range" :aria-label="'Шкала '+label" :min="min" :max="max" :step="step" v-model.number="cfg[key]" :disabled="key==='pace'&&index===21" @change="tab===2&&trigger()">
   </label>
   <button @click="settings[index]={...active.defaults};report('Образец сброшен')">Сбросить образец</button>
  </div>
  <footer>Размер виден на поле, скорость указана в пикселях за 50 мс. Здоровье и золото — параметры для баланса. Эффекты демонстрационные. Изменения остаются в лаборатории.
   <div class="row"><button @click="save">Скачать JSON</button><button @click="file.click()">Загрузить</button></div>
   <input hidden type="file" ref="file" accept=".json" @change="restore">
  </footer>
 </article>
</main>
<output v-if="notice">{{notice}}</output>
</template>
<style src="./theme.css"></style>
