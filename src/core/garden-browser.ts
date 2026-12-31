export const scrollToTop=()=>window.scrollTo(0,0)
export const hidden=()=>document.hidden
export function onVisibility(sync:()=>void){
 document.addEventListener('visibilitychange',sync)
 return ()=>document.removeEventListener('visibilitychange',sync)
}
export const delay=(cb:()=>void,ms:number)=>window.setTimeout(cb,ms)
export const repeat=(cb:()=>void,ms:number)=>window.setInterval(cb,ms)
