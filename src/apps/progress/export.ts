import {checkSnapshot,type Snapshot} from './storage'

// Keep one consistent read across all batches, including a concurrent reset in another tab.
export function exportSnapshot<S extends Snapshot>(db:IDBDatabase,prepare:(state:S)=>void,verify:(state:S,decoded:S)=>void){
 return new Promise<string>((resolve,reject)=>{
  const tx=db.transaction('records','readonly')
  const store=tx.objectStore('records')
  const backup=store.get('backup'),current=store.get('current')
  const chunks:string[]=[]
  const size=256
  let reason:unknown
  function fail(error:unknown){reason=error;tx.abort()}
  function read(after?:IDBValidKey){
   const range=IDBKeyRange.bound(after??'op/','op/\uffff',after!==undefined)
   const keys=store.getAllKeys(range,size)
   const rows=store.getAll(range,size)
   rows.onsuccess=()=>{
    try{
     const batch=rows.result
     if(!batch.length)return
     const json=JSON.stringify(batch)
     if(JSON.parse(json).length!==keys.result.length)throw Error('Проверка копии не прошла')
     if(after!==undefined)chunks.push(',')
     chunks.push(json.slice(1,-1))
     if(batch.length===size)read(keys.result.at(-1))
    }catch(error){fail(error)}
   }
  }
  current.onsuccess=()=>{
   try{
    const state:S=current.result
    checkSnapshot(state)
    prepare(state)
    const header=JSON.stringify({backup:backup.result,current:state})
    verify(state,JSON.parse(header).current)
    chunks.push(header.slice(0,-1),',"operations":[')
    read()
   }catch(error){fail(error)}
  }
  tx.oncomplete=()=>{
   chunks.push(']}')
   try{resolve(chunks.join(''))}catch(error){reject(error)}
  }
  tx.onabort=()=>reject(reason??tx.error??Error('Чтение прервано'))
 })
}
