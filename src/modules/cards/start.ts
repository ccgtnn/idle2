import {createApp} from 'vue'
import Screen from './Screen.vue'
import {defaultSettings,type Settings,type HeroStars} from './model'
import type {DeckBook,DeckPersistence} from './decks'
import type {CampaignProgress} from './campaign'
import './cards.css'
import './battle.css'
import './decks.css'
import './opening.css'
export function mountCards(root:string,options:{roster?:readonly HeroStars[];initialSettings?:Settings;demo?:boolean;initialProgress?:CampaignProgress;persistProgress?:(progress:CampaignProgress)=>CampaignProgress|null;initialDecks?:DeckBook;persistDecks?:(book:DeckBook,revision:number)=>DeckPersistence;battleSeed?:()=>number;onSettings?:(settings:Settings)=>void}={}){
 const {onSettings,...props}=options
 return createApp(Screen,{...props,initialSettings:props.initialSettings??defaultSettings,onSettings}).mount(root)
}
