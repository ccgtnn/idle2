import {createApp} from 'vue'
import Lab from './Lab.vue'
import '../../style.css'

if(location.origin==='http://127.0.0.1:4181')createApp(Lab).mount('#app')
else document.body.textContent='Запустите лабораторию отдельно через npm run lab'
