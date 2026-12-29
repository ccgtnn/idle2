type Text=[string,string][]
type Variant={test:string,p:Text,c:{a:string,r:Text,end:string}[]}
export type Chapter={title:string,meta:string,steps:Variant[][]}

export function resolveVariant(variants:Variant[],read:(ch:number,n:number)=>number){
 function matches(expr:string){
  return !expr||expr.split('|').some(group=>group.split('+').every(term=>{
   const [ch,n]=term.slice(0,-1).split('.').map(Number)
   return read(ch,n)==='АБВ'.indexOf(term.slice(-1))
  }))
 }
 const active=variants.filter(v=>matches(v.test))
 if(active.length!==1)throw Error('Неоднозначная сцена Бриды')
 const render=(lines:Text)=>lines.filter(([test])=>matches(test)).map(([,line])=>line).join('\n\n')
 const {p,c}=active[0]
 return {prompt:render(p),choices:c.map(option=>[option.a,render(option.r)] as [string,string])}
}
