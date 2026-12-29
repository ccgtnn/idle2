import type {snapshotSlot,SnapshotStatus} from '../../core/browser-snapshot'
import {decodeSave,encodeSave,saveLimit,type FarmPreferences} from './save'
import type {Farm} from './farm-state'
export type SaveView={status:SnapshotStatus,problem:string,backupReady:boolean}

const unavailable='Браузер не разрешил локальную запись. Используй экспорт файла.'
export function saveSession(slot:ReturnType<typeof snapshotSlot>){
 const existing=slot.read(),loaded=existing===null?null:decodeSave(existing)
 const badSave=loaded&&!loaded.ok?loaded.reason:null
 if(badSave)slot.protect()
 const restored=loaded?.ok?loaded.data:undefined
 const view:SaveView={status:slot.status(),backupReady:!!slot.backup(),
  problem:badSave==='future'?'Сохранение создано более новой версией. Оно не будет перезаписано.':badSave==='invalid'?'Локальная копия повреждена. Можно восстановить резерв или импортировать файл.':slot.status()==='unavailable'?unavailable:''}
 function statusInfo(status:SnapshotStatus){
  view.status=status
  if(status==='conflict')view.problem='Другая вкладка сохранила свою партию. Эта копия больше не перезаписывает её; экспортируй свою игру.'
  else if(status==='unavailable')view.problem=unavailable
  else if(status==='saved')view.problem=''
  return {...view}
 }
 const snapshot=(farm:Farm,prefs:FarmPreferences)=>encodeSave(farm,prefs)
 function persist(farm:Farm,prefs:FarmPreferences,recover=false){
  recover=recover&&view.status==='protected'&&badSave==='invalid'
  if(view.status==='conflict'||view.status==='unavailable'||view.status==='protected'&&!recover)return {...view}
  const text=snapshot(farm,prefs)
  // Identical, already checked snapshots do not need another JSON parse/validation.
  if(text.length>saveLimit||(text!==slot.read()||recover)&&!decodeSave(text).ok){
   view.problem='Не удалось проверить снимок. Предыдущая сохранённая копия осталась целой.'
   return {...view}
  }
  statusInfo(slot.write(text,recover))
  view.backupReady=!!slot.backup()
  return {...view}
 }
 function load(text:string|null){
  if(text===null){view.problem='Резервная копия недоступна';return null}
  const result=decodeSave(text)
  if(!result.ok){view.problem=result.reason==='future'?'Файл относится к более новой версии. Текущая партия не изменена.':'Некорректный файл. Текущая партия не изменена.';return null}
  return result.data
 }
 function afterImport(){
  if(view.status==='protected')view.problem='Партия загружена в память. Защищённая локальная копия не изменена; экспортируй эту игру.'
  else if(view.status==='conflict'||view.status==='unavailable')statusInfo(view.status)
  return {...view}
 }
 return {restored,badSave,view:()=>({...view}),statusInfo,snapshot,persist,load,backup:slot.backup,afterImport}
}
