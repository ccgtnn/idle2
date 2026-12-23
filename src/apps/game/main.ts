import {createApp,h,ref} from 'vue'
import {personal,Backup} from '../../modules/special/personal'
import {currentDate,currentTime} from '../../core/live-clock'
import Shell from '../Shell.vue'
import '../../style.css'

const today=ref(currentDate())
const refresh=()=>{today.value=currentDate()}
setInterval(refresh,15000)
document.addEventListener('visibilitychange',refresh)
const direct=/\/(diary|special)\.html$/.test(location.pathname)
createApp({render:()=>h(Shell,{today:today.value,now:currentTime,openDiary:personal,direct,backup:Backup})}).mount('#app')
