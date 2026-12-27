export const sec=(t:number)=>Math.ceil(t/10)+' с'
export function pos(x:number,y:number,w:number){
 return {left:x+'%',top:y+'%',width:w+'%'}
}
