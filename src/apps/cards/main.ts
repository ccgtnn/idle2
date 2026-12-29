import {mountCards} from '../../modules/cards/start'
import {defaultSettings,arenaMeta,type Settings} from '../../modules/cards/index'
import {parseRoster} from './roster'
const key='idle2.cards.preview.settings.v1'
function read():Settings{
 try{
  const value=JSON.parse(localStorage.getItem(key)??'null')
  return {animations:typeof value?.animations==='boolean'?value.animations:defaultSettings.animations,hints:typeof value?.hints==='boolean'?value.hints:defaultSettings.hints,confirmEnd:typeof value?.confirmEnd==='boolean'?value.confirmEnd:defaultSettings.confirmEnd,arena:arenaMeta(value?.arena).id}
 }catch{return {...defaultSettings}}
}
const roster=parseRoster(location.hash)
mountCards('#app',{initialSettings:read(),roster,demo:roster===undefined,onSettings:settings=>{try{localStorage.setItem(key,JSON.stringify(settings))}catch{/* sandboxed preview uses session settings */}}})
