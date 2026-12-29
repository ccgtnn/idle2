export const sec=(t:number)=>Math.ceil(t/10)+' с'
export function pos(x:number,y:number,w:number){
 return {left:x+'%',top:y+'%',width:w+'%'}
}

// The playfield is the size container. Moving a sprite must not relayout its neighbours.
export function moving(x:number,y:number,w:number){
 return {width:w+'%',transform:'translate3d('+x+'cqw,'+y+'cqh,0) translate(-50%,-50%)'}
}
