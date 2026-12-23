// Synchronous single-key snapshots. Keep the last observed bytes to detect stale tabs.
export function localFile(key:string){
 let observed:string|null
 let ready=false
 return {
  read(){
   observed=localStorage.getItem(key)
   ready=true
   return observed
  },
  write(text:string){
   if(!ready||localStorage.getItem(key)!==observed)return false
   localStorage.setItem(key,text)
   if(localStorage.getItem(key)!==text)return false
   observed=text
   return true
  }
 }
}
export function downloadJSON(name:string,text:string){
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
 const link=document.createElement('a')
 link.href=url
 link.download=name
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
