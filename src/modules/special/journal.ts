import {decode,encode} from './archive'
import type {Diary} from './index'

export function journal(today:string,file:{read:()=>string|null,write:(text:string)=>boolean}){
 let rows:Diary=[], original:string|null=null, blocked=false, future=false
 try{
  original=file.read()
 }catch{blocked=true}
 if(original!==null){
  const raw=original
  try{
   rows=decode(original,today)
   original=null
  }catch{
   // A newer format may be valid. Never replace it with a v1 restore.
   try{
    const data=JSON.parse(raw)
    future=data?.format==='idle2-diary'&&data.version>1
   }catch{ /* Damaged JSON can still be downloaded and explicitly restored. */ }
  }
 }
 function persist(next:Diary,restore=false){
  if(future)return 'Новая версия дневника · доступен экспорт исходного файла'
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
 return {rows,original,blocked,future,persist}
}

export type Session=Omit<ReturnType<typeof journal>,'persist'>&{
 lastId?:number
 reload?:()=>Promise<{rows:Diary,lastId:number}>
 notice?:string
 persist:(next:Diary,restore?:boolean)=>string|Promise<string>
}
