import type {Item} from '../../modules/inventory/wallet'
import {receiptEntries,type Entry,type RecordOp} from './history'
import type {Snapshot} from './storage'

type Stamp=Pick<Snapshot,'revision'|'generation'>
export type Position=Stamp&{operation:number,offset:number}
export type PageQuery={
 source?:Entry['source']|'Все'
 altar?:boolean
 item?:Item
 from?:Position
 signal?:AbortSignal
}
export type Page={rows:Entry[],next?:Position}
const pageSize=15
// A single kind can use the more selective index. Other tabs combine receipt kinds.
const kinds:Partial<Record<Entry['source'],string>>={
 'Кузница':'smith','Дом':'house','Поход':'campaign','Подземелье':'dungeon',
}
const changed='Обновите игру, чтобы увидеть изменения другой вкладки.'
const same=(a:Stamp|undefined,b:Stamp)=>a?.revision===b.revision&&a.generation===b.generation

function matches(row:Entry,{source,altar,item}:PageQuery){
 if(source&&source!=='Все'){
  if(row.source!==source)return false
 }else if(altar&&!['Алтарь','Прокачка','Кузница'].includes(row.source))return false
 return !item||row.amounts[item]||row.cost?.[item]
}

// Read contiguous revision windows in one snapshot. The cursor points at the first
// unseen matching row, since a single diary save may pay several rewards.
export function readHistoryPage(db:IDBDatabase,{revision,generation}:Stamp,query:PageQuery):Promise<Page>{
 const {from,signal}=query
 const stamp={revision,generation}
 if(from&&!same(from,stamp))return Promise.reject(Error(changed))
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(signal.reason);return}
  const tx=db.transaction('records','readonly')
  const store=tx.objectStore('records')
  const state=store.get('current')
  const kind=query.source&&query.source!=='Все'?kinds[query.source]:undefined
  const index=store.index(kind?'receiptType':'receiptOrder')
  const filtered=query.item||query.altar||(query.source&&query.source!=='Все')
  const size=filtered?128:32
  const page:Page={rows:[]}
  let upper=from?.operation??revision-1
  function read(){
   if(upper<0||signal?.aborted)return
   // Widen the window for sparse filters without materializing the whole log.
   const lower=Math.max(0,upper-size+1)
   const range=kind
    ?IDBKeyRange.bound([kind,lower],[kind,upper])
    :IDBKeyRange.bound([lower],[upper+1],false,true)
   const request=index.getAll(range)
   request.onsuccess=()=>{
    const batch:RecordOp[]=request.result
    for(let i=batch.length-1;i>=0;i--){
     const op=batch[i],rows=receiptEntries(op)
     for(let j=op.revision===from?.operation?from.offset:0;j<rows.length;j++){
      if(!matches(rows[j],query))continue
      if(page.rows.length===pageSize){
       page.next={...stamp,operation:op.revision,offset:j}
       return
      }
      page.rows.push(rows[j])
     }
    }
    upper=lower-1
    read()
   }
  }
  state.onsuccess=()=>{if(same(state.result,stamp))read()}
  tx.oncomplete=()=>{
   if(signal?.aborted)reject(signal.reason)
   else if(!same(state.result,stamp))reject(Error(changed))
   else resolve(page)
  }
  tx.onabort=()=>reject(Error('Не удалось прочитать историю.'))
 })
}
