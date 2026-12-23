import {createApp,ref,h} from 'vue'
import Screen from './Screen.vue'
import {currentDate} from '../../core/live-clock'
import '../../style.css'
const today=ref(currentDate())
setInterval(()=>{today.value=currentDate()},15000)
createApp({render:()=>h(Screen,{today:today.value})}).mount('#app')
