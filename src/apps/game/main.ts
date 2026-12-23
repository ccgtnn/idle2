import {createApp,h,ref} from 'vue'
import {readOriginal,Backup} from '../../modules/special/personal'
import {currentDate,currentTime} from '../../core/live-clock'
import Shell from '../Shell.vue'
import '../../style.css'

import {progress} from '../progress/session'
import {downloadJSON} from '../../core/local-file'
const profile=progress({name:'idle2.game.v2',read:readOriginal,now:currentTime,seed:()=>crypto.getRandomValues(new Uint32Array(1))[0]})
const download=(text:string)=>downloadJSON('Idle-II-game-'+today.value+'.json',text)
const today=ref(currentDate())
const refresh=()=>{today.value=currentDate()}
setInterval(refresh,15000)
document.addEventListener('visibilitychange',refresh)
const direct=/\/(diary|special)\.html$/.test(location.pathname)
createApp({render:()=>h(Shell,{today:today.value,now:currentTime,progress:profile,download,direct,backup:Backup})}).mount('#app')
