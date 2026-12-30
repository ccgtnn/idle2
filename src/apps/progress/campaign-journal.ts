import {chapterCount,chapterSize,type CampaignReceipt} from './campaign'
import type {Snapshot} from './storage'

export function readChapterTeams(db:IDBDatabase,expected:Pick<Snapshot,'revision'|'generation'>,chapter:number){
 return new Promise<Record<number,number[]>>((resolve,reject)=>{
  if(!Number.isInteger(chapter)||chapter<1||chapter>chapterCount)throw Error('Неизвестная глава')
  const tx=db.transaction('records','readonly')
  const store=tx.objectStore('records')
  const current=store.get('current')
  // Campaign victories are consecutive. The type index orders them by revision,
  // independent of random operation IDs and other actions between victories.
  const keys=store.index('receiptType').getAllKeys(IDBKeyRange.bound(['campaign'],['campaign',[]]),chapter*chapterSize)
  const reads=new Map<number,IDBRequest>()
  keys.onsuccess=()=>{
   for(let stage=(chapter-1)*chapterSize+5;stage<=keys.result.length;stage+=5){
    reads.set(stage,store.get(keys.result[stage-1]))
   }
  }
  tx.onabort=()=>reject(Error('Не удалось прочитать историю.'))
  tx.oncomplete=()=>{
   if(current.result?.revision!==expected.revision||current.result.generation!==expected.generation){
    reject(Error('Обновите игру, чтобы увидеть изменения другой вкладки.'))
    return
   }
   const teams:Record<number,number[]>={}
   for(const [stage,request] of reads){
    const receipt:CampaignReceipt|undefined=request.result?.result
    if(receipt?.type!=='campaign'||receipt.stage!==stage||!Array.isArray(receipt.input?.teams?.[0])){
     reject(Error('Повреждена запись победы.'))
     return
    }
    teams[stage]=receipt.input.teams[0].flatMap(unit=>unit?[unit.id]:[])
   }
   resolve(teams)
  }
 })
}
