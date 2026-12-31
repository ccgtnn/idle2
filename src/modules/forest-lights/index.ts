type Position={pos:number;day:number;mapNumber:number}
export function advanceLight(steps:number,s:Position,next:Position,reset=false){
 return reset||next.day!==s.day||next.mapNumber!==s.mapNumber?0:Math.min(12,steps+Number(next.pos!==s.pos))
}

// Slot ids stay stable throughout a replay. Empty slots have zero hp.
export type Fighter={
 id:number;side:number;slot:number;front:boolean;col:number
 kind:number;atk:number;hp:number;max:number;ranged:boolean
 rage?:number;marked?:boolean;spent?:boolean
}
type Change={id:number;hp:number;delta:number}
type Event={round:number;from:number;changes:Change[]}&(
 {trigger:string;note?:string}|
 {to:number;hit:number;focus:boolean;marked:boolean;fury:{id:number;atk:number}|null}
)
export const living=(b:Fighter[],side:number)=>b.filter(u=>u.side===side&&u.hp>0)
export const near=(a:Fighter,b:Fighter)=>a.side===b.side&&a.front===b.front&&Math.abs(a.slot-b.slot)===1
function deathEvents(b:Fighter[],changes:Change[],round:number){
 const events:Event[]=[]
 function echo(source:Fighter,kind:number,copy=false){
  const root=kind===0,impact=[]
  for(const t of living(b,root?0:1)){
   const delta=root?2:-Math.min(t.hp,3)
   if(root)t.max+=delta
   t.hp+=delta
   impact.push({id:t.id,hp:t.hp,delta})
  }
  if(impact.length)events.push({round,from:source.id,trigger:(copy?'Эхо · ':'')+(root?'Корни Древня':'Пепел Феникса'),changes:impact})
 }
 // Resolve simultaneous casualties before looking for surviving witnesses.
 for(const c of changes){
  const u=b[c.id]
  if(c.hp||u.side)continue
  if(u.kind===0||u.kind===11){
   echo(u,u.kind)
   for(const m of living(b,0)){
    if(m.kind!==19||!near(m,u)||m.spent)continue
    m.spent=true
    echo(m,u.kind,true)
   }
  }
  for(const raven of living(b,0)){
   if(raven.kind!==15)continue
   const target=living(b,1).sort((a,b)=>a.hp-b.hp||a.slot-b.slot)[0]
   if(!target)break
   const delta=-Math.min(target.hp,2)
   target.hp+=delta
   events.push({round,from:raven.id,trigger:'Крик ворона',note:'2 урона врагу с наименьшим здоровьем.',changes:[{id:target.id,hp:target.hp,delta}]})
  }
 }
 return events
}
function targetFor(b:Fighter[],u:Fighter){
 const foes=living(b,1-u.side)
 const marked=foes.find(t=>t.marked)
 if(marked)return marked
 const rows=foes.filter(v=>v.front===(u.kind!==3))
 const pool=rows.length?rows:foes
 return pool.find(v=>v.kind===0&&v.front)||pool.sort((a,c)=>Math.abs(a.col-u.col)-Math.abs(c.col-u.col)||a.slot-c.slot)[0]
}
export function simulate(units:readonly Fighter[]){
 const b=units.map(unit=>({...unit})),events:Event[]=[]
 const alive=()=>living(b,0).length>0&&living(b,1).length>0
 let round=0
 while(alive()&&round<30){
  round++
  const queues=[living(b,0),living(b,1)]
  let side=0
  while(alive()&&queues.some(q=>q.length)){
   const u=queues[side].shift();side=1-side
   if(!u||!u.hp)continue
   for(let hit=0;hit<([1,18].includes(u.kind)?2:1)&&u.hp&&alive();hit++){
    const v=targetFor(b,u),changes:Change[]=[]
    function wound(t:Fighter,n:number){
     const value=Math.min(t.hp,Math.max(0,n-Number(t.kind===20||t.kind===0&&t.front)))
     t.hp-=value
     changes.push({id:t.id,delta:-value,hp:t.hp})
    }
    const focus=!!v.marked
    v.marked=false
    wound(v,u.atk+(focus?3:0))
    if(u.kind===17&&v.hp)v.marked=true
    if(!u.ranged)wound(u,v.atk+(v.kind===21?4:v.kind===10?3:0))
    if(u.kind===11)for(const t of living(b,v.side))if(t.front&&t!==v)wound(t,2)
    if(u.kind===6||u.kind===9)for(const t of living(b,v.side))if(near(t,v))wound(t,2)
    let fury=null
    if(u.kind===4||u.kind===14){
     const team=living(b,u.side)
     const p=u.kind===14?team.find(t=>near(u,t)&&t.slot===u.slot-1):team.sort((a,c)=>(c.max-c.hp)-(a.max-a.hp)||a.slot-c.slot)[0]
     const healed=p?Math.min(u.kind===14?4:3,p.max-p.hp):0
     if(p&&healed){
      p.hp+=healed;changes.push({id:p.id,delta:healed,hp:p.hp})
      if(p.kind===16&&(p.rage||0)<2){
       p.rage=(p.rage||0)+1;p.atk+=2;fury={id:p.id,atk:p.atk}
      }
     }
    }
    events.push({round,from:u.id,to:v.id,hit,changes,focus,marked:!!v.marked,fury},...deathEvents(b,changes,round))
    if(u.kind===18&&v.hp)break
   }
  }
 }
 const survivors=living(b,0).length,foes=living(b,1).length
 return {events,round,survivors,foes,won:!!survivors&&!foes,draw:!survivors&&!foes||!!survivors&&!!foes,remaining:b.map(u=>u.hp),attacks:b.map(u=>u.atk)}
}
