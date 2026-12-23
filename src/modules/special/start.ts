import {createApp,ref,h} from 'vue'
import Screen from './Screen.vue'
import Preview from './Preview.vue'
import Backup from './Backup.vue'
import {personal} from './personal'
import {currentDate,currentTime} from '../../core/live-clock'
import '../../style.css'
const today=ref(currentDate())
const session=personal(today.value)
setInterval(()=>{today.value=currentDate()},15000)
createApp({render:()=>h(Screen,{today:today.value,session,now:currentTime,extra:{title:'Развитие',panel:Preview},backup:Backup})}).mount('#app')
