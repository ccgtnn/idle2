// Browser IO lives in the core adapter, not in the farm simulation.
export type SnapshotStatus='ready'|'saved'|'unavailable'|'conflict'|'protected'
export type SnapshotStorage=Pick<Storage,'getItem'|'setItem'>
// Optimistic comparison protects a different tab's save in the common case.
// One atomic localStorage value contains the entire snapshot, not separate balances.
export function snapshotSlot(storage:SnapshotStorage|null,key:string){
 let expected:string|null=null
 let status:SnapshotStatus='ready'
 try{if(storage)expected=storage.getItem(key);else status='unavailable'}catch{status='unavailable'}
 const read=()=>expected
 const backup=()=>{try{return storage?.getItem(key+'.backup')??null}catch{return null}}
 function write(text:string,recover=false):SnapshotStatus{
  if(!storage||status==='unavailable'||status==='protected'&&!recover||status==='conflict')return status
  try{
   if(storage.getItem(key)!==expected){status='conflict';return status}
   if(text!==expected){
    // Keep the preceding complete snapshot; don't displace a good backup with corrupt data.
    if(expected!==null&&!recover)try{storage.setItem(key+'.backup',expected)}catch{}
    storage.setItem(key,text);expected=text
   }
   status='saved'
  }catch{status='unavailable'}
  return status
 }
 function protect(){if(status!=='unavailable')status='protected'}
 function external(){if(status==='protected'||status==='unavailable')return status
  try{if(storage?.getItem(key)!==expected)status='conflict'}catch{status='unavailable'}
  return status
 }
 return {read,backup,write,protect,external,status:()=>status}
}
export function browserSlot(key:string){
 let storage:Storage|null=null
 try{storage=window.localStorage}catch{}
 const slot=snapshotSlot(storage,key)
 const listen=(flush:()=>void,change:(status:SnapshotStatus)=>void)=>{
  const hide=()=>flush()
  const visibility=()=>{if(document.visibilityState==='hidden')flush()}
  const changed=(e:StorageEvent)=>{if(e.key===key||e.key===null)change(slot.external())}
  window.addEventListener('pagehide',hide)
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('storage',changed)
  return ()=>{window.removeEventListener('pagehide',hide);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('storage',changed)}
 }
 return {...slot,listen}
}
export function downloadSnapshot(text:string,name:string){
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
 const a=document.createElement('a')
 a.href=url;a.download=name
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
