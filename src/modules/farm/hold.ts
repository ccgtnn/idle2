// Commit on release, never from a timer. A normal click still opens the panel.
export function hold(){
 let down:PointerEvent|undefined
 let long=false
 return {
  begin(e:PointerEvent){
   long=false
   down=e.isPrimary&&e.button===0?e:undefined
  },
  end(e:PointerEvent){
   long=!!down&&down.pointerId===e.pointerId&&e.timeStamp-down.timeStamp>=600&&
    Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<14
   down=undefined
  },
  cancel(){long=false;down=undefined},
  take(e:MouseEvent){
   const use=long&&e.detail>0
   long=false
   return use
  }
 }
}
