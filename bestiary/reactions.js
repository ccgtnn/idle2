// Seconds on the preview clock. Keep the last pose until the fragments clear.
export function reaction(kind,t){
 const death=kind==='death',duration=death?1.42:.42
 if(!kind||t>=duration)return null
 const burst=Math.max(0,t-.24)
 return {
  death,burst,t,
  kick:Math.sin(Math.min(1,t/.21)*Math.PI*1.4)*Math.exp(-14*t)*Math.max(0,1-t/.21),
  flash:Math.max(0,1-t/.14),
  fold:death?Math.min(4,Math.floor(t/.045)):0,
  opacity:death?Math.min(1,Math.max(0,(t-1.22)/.2)):1,
  shadow:death?Math.max(0,1-burst*3,(t-1.22)/.2):1
 }
}

// Local coordinates in units of one sprite width. Each triangle retains the
// original texture and spins around its own centre of mass.
export function fracture(g,image,extent,t){
 if(t>=.87)return
 const count=13,step=2*Math.PI/count
 for(let i=0;i<count;i++){
  const a=i*step,b=a+step,x=Math.cos(a+step/2),y=Math.sin(a+step/2)
  const cx=x*.25,cy=y*.25,v=.36+.13*(i%4)
  g.save()
  g.globalAlpha=Math.min(1,(.87-t)*2.7)
  g.translate(cx+x*t*v,cy+t*(y*v*.6-.49)+1.12*t*t)
  g.rotate((i%2?1:-1)*t*(1+i%5))
  g.scale(1-.72*t,1-.72*t)
  g.translate(-cx,-cy)
  g.beginPath();g.moveTo(0,0)
  g.lineTo(Math.cos(a),Math.sin(a));g.lineTo(Math.cos(b),Math.sin(b))
  g.closePath();g.clip()
  g.drawImage(image,-extent/2,-extent/2,extent,extent)
  g.restore()
 }
}

export function debris(g,pose,color,boss){
 const {death,burst,t}=pose
 if(death&&!burst)return
 const p=death?burst:t*2
 if(p>=1)return
 for(let i=0;i<(death?(boss?34:25):8);i++){
  const a=i*2.4,v=.35+(i%7)*.11
  const slime=death&&i%3===0,crystal=death&&i%3===1
  const x=(death?0:.12)+Math.cos(a)*p*v
  const y=(death?0:-.08)+p*(Math.sin(a)*v*.62-.6)+p*p*1.15
  const r=(death?.016:.011)*(1+i%4*.3)
  g.save()
  g.globalAlpha=Math.min(1,(1-p)*3)
  g.translate(x,y);g.rotate(a+6*p);g.scale(r,r)
  g.fillStyle=slime?color:crystal?'#bc76ff':'#68445e'
  g.strokeStyle=slime?'#efffdf':crystal?'#f7cdff':'#ffce99'
  g.lineWidth=.14
  g.beginPath()
  if(slime)g.ellipse(0,0,.75,1.27,0,0,Math.PI*2)
  else{
   g.moveTo(0,-1.6);g.lineTo(.68,.42);g.lineTo(-.22,1);g.lineTo(-.64,-.2);g.closePath()
  }
  g.fill();g.stroke()
  g.fillStyle='#fff9'
  g.beginPath();g.arc(-.25,-.4,.22,0,Math.PI*2);g.fill()
  g.restore()
 }
}
