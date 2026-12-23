import type {World} from './model'
export type Save={world:World,scenes:Record<string,World>,rev:number}
export function open(mode:'lab'|'game'){
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const r=indexedDB.open('fellaria-v01-'+mode,1)
    r.onupgradeneeded=()=>r.result.createObjectStore('records')
    r.onerror=()=>reject(r.error)
    r.onsuccess=()=>resolve(r.result)
  })
}
// Serialized read/modify/write. Receipt and new snapshot commit together.
export function write(db:IDBDatabase,seed:World,id:string,rev:number|null,plan:(s:Save)=>void){
  return new Promise<Save>((resolve,reject)=>{
    const tx=db.transaction('records','readwrite')
    const store=tx.objectStore('records')
    const state=store.get('save'),seen=store.get('op/'+id)
    let result:Save, failure:unknown
    seen.onsuccess=()=>{
      try{
        result=state.result??{world:seed,scenes:{},rev:0}
        if(seen.result)return
        if(rev!==null&&rev!==result.rev)throw Error('Другая вкладка изменила данные. Обнови страницу.')
        plan(result)
        result.rev++
        store.put(result,'save')
        store.add(result.rev,'op/'+id)
      }catch(e){failure=e;tx.abort()}
    }
    tx.oncomplete=()=>resolve(result)
    tx.onabort=()=>reject(failure??tx.error)
  })
}
