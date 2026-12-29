// Temporary vector portraits. Keep the same column order for the final sheet.
export function spiderFaces(){
 return ['#91ffc5','#ffbb62','#fc78d1'].map((accent,i)=>{
  const leg=[0,1,2,3].map(k=>{
   const x=78-14*k,y=66+26*k
   const path='M108 124 L'+x+' '+y+' L'+(x-23)+' '+(y-20)+' L'+(x-36)+' '+(y+18)
   return '<path d="'+path+'" stroke="#281837" stroke-width="13"/><path d="'+path+'" stroke="'+accent+'" stroke-width="3"/>'
  }).join('')
  const half=leg+`
   <path d="M120 48 Q64 48 70 112 L89 131 120 115" fill="url(#shell)" stroke="${accent}" stroke-width="2"/>
   <path d="M119 124 Q71 103 89 157 L115 177Z" fill="#312144" stroke="${accent}" stroke-width="3"/>
   <path d="M98 141 Q81 181 111 192 L108 159Z" fill="#fff0de"/>
   <path d="M114 151 Q91 143 96 151 Q102 166 114 151" fill="${accent}"/>
   <circle cx="91" cy="140" r="4" fill="${accent}"/><circle cx="105" cy="138" r="3" fill="${accent}"/>
   ${i===1?'<path d="M120 35 L79 51 58 96 115 113 91 76Z" fill="#744239" stroke="#ffda98" stroke-width="3"/>':''}
   ${i===2?'<path d="M120 86 L77 70 57 16 99 44 120 5" fill="#912564" stroke="#ffd987" stroke-width="4"/>':''}
  `
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 212">
   <defs><radialGradient id="shell" cx=".4" cy=".3" r=".7"><stop stop-color="${accent}"/><stop offset=".6" stop-color="#4b275d"/><stop offset="1" stop-color="#190e29"/></radialGradient></defs>
   <g stroke-linejoin="round" fill="none">${half}<g transform="translate(240) scale(-1 1)">${half}</g></g>
   <path d="M120 57 L139 88 120 109 101 88Z" fill="#291336" stroke="${accent}" stroke-width="3"/>
   <path d="M120 66 L126 88 120 99 114 88Z" fill="${accent}"/></svg>`
  return 'data:image/svg+xml,'+encodeURIComponent(svg)
 })
}
