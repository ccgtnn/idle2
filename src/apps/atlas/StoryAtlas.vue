<script setup lang="ts">
import {computed,ref,nextTick} from 'vue'
import {portrait} from '../../core/gallery'
import {books,choose,jump} from './library'

const panel=ref<HTMLDialogElement>(),body=ref<HTMLElement>()
const screen=ref<'shelf'|'contents'|'read'>('shelf')
const selected=ref(0)
const reading=ref(books.map(()=>({picks:[] as number[],offset:0,answered:false,auto:[] as number[]})))
const page=computed(()=>reading.value[selected.value])
const story=computed(()=>books[selected.value].story)
const path=computed(()=>story.value.readNovel(page.value.picks))
const chapter=computed(()=>path.value.chapters.filter(c=>c.start<=page.value.offset).length-1)
const scene=computed(()=>story.value.scenes[chapter.value])
const part=computed(()=>{
 const c=path.value.chapters[chapter.value]
 return c.parts[page.value.offset-c.start]
})
const answer=computed(()=>part.value.dialogue.branches[part.value.pick!])
const finished=computed(()=>path.value.complete&&page.value.offset===page.value.picks.length-1)
function top(){
 nextTick(()=>{if(body.value){body.value.scrollTop=0;body.value.focus({preventScroll:true})}})
}
function show(view:typeof screen.value){
 screen.value=view
 top()
}
function open(){
 panel.value?.showModal()
 show('shelf')
}
function go(index:number){
 const p=page.value
 const {offset,picks}=jump(story.value,p.picks,index)
 for(let i=p.picks.length;i<picks.length;i++)p.auto.push(i)
 Object.assign(p,{offset,picks,answered:false})
 show('read')
}
function decide(i:number){
 const p=page.value
 p.picks=choose(p.picks,p.offset,i)
 p.auto=p.auto.filter(n=>n!==p.offset&&n<p.picks.length)
 p.answered=true
 if(part.value.opening)nextTick(()=>body.value?.querySelector('article')?.scrollIntoView({block:'start'}))
 else top()
}
function move(by:number){
 page.value.offset+=by
 page.value.answered=false
 top()
}
function restart(){
 reading.value[selected.value]={picks:[],offset:0,answered:false,auto:[]}
 show('read')
}
</script>
<template>
 <button class="books-entry" @click="open">Атлас отношений <span>4 книги　›</span></button>
 <Teleport to="body">
  <dialog ref="panel" class="atlas" aria-label="Атлас отношений">
   <header>
    <button v-if="screen!=='shelf'" @click="show(screen==='read'?'contents':'shelf')">{{screen==='read'?'Главы':'Книги'}}</button>
    <strong>{{screen==='shelf'?'Атлас отношений':story.name}}</strong>
    <button aria-label="Закрыть атлас" @click="panel?.close()">✕</button>
   </header>
   <main ref="body" tabindex="-1">
    <template v-if="screen==='shelf'">
     <small>Чтение без сохранений · Все главы открыты</small>
     <div class="shelf">
      <button v-for="({hero,story:s},i) in books" :key="hero" @click="selected=i;show('contents')">
       <img :src="portrait(hero)" alt="">
       <span><b>{{s.name}}</b>{{s.title}}<small>Главы · {{s.scenes.length}}　 Решения · {{s.decisions}}</small></span>
      </button>
     </div>
    </template>
    <template v-else-if="screen==='contents'">
     <h2>{{story.title}}</h2>
     <p>{{story.intro}}</p>
     <button class="primary" @click="show('read')">{{page.picks.length?'Продолжить':'Читать с начала'}}</button>
     <small>При переходе вперёд пропущенные решения получат первый доступный ответ. Изменение ответа сбросит дальнейший путь.</small>
     <section v-for="phase in story.phases" :key="phase.title">
      <h3>{{phase.title}}</h3>
      <button class="chapter" v-for="i in phase.chapters" :key="i" @click="go(i)">
       <span>{{String(i+1).padStart(2,'0')}}</span>{{story.scenes[i].card.title}}
       <span>{{path.chapters[i]?.done?'✓':'›'}}</span>
      </button>
     </section>
     <button v-if="page.picks.length" @click="restart">Начать книгу заново</button>
    </template>
    <template v-else>
     <small>{{story.phaseLabel(chapter)}} · {{scene.line}}</small>
     <h2>{{chapter+1}}. {{scene.card.title}}</h2>
     <small>{{scene.card.dialogue?.setting}}</small>
     <small v-if="page.auto.length">Автовыборов в книге · {{page.auto.length}}</small>
     <p v-if="part.opening">{{part.opening}}</p>
     <article v-if="page.answered" aria-live="polite">
      <blockquote>{{answer.answer}}</blockquote>
      <p>{{answer.response}}</p>
      <p v-if="part.closing">{{part.closing}}</p>
      <h2 v-if="finished">Финал · {{path.ending}}</h2>
      <button v-if="finished" class="primary" @click="show('contents')">К оглавлению</button>
      <button v-else class="primary" @click="move(1)">{{part.final?'Следующая глава':'Дальше'}} ›</button>
     </article>
     <template v-else>
      <button class="choice" v-for="(b,i) in part.dialogue.branches" :key="i" :aria-pressed="part.pick===i"
       :disabled="b.gate?.open===false" @click="decide(i)">
       {{b.answer}}<small v-if="b.gate">{{b.gate.label}}</small>
      </button>
     </template>
    </template>
   </main>
   <footer v-if="screen==='read'">
    <button :disabled="!page.answered&&!page.offset" @click="move(page.answered?0:-1)">{{page.answered?'Изменить ответ':'← Назад'}}</button>
    <span>Решение {{page.offset+1}} / {{story.decisions}}</span>
   </footer>
  </dialog>
 </Teleport>
