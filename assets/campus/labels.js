import {sites,siteStats,lastVisitedSim,favoriteSites} from './destinations.js'

// Heights and half-footprints in model metres. Simple volumes keep labels
// behind nearer buildings without raycasting the full campus on every turn.
const shapes={
 kampus:{
  4:[15.4,21,10],20:[15.4,21,10],18:[15.4,21,10],19:[15.4,21,10],
  6:[19,16,16],7:[11,20,13],8:[12,19,11,'Fizik Lab.'],9:[14,21,11,'Deneyap'],10:[19,18,12,'Bilim Müzesi'],
  11:[23,20,10,'Uzay Ajansı'],12:[19,21,15,'Teknoloji Merkezi'],13:[30,4,4],14:[1,0,0],
  15:[31,14,14],16:[11,16,16,'Halka Araştırma'],17:[14,4,12]
 },
 vadi:{
  4:[23,28,17,'TEKNOFEST'],5:[18,26,14,'TÜBİTAK'],6:[21,27,17,'Havacılık'],
  7:[20,20,13,'Deprem ve Afet'],8:[19,27,15,'Enerji Bilimleri'],10:[14,4,15]
 }
}
export function buildingLabels(camera,select){
 const T=window.THREE
 const root=document.querySelector('#building-labels')
 const toggle=document.querySelector('#labels-enabled')
 const key='campus.labels'
 try{toggle.checked=localStorage.getItem(key)!=='off'}catch{}
 root.hidden=!toggle.checked
 const labels=sites.map(({area,view,x,z,action})=>{
  const [height,w,d,short]=shapes[area][view]
  const menu=document.querySelector(area==='vadi'?'#valley-menu':'select[data-campus]')
  const opt=menu.querySelector('option[value="'+view+'"]')
  if(!opt)return null
  const name=opt.textContent
  const button=document.createElement('button')
  button.textContent=short||name
  button.title=name
  button.dataset.site=area+'-'+view
  const grade=typeof action==='number'
  let badge=null,resumeDot=null
  const favStar=document.createElement('span')
  favStar.className='fav-star'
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
  }
  if(area==='vadi')button.className='valley'
  button.onclick=()=>select(area,view)
  root.append(button)
  const anchor=new T.Vector3(x,height,z)
  const box=w?new T.Box3(new T.Vector3(x-w,0,z-d),new T.Vector3(x+w,height*.86,z+d)):null
  return {id:area+'-'+view,area,action,badge,resumeDot,favStar,button,anchor,box,grade,shown:false}
 }).filter(Boolean)
 function refreshBadges(){
  const last=lastVisitedSim(),favs=favoriteSites()
  for(const item of labels){
   item.favStar.hidden=!favs.has(item.id)
   if(item.badge){
    const st=siteStats(item.action)
    if(st.count&&st.done>0){
     item.badge.textContent='%'+Math.round(100*st.done/st.count)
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
 }
 refreshBadges()
 window.addEventListener('focus',refreshBadges)
 window.addEventListener('campus-fav-change',refreshBadges)
 const vp=new T.Matrix4(),last=new T.Matrix4()
 const ray=new T.Ray(),hit=new T.Vector3(),point=new T.Vector3()
 let previousArea,previousWalk,width=0,height=0
 const used=[]
 function update(area,walk){
  if(!toggle.checked||!area)return
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const resize=width!==innerWidth||height!==innerHeight
  if(!resize&&previousArea===area&&previousWalk===walk&&last.equals(vp))return
  last.copy(vp)
  previousArea=area
  previousWalk=walk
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
    if(labels.some(other=>other!==item&&other.box&&ray.intersectBox(other.box,hit)&&eye.distanceToSquared(hit)<range*range))continue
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
 return update
}
