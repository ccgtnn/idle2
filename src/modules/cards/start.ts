import {createApp} from 'vue'
import Screen from './Screen.vue'
import {defaultSettings,type Settings,type HeroStars} from './model'
import './cards.css'
import './battle.css'
export function mountCards(root:string,options:{roster?:readonly HeroStars[];initialSettings?:Settings;demo?:boolean;onSettings?:(settings:Settings)=>void}={}){
 const {onSettings,...props}=options
 return createApp(Screen,{...props,initialSettings:props.initialSettings??defaultSettings,onSettings}).mount(root)
}
