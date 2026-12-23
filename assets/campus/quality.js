// Measure continuous input, not the intentionally slower 30 Hz crowd animation.
// Keep the learned level between short gestures, but always settle at full detail.
export function adaptiveQuality(){
 let level=0,last=-Infinity,duration=0,frames=0,slow=0,stable=0
 function clearWindow(){duration=frames=slow=0}
 function reset(){
  clearWindow()
  last=-Infinity
  level=stable=0
 }
 function sample(now){
  const dt=now-last
  last=now
  if(dt<=0||dt>500){clearWindow();stable=0;return level}
  duration+=Math.min(dt,100)
  frames++
  if(dt>25)slow++
  if(duration>=650&&frames>=6){
   const average=duration/frames
   if(average>22||slow/frames>.2){
    level=Math.min(2,level+1)
    stable=0
   }else if(average<18.5&&slow/frames<.07){
    if(++stable>=5){level=Math.max(0,level-1);stable=0}
   }else stable=0
   clearWindow()
  }
  return level
 }
 return {sample,reset}
}
