import {win} from './expedition/river'
import Home from "./Home.vue"
import {createApp,h,ref} from 'vue'
import {readOriginal,Backup} from '../../modules/special/personal'
import {currentDate,currentTime} from '../../core/live-clock'
import Transfer from './Transfer.vue'
import Shell from '../Shell.vue'
import '../../style.css'

import {progress} from '../progress/session'
import {downloadJSON} from '../../core/local-file'
const profile=progress({win,name:'idle2.game.v2',read:readOriginal,now:currentTime,seed:()=>crypto.getRandomValues(new Uint32Array(1))[0]})
const download=(text:string)=>downloadJSON('Idle-II-game-'+today.value+'.json',text)
// UI only. Missing visibility history never changes production or the game archive.
const away=ref(0)
const departure='idle2.game.departure'
function visibility(){
 try{
  if(document.hidden){
   localStorage.setItem(departure,String(currentTime()))
  }else{
   const at=Number(localStorage.getItem(departure))
   away.value=Number.isFinite(at)&&at>0?Math.max(0,currentTime()-at):0
   localStorage.removeItem(departure)
  }
 }catch{away.value=0}
}
if(!document.hidden)visibility()
document.addEventListener('visibilitychange',visibility)
window.addEventListener('pagehide',()=>{try{localStorage.setItem(departure,String(currentTime()))}catch{}})
const today=ref(currentDate())
const refresh=()=>{today.value=currentDate()}
setInterval(refresh,15000)
document.addEventListener('visibilitychange',refresh)
const transfer=()=>h(Transfer,{progress:profile,download})
const direct=/\/(diary|special)\.html$/.test(location.pathname)
createApp({render:()=>h(Shell,{away:away.value,homeView:Home,today:today.value,now:currentTime,progress:profile,transfer,direct,backup:Backup})}).mount('#app')

