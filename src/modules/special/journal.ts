import {localFile} from '../../core/local-file'
import {decode,encode} from './archive'
import type {Diary} from './index'

export function journal(today:string,file=localFile('idle2.diary.personal')){
 let rows:Diary=[], original:string|null=null, blocked=false
 try{
  original=file.read()
 }catch{blocked=true}
 if(original!==null){
  try{
   rows=decode(original,today)
   original=null
  }catch{
   // Keep unreadable bytes intact until the owner explicitly confirms recovery.
  }
 }
 function persist(next:Diary,restore=false){
  if(blocked)return 'Только сеанс · хранилище недоступно'
  if(original!==null&&!restore)return 'Только сеанс · восстановите копию в истории'
  try{
   if(!file.write(encode(next)))return 'Конфликт · скачайте копию в истории'
   original=null
   return ''
  }catch{
   return 'Не сохранено · скачайте копию в истории'
  }
 }
 return {rows,original,blocked,persist}
}
