import {mountCards} from '../../modules/cards/start'
import {defaultSettings,arenaMeta,type Settings} from '../../modules/cards/index'
import {parseRoster} from './roster'
import {emptyCampaign,type CampaignProgress} from '../../modules/cards/index'
import {loadProgress,progressKey,saveProgress} from './progress'
import {emptyDeckBook,type DeckBook,type DeckPersistence} from '../../modules/cards/index'
import {loadDecks,deckKey,persistDecks} from './deck-storage'
const key='idle2.cards.preview.settings.v1'
function read():Settings{
 try{
  const value=JSON.parse(localStorage.getItem(key)??'null')
  return {animations:typeof value?.animations==='boolean'?value.animations:defaultSettings.animations,hints:typeof value?.hints==='boolean'?value.hints:defaultSettings.hints,confirmEnd:typeof value?.confirmEnd==='boolean'?value.confirmEnd:defaultSettings.confirmEnd,arena:arenaMeta(value?.arena).id}
 }catch{return {...defaultSettings}}
}
const roster=parseRoster(location.hash)
const demo=roster===undefined,campaignKey=progressKey(demo)
function initialProgress(){try{return loadProgress(localStorage,campaignKey)}catch{return emptyCampaign()}}
function persistProgress(progress:CampaignProgress){try{return saveProgress(localStorage,campaignKey,progress)}catch{return null}}
const decksKey=deckKey(demo)
function initialDecks(){try{return loadDecks(localStorage,decksKey)}catch{return emptyDeckBook()}}
function saveDecks(book:DeckBook,revision:number):DeckPersistence{try{return persistDecks(localStorage,decksKey,book,revision)}catch{return 'unavailable'}}
const battleSeed=()=>{try{return crypto.getRandomValues(new Uint32Array(1))[0]}catch{return 46}}
mountCards('#app',{initialDecks:initialDecks(),persistDecks:saveDecks,battleSeed,initialSettings:read(),roster,demo,initialProgress:initialProgress(),persistProgress,onSettings:settings=>{try{localStorage.setItem(key,JSON.stringify(settings))}catch{/* sandboxed preview uses session settings */}}})
