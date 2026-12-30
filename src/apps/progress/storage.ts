// v1 remains untouched. The backup is read back in a second transaction before activation.
export function openProgress(name:string){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  let blocked=false
  const r=indexedDB.open(name,2)
  r.onupgradeneeded=event=>{
   if(blocked){r.transaction!.abort();return}
   const records=event.oldVersion===0?r.result.createObjectStore('records'):r.transaction!.objectStore('records')
   // Both paths exist only on receipts. IndexedDB also indexes the existing v1 journal.
   records.createIndex('receiptOrder',['revision','id'])
   records.createIndex('receiptType',['result.type','revision'])
  }
  r.onerror=()=>reject(r.error)
  r.onblocked=()=>{blocked=true;reject(Error('Закройте другие вкладки игры и обновите страницу'))}
  r.onsuccess=()=>{
   const db=r.result
   if(blocked){db.close();return}
   db.onversionchange=()=>db.close()
   resolve(db)
  }
 })
}

type Read=(key:string)=>IDBRequest
function transact<T>(db:IDBDatabase,keys:string[],work:(store:IDBObjectStore,values:any[])=>T,operations:'all'|'count'|undefined=undefined,mode:IDBTransactionMode='readwrite'){
 return new Promise<T>((resolve,reject)=>{
  const tx=db.transaction('records',mode)
  const store=tx.objectStore('records')
  const get:Read=k=>store.get(k)
  const reads=keys.map(get)
  if(operations){
   const range=IDBKeyRange.bound('op/','op/\uffff')
   reads.push(operations==='count'?store.count(range):store.getAll(range))
  }
  let result:T,reason:unknown
  reads.at(-1)!.onsuccess=()=>{
   try{result=work(store,reads.map(r=>r.result))}
   catch(e){reason=e;tx.abort()}
  }
  tx.oncomplete=()=>resolve(result)
  tx.onabort=()=>reject(reason??tx.error??Error('Запись прервана'))
 })
}
export type Snapshot={generation?:string,version:2,migrated:true,revision:number,frozen:boolean}
type Source=()=>string|null
export const conflict='Старая версия изменила дневник. Сохраните обе копии для сверки.'
export function checkSnapshot(s:Snapshot){
 if(s?.version!==2||s.migrated!==true||!Number.isSafeInteger(s.revision))throw Error('Неизвестный формат сохранения')
}
export async function migrate<S extends Snapshot>(db:IDBDatabase,read:Source,init:(raw:string|null)=>S,validate:(s:S)=>void){
 const source=read()
 await transact(db,['backup','current'],(store,[backup,current])=>{
  if(backup===undefined){
   if(current!==undefined)throw Error('Отсутствует исходная копия')
   store.add({source,completed:false},'backup')
  }
 })
 return transact(db,['backup','current'],(store,[backup,current])=>{
  if(backup?.source!==source||read()!==source)throw Error(conflict)
  if(backup.completed!==(current!==undefined))throw Error('Неполный снимок. Запись остановлена.')
  const s:S=current===undefined?init(source):current
  checkSnapshot(s)
  validate(s)
  if(current===undefined){
   store.add(s,'current')
   store.put({...backup,completed:true},'backup')
  }
  return s
 })
}
// Never initialize a missing profile or replay the operation journal on refresh.
export function readCurrent<S extends Snapshot>(db:IDBDatabase,read:Source){
 return transact(db,['backup','current'],(_store,[backup,current])=>{
  checkSnapshot(current)
  if(!backup?.completed||read()!==backup.source)throw Error(conflict)
  if(current.frozen)throw Error('Запись остановлена для отката')
  return current as S
 },undefined,'readonly')
}
export type Operation={generation?:string,id:string,revision:number,signature:string}
export function commit<S extends Snapshot,R>(db:IDBDatabase,read:Source,op:Operation,apply:(s:S)=>R){
 if(!op.id)throw Error('Нет ID операции')
 return transact(db,['backup','current','op/'+op.id],(store,[backup,state,previous])=>{
  const s:S=state
  checkSnapshot(s)
  if(!backup?.completed||read()!==backup.source)throw Error(conflict)
  if(s.frozen)throw Error('Запись остановлена для отката')
  if(s.generation!==op.generation)throw Error('Игра начата заново. Обновите страницу.')
  if(previous){
   if(previous.signature!==op.signature)throw Error('Другие данные для того же ID операции')
   return {state:s,result:previous.result as R,replay:true}
  }
  if(s.revision!==op.revision)throw Error('Другая вкладка изменила игру. Загрузите актуальные записи в «Истории».')
  const result=apply(s)
  s.revision++
  if(read()!==backup.source)throw Error(conflict)
  store.put(s,'current')
  store.add({...op,result},'op/'+op.id)
  return {state:s,result,replay:false}
 })
}
// Keep the original diary backup. Retire only the game journal, atomically with the new state.
export function restart<S extends Snapshot>(db:IDBDatabase,read:Source,expected:S,create:(s:S)=>S){
 return transact(db,['backup','current'],(store,[backup,state])=>{
  const s:S=state
  checkSnapshot(s)
  if(!backup?.completed||read()!==backup.source)throw Error(conflict)
  if(s.frozen||s.revision!==expected.revision||s.generation!==expected.generation)
   throw Error('Прогресс изменился. Обновите страницу перед сбросом.')
  const next=create(s)
  next.generation=crypto.randomUUID()
  store.delete(IDBKeyRange.bound('op/','op/\uffff'))
  store.put(next,'current')
  if(read()!==backup.source)throw Error(conflict)
  return next
 })
}

export function snapshot<S extends Snapshot>(db:IDBDatabase,freeze=false){
 return transact(db,['backup','current'],(store,[backup,current,operations])=>{
  checkSnapshot(current)
  if(freeze){
   current.frozen=true
   store.put(current,'current')
  }
  return {backup,current:current as S,operations}
 },'all')
}

// All checks and inserts share the same writer lock. Never clear the destination.
export function install<S extends Snapshot>(db:IDBDatabase,read:Source,empty:(state:S)=>boolean,
 copy:{current:S,backup:{source:string|null,importSource?:string|null},operations:Operation[]}){
 return transact(db,['backup','current'],(store,[backup,local,count])=>{
  checkSnapshot(local)
  if(!backup?.completed||backup.source!==null||read()!==null||count||!empty(local))
   throw Error('В профиле уже есть данные. Выберите пустой профиль.')
  const incoming={...copy.current,revision:Math.max(copy.current.revision,1)}
  if(local.generation)incoming.generation=crypto.randomUUID()
  for(const op of copy.operations)store.add(op,'op/'+op.id)
  store.put({...backup,importSource:copy.backup.importSource??copy.backup.source},'backup')
  store.put(incoming,'current')
  if(read()!==null)throw Error(conflict)
 },'count')
}


// Read only receipts. Do not return personal rows or the migration backup.
export function readOperations<T>(db:IDBDatabase,revision:number,generation?:string,type?:'campaign'|'recruit'){
 return new Promise<T[]>((resolve,reject)=>{
  const tx=db.transaction('records','readonly')
  const store=tx.objectStore('records')
  const state=store.get('current')
  const ops=type
   ?store.index('receiptType').getAll(IDBKeyRange.bound([type],[type,[]]))
   :store.getAll(IDBKeyRange.bound('op/','op/\uffff'))
  tx.oncomplete=()=>state.result?.revision===revision&&state.result.generation===generation?resolve(ops.result):
   reject(Error('Обновите игру, чтобы увидеть изменения другой вкладки.'))
  tx.onabort=()=>reject(Error('Не удалось прочитать историю.'))
 })
}
