import {sites,siteStats,lastVisitedSim,favoriteSites,expoPassportSummary,expoPassportDetails,visit} from './destinations.js'

// Heights and half-footprints in model metres. Simple volumes keep labels
// behind nearer buildings without raycasting the full campus on every turn.
const shapes={
 kampus:{
  4:[15.4,21,10],20:[15.4,21,10],18:[15.4,21,10],19:[15.4,21,10],
  6:[30.5,20,17.5,'Bilim İnsanları Müzesi'],7:[19,16,16,'Tıbbi Fizik'],8:[12,19,11,'Metroloji Sergisi'],9:[14,21,11,'Deneyap'],10:[19,18,12,'Bilim Eserleri Müzesi'],
  11:[23,20,10,'Uzay Ajansı'],12:[19,21,15,'Teknoloji Merkezi'],14:[1,0,0,'Dalga Havuzu'],
  15:[31,14,14,'Gözlemevi'],16:[11,16,16,'Parçacık & Kuantum'],17:[14,4,12]
 },
 vadi:{
  4:[23,28,17,'TEKNOFEST'],5:[18,26,14,'İleri Malzeme'],6:[21,27,17,'Fotonik & Fiber Optik'],
  7:[20,20,13,'Deprem Sergisi'],8:[19,27,15,'Füzyon & Plazma'],10:[14,4,15]
 }
}
export function buildingLabels(camera,select,signal){
 const T=window.THREE
 const opts=signal?{signal}:undefined
 const root=document.querySelector('#building-labels')
 const toggle=document.querySelector('#labels-enabled')
 const extraToggle=document.querySelector('#extra-labels-enabled')
 const key='campus.labels'
 const extraKey='campus.extraLabels'
 try{toggle.checked=localStorage.getItem(key)!=='off'}catch{}
 if(extraToggle){try{extraToggle.checked=localStorage.getItem(extraKey)==='on'}catch{}}
 root.hidden=!toggle.checked
 const labels=sites.map(({area,view,x,z,action})=>{
  const shape=shapes[area]?.[view]
  if(!shape)return null
  const [height,w,d,short]=shape
  const menu=document.querySelector(area==='vadi'?'#valley-menu':'select[data-campus]')
  const opt=menu.querySelector('option[value="'+view+'"]')
  if(!opt)return null
  const name=opt.textContent
  const button=document.createElement('button')
  button.type='button'
  button.textContent=short||name
  button.title=name
  button.setAttribute('aria-label',name)
  button.dataset.site=area+'-'+view
  const grade=typeof action==='number'
  let badge=null,resumeDot=null
  const favStar=document.createElement('span')
  favStar.className='fav-star'
  favStar.setAttribute('aria-hidden','true')
  favStar.textContent='★'
  favStar.hidden=true
  button.prepend(favStar)
  if(grade){
   button.className='grade'
   badge=document.createElement('span')
   badge.className='prog'
   badge.hidden=true
   resumeDot=document.createElement('span')
   resumeDot.className='resume-dot'
   resumeDot.textContent='Devam'
   resumeDot.hidden=true
   button.append(badge,resumeDot)
  }else if(typeof action==='string'){
   badge=document.createElement('span')
   badge.className='prog'
   badge.hidden=true
   button.append(badge)
  }
  if(area==='vadi')button.className='valley'
  button.onclick=()=>select(area,view)
  root.append(button)
  const anchor=new T.Vector3(x,height,z)
  const box=w?new T.Box3(new T.Vector3(x-w,0,z-d),new T.Vector3(x+w,height*.86,z+d)):null
  return {id:area+'-'+view,area,action,badge,resumeDot,favStar,button,anchor,box,grade,shown:false}
 }).filter(Boolean)
 const passportPill=document.querySelector('#expo-passport-pill')
 const passportModal=document.querySelector('#passport-modal')
 const passportMeta=document.querySelector('#passport-meta')
 const passportList=document.querySelector('#passport-list')
 const passportClose=document.querySelector('#passport-close')
 function renderPassportModal(){
  if(!passportModal||!passportList||!passportMeta)return
  const d=expoPassportDetails()
  const pct=d.totalAll?Math.round(100*d.doneAll/d.totalAll):0
  const tier=pct>=100?['🏆 Kampüs Ustası','Tüm salonlar tamamlandı']:pct>=75?['🥇 Altın Araştırmacı','Bitişe çok az kaldı']:pct>=25?['🧭 Bilim Yolcusu','Salonlarda ilerliyorsun']:['🌱 Meraklı Kaşif','İlk duraklarını keşfet']
  passportMeta.innerHTML='<span>'+d.doneAll+'/'+d.totalAll+' eser gezildi (%'+pct+')</span><span>'+d.quizAnswered+' soru çözüldü</span>'
  passportList.replaceChildren()
  const badge=document.createElement('div')
  badge.className='pm-badge'
  badge.innerHTML='<strong>'+tier[0]+'</strong><small>'+tier[1]+'</small>'
  passportList.append(badge)
  for(const h of d.halls){
   const btn=document.createElement('button')
   btn.type='button';btn.className='pm-row'
   const hp=h.total?Math.round(100*h.done/h.total):0
   btn.innerHTML='<span class="pm-row-top"><span></span><small>'+h.done+'/'+h.total+(h.done>=h.total?' ✓':'')+'</small></span><span class="pm-bar"><i style="width:'+hp+'%"></i></span>'
   btn.firstChild.firstChild.textContent=h.title
   btn.onclick=()=>{
    passportModal.hidden=true
    passportPill?.setAttribute('aria-expanded','false')
    if(h.id==='acoustics')visit('acoustics')
    else select(h.area,h.view)
   }
   passportList.append(btn)
  }
 }
 if(passportPill&&passportModal){
  passportPill.onclick=()=>{
   const open=passportModal.hidden
   if(open){
    renderPassportModal()
    const qb=document.querySelector('#quest-box');if(qb){qb.hidden=true;document.querySelector('#quest-toggle')?.setAttribute('aria-pressed','false')}
   }
   passportModal.hidden=!open
   passportPill.setAttribute('aria-expanded',String(open))
   if(open)(passportClose||passportModal.querySelector('button'))?.focus()
  }
  if(passportClose)passportClose.onclick=()=>{passportModal.hidden=true;passportPill.setAttribute('aria-expanded','false');passportPill.focus()}
  passportModal.addEventListener('keydown',e=>{
   if(e.key!=='Tab'||passportModal.hidden)return
   const focusables=[...passportModal.querySelectorAll('button:not([disabled]),[tabindex]:not([tabindex="-1"])')]
   if(!focusables.length)return
   const first=focusables[0],last=focusables[focusables.length-1]
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  },opts)
  document.addEventListener('pointerdown',e=>{if(!passportModal.hidden&&!passportModal.contains(e.target)&&e.target!==passportPill){passportModal.hidden=true;passportPill.setAttribute('aria-expanded','false')}},opts)
 }
 let previousArea,previousWalk,previousExtra,width=0,height=0,badgeDirty=false
 function refreshBadges(){
  const last=lastVisitedSim(),favs=favoriteSites(),pass=expoPassportSummary()
  if(passportPill){
   passportPill.hidden=false
   const complete=pass.doneAll>=pass.totalAll
   passportPill.classList.toggle('is-complete',complete)
   passportPill.textContent=complete?'🏅 Bilim Gezgini · '+pass.doneAll+'/'+pass.totalAll:'🎫 Sergi Pasaportu · '+pass.doneAll+'/'+pass.totalAll
   if(passportModal&&!passportModal.hidden)renderPassportModal()
  }
  for(const item of labels){
   item.favStar.hidden=!favs.has(item.id)
   if(item.badge){
    const st=siteStats(item.action)
    if(st.count&&st.done>0){
     item.badge.textContent='%'+Math.round(100*st.done/st.count)
     item.badge.hidden=false
    }else if(st.expoTotal&&st.expoDone>0){
     item.badge.textContent=st.expoDone>=st.expoTotal?'✓':st.expoDone+'/'+st.expoTotal
     item.badge.hidden=false
    }else item.badge.hidden=true
   }
   if(item.resumeDot){
    const isLast=Boolean(last&&Number(last.grade)===item.action)
    item.resumeDot.hidden=!isLast
    item.resumeDot.title=isLast?'Kaldığın yerden devam et: '+last.title:''
   }
   item.w=item.button.offsetWidth
   item.h=item.button.offsetHeight
  }
  badgeDirty=true
  if(previousArea)update(previousArea,previousWalk)
 }
 refreshBadges()
 window.addEventListener('focus',refreshBadges,opts)
 window.addEventListener('campus-fav-change',refreshBadges,opts)
 window.addEventListener('campus-expo-progress',refreshBadges,opts)
 const vp=new T.Matrix4(),lastVp=new T.Matrix4()
 const ray=new T.Ray(),hit=new T.Vector3(),point=new T.Vector3()
 const used=[]
 function update(area,walk){
  if(!toggle.checked||!area)return
  const showExtra=Boolean(extraToggle?.checked)
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const resize=width!==innerWidth||height!==innerHeight
  if(!resize&&!badgeDirty&&previousArea===area&&previousWalk===walk&&previousExtra===showExtra&&lastVp.equals(vp))return
  badgeDirty=false
  lastVp.copy(vp)
  previousArea=area
  previousWalk=walk
  previousExtra=showExtra
  if(root.inert!==walk)root.inert=walk
  if(resize||!labels[0]?.w){
   width=innerWidth;height=innerHeight
   for(const item of labels){
    item.w=item.button.offsetWidth
    item.h=item.button.offsetHeight
   }
  }
  const eye=camera.position
  const top=walk?(width<761?184:118):(width<651?96:74)
  const bottom=height-(width<581?104:80)
  const candidates=[]
  if(walk||area!=='park'&&eye.y>3){
   for(const item of labels){
    if(!item.grade&&!showExtra)continue
    const a=item.anchor
    const distance=Math.hypot(eye.x-a.x,eye.z-a.z)
    if(walk&&distance>95)continue
    point.copy(a)
    // At eye level the roof can be above the screen. Follow the facade.
    if(eye.y<12)point.y=Math.min(a.y,eye.y+.23*distance)
    const range=eye.distanceTo(point)
    ray.origin.copy(eye)
    ray.direction.subVectors(point,eye).normalize()
    point.applyMatrix4(vp)
    if(point.z<0||point.z>1||Math.abs(point.x)>1)continue
    const x=Math.round((1+point.x)*width/2-item.w/2)
    const y=Math.round((1-point.y)*height/2-item.h-12)
    if(x<5||x+item.w>width-5||y<top||y+item.h>bottom)continue
    if(labels.some(other=>other!==item&&other.box&&!other.box.containsPoint(eye)&&ray.intersectBox(other.box,hit)&&eye.distanceToSquared(hit)<range*range))continue
    item.x=x;item.y=y
    item.priority=range-(item.grade&&!walk?90:0)-(item.area===area?45:0)
    candidates.push(item)
   }
  }
  used.length=0
  candidates.sort((a,b)=>a.priority-b.priority)
  const hits=(cx,cy,w,h)=>used.some(b=>cx<b.x+b.w+6&&cx+w+6>b.x&&cy<b.y+b.h+6&&cy+h+6>b.y)
  const maxLift=walk?24:64
  for(const item of candidates){
   const {x,y,w,h}=item
   let ny=y
   while(hits(x,ny,w,h)&&y-ny<maxLift)ny-=6
   if(ny<top||hits(x,ny,w,h))continue
   item.y=ny
   used.push(item)
   item.button.style.transform='translate('+x+'px,'+ny+'px)'
   item.button.style.setProperty('--stem',(10+y-ny)+'px')
   if(walk&&used.length===3)break
  }
  for(const item of labels){
   const shown=used.includes(item)
   if(item.shown===shown)continue
   item.shown=shown
   item.button.style.visibility=shown?'visible':'hidden'
  }
 }
 toggle.onchange=()=>{
  try{localStorage.setItem(key,toggle.checked?'on':'off')}catch{}
  root.hidden=!toggle.checked
  width=0
  if(toggle.checked)update(document.body.dataset.ready,document.body.classList.contains('walking'))
 }
 if(extraToggle){
  extraToggle.onchange=()=>{
   try{localStorage.setItem(extraKey,extraToggle.checked?'on':'off')}catch{}
   width=0
   update(document.body.dataset.ready,document.body.classList.contains('walking'))
  }
 }
 return update
}
