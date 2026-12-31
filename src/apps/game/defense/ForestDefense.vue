<script setup lang="ts">
import {ref,shallowRef} from 'vue'
import {ids,roster} from '../../../modules/heroes'
import type {Progress} from '../../progress/session'
import {completed,lastStage} from '../../../core/territories'

type Member={id:string,name:string,stars:number,copies:number}
type WatchHost={team:Member[],cleared:number,save:(level:number)=>Promise<void>,close:()=>void}
type WatchWindow=Window & {launchWatch?:(host:WatchHost)=>void}

const props=defineProps<{progress:Progress}>()
const busy=ref(false),message=ref(''),watch=shallowRef<WatchHost>()
const embedded=shallowRef<string>()
function close(){
 watch.value=undefined
 embedded.value=undefined
 busy.value=false
}
async function enter(){
 if(busy.value||watch.value)return
 busy.value=true
 message.value=''
 try{
  const counts=await props.progress.defenseCopies()
  const state=props.progress.current.value
  if(!state)throw Error()
  const team:Member[]=[]
  for(const id of ids){
   const hero=state.party?.book[id]
   if(hero)team.push({id,name:roster[id].name,stars:hero.stars,copies:counts[id]||1})
  }
  if(!team.length){message.value='Сначала призови героиню на Алтаре';close();return}
  const payload=document.getElementById('watch-html')?.textContent
  if(payload)embedded.value=JSON.parse(payload)
  watch.value={team,cleared:completed(state),save:props.progress.clearForest,close}
 }catch{message.value='Не удалось открыть дозор. Попробуй ещё раз.';close()}
}
function mount(event:Event){
 const frame=event.target as HTMLIFrameElement
 if(!watch.value||!busy.value)return
 try{
  const child=frame.contentWindow as WatchWindow
  if(!child.launchWatch)throw Error()
  child.launchWatch(watch.value)
  busy.value=false
 }catch{message.value='Дозор не загрузился. Проверь соединение.';close()}
}
</script>
<template>
<button class="forest-entry" :disabled="busy" @click="enter">Лесная поляна<br><small>{{message||('Пройдено '+completed(progress.current.value??{})+' / '+lastStage)}}</small></button>
<Teleport to="body">
 <div v-if="watch" class="forest-layer">
  <iframe title="Лесной дозор" :src="embedded?undefined:'./watch.html'" :srcdoc="embedded" @load="mount"/>
  <button v-if="busy" class="forest-cancel" @click="close">Загрузка дозора · Отмена</button>
 </div>
</Teleport>
</template>
<style scoped>
.forest-layer{position:fixed;inset:0;z-index:10000;background:#10232a;display:grid;place-items:center}.forest-layer iframe{width:100%;height:100%;border:none;position:absolute;inset:0}.forest-cancel{position:relative;background:#193c3b;color:#ffedbd;border:1px solid #dab16b;border-radius:12px;padding:14px}
#hub button.forest-entry.forest-entry{position:absolute;top:54%;left:50%;transform:translateX(-50%);padding:12px 18px;color:#ffe9ac;background:#14292aef;border:1px solid #e2bd70;border-radius:13px;font-weight:bold;width:max-content;max-width:82%}
</style>
