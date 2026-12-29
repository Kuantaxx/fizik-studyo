import {navigate} from './destinations.js'
import {names,slugs,parkViews} from './park.js'
import {planets,lightSeconds,solarSpeed,echo} from './physics.js'
const configs=[
 ['Enlem (°)',-90,90,1,39,30,'8 m askı, küçük açı yaklaşımı. Salınım gerçek hızda. Saat ayarı, salınımın başlangıç fazını koruyarak Dünya’nın dönüşünden kaynaklanan yön değişimini gösterir. Kuzeyde saat yönü pozitif.'],
 ['Bırakılan top',1,4,1,1,20,'Her top 1 kg. Eşit kütleler, 32° başlangıç açısı, kayıpsız salınım ve anlık esnek çarpışma. Bir ile dört arasında topu serbest bırak.'],
 ['Geliş açısı (°)',42,60,1,44,2,'60° N-BK7 prizma. Normale göre geliş açısını değiştir. Snell yasasıyla altı dalga boyu izleniyor. Işın çizimi temsili hızda, renkler 405–656 nm örnekleri.'],
 ['Hava sıcaklığı (°C)',-10,40,1,20,5,'Odak uzaklığı 1,2 m. Kuru havada geometrik akustik yaklaşımı. Yalnızca iki kez yansıyan ışınlar gösteriliyor. Görsel 100 kat yavaşlatıldı. İki kısa ses, gönderim ve varış anlarını gerçek zaman aralığıyla işaretler.'],
 ['Bobin akımı (A)',2,12,.5,6,20,'1.200 kg araç, 0,8 m² etkin alan. İdeal itme modelinde B = 0,0008 I / aralık (SI), manyetik basınç B²/(2μ₀). Düşey denge ve yanal kılavuzlama varsayılır. Yatay hareketi ayrı doğrusal motor sağlar.'],
 ['Pedal devri (dev/dk)',0,120,5,65,30,'Sabit tork 14 N·m, verim %80. Güç = tork × açısal hız. Gösterge elektrik gücünü gösterir. Enerji, seçilen sabit devirde geçen süreye göre hesaplanır.'],
 ['Hedef gezegen',0,7,1,7,16,'1 AB = 3,4 m. Yörünge yarı büyük eksenleri boyunca doğrusal uzaklık modeli. Çaplar ve halkalar temsili. Işık iç gezegenlerde 100 kat, dış gezegenlerde 1.000 kat hızlandırıldı. Bu, gezegenlerin anlık dizilimi değildir.']
]
const challenges=[
 ['45° ve üzeri enlemde 6+ saatlik Dünya dönüşüyle düzlem kaymasını gözlemle.',(v,t,h)=>Math.abs(v)>=45&&h>=6],
 ['2 topu serbest bırakıp simetrik momentum aktarımını 1,5 s izle.',(v,t)=>v===2&&t>=1.5],
 ['Geliş açısını 48°–52° aralığına getirip 6 renkli tayf ayrışmasını incele.',(v)=>v>=48&&v<=52],
 ['Hava sıcaklığını 35°C üstüne çıkarıp yankı gecikmesinin nasıl kısaldığını ölç.',(v)=>v>=35],
 ['Bobin akımını 9 A üstüne çıkarıp 35 mm’den büyük havalanma aralığı elde et.',(v)=>v>=9],
 ['Pedal devrini 90 dev/dk üstüne çıkarıp 100 W üzeri elektrik gücü üret.',(v)=>v>=90],
 ['Hedefi Jüpiter veya daha uzağa alıp ışığın yolculuğunu başlat.',(v,t)=>v>=4&&t>=1]
]
export function controlsForPark(canvas,camera,render,focus){
 const ac=new AbortController(),{signal}=ac
 const panel=document.querySelector('#experiment')
 const get=k=>panel.querySelector(k)
 const menu=document.querySelector('#park-menu'),play=get('#play'),input=get('#value'),time=get('#time'),hours=get('#hours')
 const goalBox=get('#challenge')
 const doneKey='campus.park.done'
 let done=new Set()
 try{done=new Set(JSON.parse(localStorage.getItem(doneKey)||'[]'))}catch{}
 let audio,activeTones=[]
 const fold=get('#fold'),listen=get('#listen')
 const measureEl=get('#measure'),unitEl=get('#unit'),hourLabelEl=get('#hourLabel'),secondsEl=get('#seconds')
 let lastGoalKey=''
 function collapse(value){
  panel.classList.toggle('folded',value)
  fold.setAttribute('aria-expanded',String(!value))
  fold.setAttribute('aria-label',value?'Deney panelini aç':'Deney panelini küçült')
  fold.textContent=value?'+':'−'
 }
 fold.onclick=()=>collapse(!panel.classList.contains('folded'))
 listen.onclick=async()=>{
  try{
   audio??=new (window.AudioContext||window.webkitAudioContext)()
   await audio.resume()
   for(const old of activeTones)try{old.stop()}catch{}
   activeTones=[]
   const start=audio.currentTime+.04
   for(const delay of [0,echo(0,+input.value).delay]){
    const tone=audio.createOscillator(),gain=audio.createGain()
    const at=start+delay
    tone.frequency.value=1260
    gain.gain.setValueAtTime(.0001,at)
    gain.gain.exponentialRampToValueAtTime(.07,at+.001)
    gain.gain.exponentialRampToValueAtTime(.0001,at+.013)
    tone.connect(gain).connect(audio.destination)
    tone.start(at);tone.stop(at+.014)
    activeTones.push(tone)
   }
  }catch{
   window.dispatchEvent(new CustomEvent('campus-toast',{detail:'Ses oynatılamadı (tarayıcı izni gerekli)'}))
  }
 }
 const ray=new window.THREE.Raycaster()
 names.forEach((n,i)=>menu.add(new Option((i+1)+' · '+n,slugs[i])))
 menu.onchange=()=>{navigate('park'+(menu.value?'/'+menu.value:''))}
 let id=-1,active=false,data,raf=0,now=0,elapsed=0,down,lastShadowTick=0
 let stationRoots=[]
 function pause(){
  cancelAnimationFrame(raf);raf=0;play.textContent='Başlat'
 }
 function update(draw=true){
  if(!data||id<0)return
  const v=+input.value
  time.max=id===6?planets[v][1]*lightSeconds/solarSpeed(planets[v][1]):configs[id][5]
  elapsed=Math.min(+time.max,elapsed)
  time.value=elapsed
  measureEl.textContent=data.stations[id](elapsed,v,+hours.value)
  unitEl.textContent=id===6?planets[v][0]:String(v).replace('.',',')
  hourLabelEl.textContent=hours.value+' sa'
  secondsEl.textContent=elapsed.toLocaleString('tr-TR',{maximumFractionDigits:2})+' s'
  if(goalBox&&challenges[id]){
   const [text,check]=challenges[id]
   if(check(v,elapsed,+hours.value)&&!done.has(id)){
    done.add(id)
    try{localStorage.setItem(doneKey,JSON.stringify([...done]))}catch{}
    window.dispatchEvent(new CustomEvent('campus-park-done',{detail:id}))
   }
   const ok=done.has(id)
   const gk=id+':'+(ok?1:0)
   if(gk!==lastGoalKey){
    lastGoalKey=gk
    goalBox.classList.toggle('done',ok)
    goalBox.replaceChildren()
    const b=document.createElement('b');b.textContent=ok?'✓ Hedef tamamlandı':'Mini hedef'
    const sp=document.createElement('span');sp.textContent=text
    goalBox.append(b,sp)
   }
  }
  if(draw)render()
 }
 function tick(){
  const tNow=performance.now()
  elapsed=(tNow-now)/1000
  const skipShadow=id===2||id===3||id===6
  const doShadow=!skipShadow&&tNow-lastShadowTick>=65
  update(false)
  if(doShadow){lastShadowTick=tNow;render(false)}
  else render(true)
  if(elapsed>=+time.max)pause()
  else raf=requestAnimationFrame(tick)
 }
 play.onclick=()=>{
  if(raf)return pause()
  if(elapsed>=+time.max)elapsed=0
  now=performance.now()-elapsed*1000
  play.textContent='Duraklat';raf=requestAnimationFrame(tick)
 }
 get('#focus').onclick=()=>{
  if(id===6){
   const z=110-3.4*planets[+input.value][1]
   focus(218,3.4,z+1.1,214,1.42,z)
  }else if(id===2){
   focus(205.6,3.6,58,205.6,2.72,51)
  }else if(id===4){
   const x=203-5*Math.cos(Math.PI*elapsed/5)
   focus(x,1.349,93.35,x,1.349,91)
  }else focus(...parkViews[id+1])
 }
 get('#reset').onclick=()=>{pause();elapsed=0;hours.value=0;input.value=configs[id][4];update();focus(...parkViews[id+1])}
 time.oninput=()=>{pause();elapsed=+time.value;update()}
 hours.oninput=input.oninput=()=>{pause();update()}
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]},{signal})
 canvas.addEventListener('click',e=>{
  if(!active||!data||!stationRoots.length||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
  const b=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera)
  let obj=ray.intersectObjects(stationRoots,true)[0]?.object
  while(obj&&obj.userData.station===undefined)obj=obj.parent
  if(obj)navigate('park/'+slugs[obj.userData.station])
 },{signal})
 const apply=(model,on,i)=>{
  pause();menu.hidden=!on;panel.hidden=!on||i===0
  data=model.userData.experiments
  if(!data){active=false;return}
  if(!stationRoots.length&&data.park){
   stationRoots=data.park.children.filter(c=>c.userData?.station!==undefined)
  }
  active=on
  data.stations.forEach((fn,k)=>fn([0,0,2,2,2.5,.25,0][k],configs[k][4],0))
  if(!on)return
  id=i-1;menu.value=slugs[id]||''
  if(i===0)return
  collapse(false)
  listen.hidden=id!==3
  const [desc,min,max,step,value,,note]=configs[id]
  get('h2').textContent=names[id];get('p').textContent=note
  get('#param').textContent=desc
  Object.assign(input,{min,max,step,value})
  get('#focus').textContent=id===6?'Gezegene git':id===4?'Aralığı gör':id===2?'Tayf':'Odakla'
  hours.parentElement.hidden=id!==0;hours.value=0
  elapsed=[0,0,2,2,2.5,.25,0][id]
  lastGoalKey=''
  update(false)
 }
 apply.dispose=()=>{
  ac.abort()
  pause()
  for(const old of activeTones)try{old.stop()}catch{}
  activeTones=[]
  audio?.close?.().catch?.(()=>{})
  audio=null
 }
 return apply
}