</template>
<style scoped>
.books-entry{display:flex;width:100%;align-items:center;justify-content:space-between;margin:8px 0;background:linear-gradient(115deg,#482844,#182443);border:1px solid #bc976d;border-radius:12px;color:#ffebc5;padding:12px;font-weight:700}
.books-entry span{font-size:13px;color:#efcfaa}
.atlas{width:min(100%,730px);height:min(100dvh,980px);max-width:100%;max-height:100dvh;padding:0;border:1px solid #997953;border-radius:14px;background:radial-gradient(ellipse at top left,#34243a,transparent 62%),#0e1929;color:#f3ebdb;font:16px system-ui;box-sizing:border-box;overflow:hidden;margin:auto}
.atlas[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
.atlas::backdrop{background:#020812dc}
main{min-height:0;min-width:0;max-width:none;margin:0;background:none;overflow:auto;overscroll-behavior:contain;padding:16px clamp(12px,4vw,36px) 32px;outline:none;overflow-wrap:anywhere}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;background:#111a2d;border-block:1px solid #d8b27a44;color:#f6d497}
footer{font-size:14px;padding-bottom:max(8px,env(safe-area-inset-bottom))}
button{cursor:pointer;border-radius:10px;border:1px solid #ab9270;background:#1f2d45;color:#fff2d5;font:inherit;min-height:44px;padding:9px 13px}
button:disabled{opacity:.52;cursor:default}
button:hover:not(:disabled),button[aria-pressed=true]{border-color:#ffd983;background:#423449}
.shelf{display:grid;gap:12px;margin-top:16px}
.shelf button{display:flex;align-items:center;text-align:left;gap:14px;padding:0 12px 0 0;overflow:hidden;background:linear-gradient(115deg,#493145,#19283e)}
.shelf img{width:28%;height:clamp(106px,18dvh,160px);object-fit:cover;object-position:50% 14%}
b,h2{display:block;color:#ffdb99;font:600 24px Georgia,serif;margin:8px 0}
small{display:block;letter-spacing:normal;font-size:14px;color:#bac9d8;line-height:1.45;margin:6px 0}
h3{color:#ecc389;font-size:16px;margin:22px 0 6px}
.chapter,.choice,.primary{display:block;width:100%;margin:9px 0}
.chapter,.choice{text-align:left;line-height:1.45}
.chapter{display:grid;grid-template-columns:auto 1fr auto;gap:12px}
.chapter span{color:#e6bd82}
.primary{background:#ead09b;color:#20182c;font-weight:bold}
.primary:hover:not(:disabled){color:white}
p{color:inherit;white-space:pre-line;font:clamp(18px,2.6vw,21px)/1.62 Georgia,serif}
article{padding:0;background:none;overflow:visible;border:0}
blockquote{margin:16px 0;padding:10px 14px;border-left:3px solid #d8ad71;background:#d8ad7114;color:#ffdfa6;white-space:pre-line}
</style>
