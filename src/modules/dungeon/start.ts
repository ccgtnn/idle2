import {demoRoster} from './companions'
import {createApp} from 'vue'
import Screen from './Screen.vue'
createApp(Screen,{available:demoRoster}).mount('#app')
