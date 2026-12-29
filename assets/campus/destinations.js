// Coordinates are in the viewer's X,Z plane. View IDs also identify the
// corresponding menu option when the campus is explored from above.
export const sites = [
  ['kampus',4,-61,44,9,'9. sınıf deneyleri'],
  ['kampus',20,61,44,10,'10. sınıf deneyleri'],
  ['kampus',18,-61,-44,11,'11. sınıf deneyleri'],
  ['kampus',19,61,-44,12,'12. sınıf deneyleri'],
  ['kampus',6,-134,-35,'scientists','Bilim İnsanları Müzesi'],
  ['kampus',7,-134,-101,'medical_physics','Tıbbi Fizik ve Görüntüleme Sergisi'],
  ['kampus',17,-173,50,null,'Tren İstasyonu'],
  ['kampus',8,-61,-99,'metrology','Ölçüm ve Metroloji Sergisi'],
  ['kampus',9,61,-166,'workshop','Deneyap Atölyesi'],
  ['kampus',10,-134,25,'museum','Bilim Eserleri Müzesi'],
  ['kampus',11,-61,-166,'tua','Uzay Ajansı'],
  ['kampus',12,130,78,'technology','Türkiye Yüzyılı Teknoloji Merkezi'],
  ['kampus',14,61,84,'hydro','Dalga Havuzu ve Kıyı Fiziği Sergisi'],
  ['kampus',15,0,-98,'observatory','Gözlemevi ve Teleskop Sergisi'],
  ['kampus',16,61,-99,'particle','Parçacık Fiziği ve Kuantum Sergisi'],
  ['vadi',10,219,-24,null,'Vadi İstasyonu'],
  ['vadi',4,368,-26,'teknofest','TEKNOFEST Yarışma ve İnovasyon Merkezi'],
  ['vadi',5,274,43,'materials','İleri Malzeme ve Nanoteknoloji Sergisi'],
  ['vadi',6,470,-107,'photonics','Fotonik ve Fiber Optik Sergisi'],
  ['vadi',7,274,-107,'seismic_expo','Deprem Mühendisliği Sergisi'],
  ['vadi',8,470,43,'fusion','Füzyon ve Plazma Fiziği Sergisi']
].map(([area,view,x,z,action,title])=>({area,view,x,z,action,title}))

const EXPO_TOTALS={metrology:5,hydro:5,observatory:5,particle:5,seismic_expo:5,medical_physics:5,teknofest:5,materials:5,photonics:5,fusion:5,museum:10,acoustics:5}
const EXPO_PASSPORT_KEY='tymm_campus_expo_passport_v1'
export function expoPassportSummary(){
 let visited={},quizzes={}
 try{
  const raw=localStorage.getItem(EXPO_PASSPORT_KEY)
  const parsed=raw?JSON.parse(raw):null
  if(parsed&&parsed.visited&&typeof parsed.visited==='object')visited=parsed.visited
  if(parsed&&parsed.quizzes&&typeof parsed.quizzes==='object')quizzes=parsed.quizzes
 }catch{}
 let doneAll=0,totalAll=0,quizAnswered=0
 const byHall={}
 for(const [id,tot] of Object.entries(EXPO_TOTALS)){
  totalAll+=tot
  const arr=Array.isArray(visited[id])?visited[id]:[]
  const done=new Set(arr.filter(i=>Number.isInteger(i)&&i>=0&&i<tot)).size
  const qObj=quizzes[id]&&typeof quizzes[id]==='object'?quizzes[id]:{}
  const qCount=Object.keys(qObj).length
  quizAnswered+=qCount
  byHall[id]={done,total:tot,quizAnswered:qCount}
  doneAll+=done
 }
 return {doneAll,totalAll,quizAnswered,byHall}
}
export function expoPassportDetails(){
 const sum=expoPassportSummary()
 const halls=Object.entries(EXPO_TOTALS).map(([id,total])=>{
  const site=sites.find(s=>s.action===id)
  const fallbackTitle=id==='acoustics'?'Akustik ve Ses Fiziği Sergisi':id
  const st=sum.byHall[id]||{done:0,total,quizAnswered:0}
  return {id,title:site?.title||fallbackTitle,area:site?.area||'kampus',view:site?.view||14,done:st.done,total,quizAnswered:st.quizAnswered||0}
 })
 return {...sum,halls}
}
const hubNotes={
 workshop:'3B serbest tasarım ve deney atölyesi',
 scientists:'3B Bilim İnsanları Müzesi · 50 bilim insanının hayatı ve portre galerisi',
 museum:'Sergi (10 Eser) · İbnü’l-Heysem, El-Cezeri, Galileo, Torricelli, Newton, Volta, Young, Faraday, Foucault ve Curie',
 tua:'3B Uzay Ajansı görev merkezi ve uydular',
 technology:'3B Türkiye Yüzyılı Teknoloji Merkezi',
 medical_physics:'Sergi (5 Eser) · MR, PET antimadde, Doppler ultrason, BT ve proton terapi',
 metrology:'Sergi (5 Eser) · Kibble terazisi, Sezyum-133 atom saati, lazer interferometre, üçlü nokta ve Kuantum Hall',
 hydro:'Sergi (5 Eser) · Dalga tankı, tetrapod dalgakıran, OWC dalga enerjisi, kavitasyon ve tsunami kanalı',
 observatory:'Sergi (5 Eser) · Semerkant sekstantı, DAG 4m, James Webb, VLBI kara delik ve Echelle tayfçekeri',
 particle:'Sergi (5 Eser) · CERN LHC, ATLAS, bulut odası, TARLA ve kuantum soğutucu',
 teknofest:'TEKNOFEST (5 Eser) · Roket, Efficiency Challenge, ROV, Sürü İHA ve Hyperloop',
 materials:'Sergi (5 Eser) · Meissner Maglev, grafen, aerojel, Nitinol ve metamateryaller',
 photonics:'Sergi (5 Eser) · Fiber optik, holografi, femtosaniye lazer, optik cımbız ve LiDAR',
 seismic_expo:'Sergi (5 Eser) · Sismograf, taban izolatörleri, TMD, 6 eksen sarsma tablası ve zemin sıvılaşması',
 fusion:'Sergi (5 Eser) · Tokamak, lazer füzyon, Stellarator, divertör ve lityum örtüsü',
 acoustics:'Sergi (5 Eser) · Süleymaniye küpleri, yankısız oda, ANC, Chladni plakaları ve akustik levitasyon'
}
export function allSims(){
 try{return Array.isArray(window.parent?.__ALL_SIMS__)?window.parent.__ALL_SIMS__:[]}catch{return []}
}
export function visitedList(){
 try{
  const raw=localStorage.getItem('tymm_visited_sims_v3')
  const arr=raw?JSON.parse(raw):[]
  return Array.isArray(arr)?arr:[]
 }catch{return []}
}
export function visitedCodes(){return new Set(visitedList())}
export function lastVisitedSim(){
 const list=visitedList(),sims=allSims()
 for(let i=list.length-1;i>=0;i--){
  const hit=sims.find(s=>s.code===list[i])
  if(hit)return hit
 }
 return null
}
const FAV_KEY='campus.fav.sites'
export function favoriteSites(){
 try{const a=JSON.parse(localStorage.getItem(FAV_KEY)||'[]');return new Set(Array.isArray(a)?a:[])}catch{return new Set()}
}
export function toggleFavoriteSite(id){
 const set=favoriteSites()
 if(set.has(id))set.delete(id);else set.add(id)
 try{localStorage.setItem(FAV_KEY,JSON.stringify([...set]))}catch{}
 window.dispatchEvent(new CustomEvent('campus-fav-change'))
 return set.has(id)
}
export function siteStats(action){
 const sims=allSims()
 let list=[]
 if(typeof action==='number')list=sims.filter(s=>Number(s.grade)===action)
 if(!list.length){
  const pass=Object.hasOwn(EXPO_TOTALS,action)?expoPassportSummary().byHall[action]:null
  return {count:0,done:0,note:hubNotes[action]||'',themeList:[],expoDone:pass?.done||0,expoTotal:pass?.total||0}
 }
 const seen=visitedCodes()
 const done=list.filter(s=>seen.has(s.code)).length
 const themeList=[...new Set(list.map(s=>s.theme).filter(Boolean))]
 const themes=themeList.slice(0,3).join(', ')
 return {count:list.length,done,themes,themeList,expoDone:0,expoTotal:0}
}
export function visit(action){
  if(document.pointerLockElement)document.exitPointerLock()
  window.frameElement?.dispatchEvent(new CustomEvent('campus-visit',{detail:action}))
}
export function nearbySite(x,z,direction){
  let nearest, distance=Infinity
  for(const site of sites){
    if(!site.action)continue
    const dx=Math.abs(site.x-x),dz=Math.abs(site.z-z)
    const limit=site.area==='vadi'?40:26
    if(dx>=limit||dz>=limit)continue
    const range=Math.hypot(dx,dz)
    // On foot the nearest door may be behind the student, across the path.
    let score=range
    if(direction&&range){
      const facing=((site.x-x)*direction.x+(site.z-z)*direction.z)/(range*Math.hypot(direction.x,direction.z))
      if(facing<.34)continue
      score=range/facing
    }
    if(score<distance){distance=score;nearest=site}
  }
  return nearest
}
let lastArea=null,lastView=null
export function showEntrance(area,view){
  lastArea=area;lastView=view
  const site=sites.find(s=>s.area===area&&s.view===view)
  const button=document.querySelector('#entrance')
  const preview=document.querySelector('#site-preview')
  const isStation=site&&!site.action&&(site.view===17&&site.area==='kampus'||site.view===10&&site.area==='vadi')
  button.hidden=!site||(!site.action&&!isStation)
  button.onclick=null
  if(preview)preview.hidden=!site
  if(site){
    if(isStation){
      const toVadi=site.area==='kampus'
      button.textContent=toVadi?'Vadi İstasyonuna git →':'Kampüs İstasyonuna git →'
      button.onclick=()=>navigate(toVadi?'vadi':'kampus')
      if(preview){
        preview.querySelector('strong').textContent=site.title
        preview.querySelector('span').textContent=toVadi?'Bilim Lisesi ile Teknoloji Vadisi arası raylı hat durağı':'Teknoloji Vadisi ile Bilim Lisesi arası raylı hat durağı'
        const chips=preview.querySelector('.unit-chips')
        if(chips){chips.replaceChildren();chips.hidden=true}
        preview.hidden=false
      }
      return
    }
    button.textContent=site.title+' · Aç →'
    button.onclick=()=>visit(site.action)
    if(preview){
      const st=siteStats(site.action)
      const parts=[]
      if(st.count){
        parts.push(st.count+' deney')
        if(st.done)parts.push(st.done+'/'+st.count+' incelendi')
        else if(typeof site.action!=='number'&&st.themes)parts.push(st.themes)
      }else if(st.note){
        parts.push(st.note)
        if(st.expoTotal&&st.expoDone>0){
          parts.push(st.expoDone>=st.expoTotal?'✓ Tamamlandı ('+st.expoTotal+'/'+st.expoTotal+')':st.expoDone+'/'+st.expoTotal+' eser gezildi')
        }
      }
      preview.querySelector('strong').textContent=site.title
      preview.querySelector('span').textContent=parts.join(' · ')
      const favBtn=preview.querySelector('#site-fav')
      const siteKey=site.area+'-'+site.view
      if(favBtn){
        const isFav=favoriteSites().has(siteKey)
        favBtn.textContent=isFav?'★':'☆'
        favBtn.setAttribute('aria-pressed',String(isFav))
        favBtn.title=isFav?'Favorilerden çıkar':'Favorilere ekle'
        favBtn.onclick=()=>{
          const on=toggleFavoriteSite(siteKey)
          favBtn.textContent=on?'★':'☆'
          favBtn.setAttribute('aria-pressed',String(on))
          favBtn.title=on?'Favorilerden çıkar':'Favorilere ekle'
        }
      }
      const chips=preview.querySelector('.unit-chips')
      if(chips){
        chips.replaceChildren()
        const lastSim=lastVisitedSim()
        if(site.action==='hydro'){
          const ab=document.createElement('button')
          ab.type='button'
          ab.className='resume-chip'
          ab.textContent='🔊 Akustik ve Ses Fiziği Sergisi →'
          ab.onclick=()=>visit('acoustics')
          chips.append(ab)
        }
        if(typeof site.action==='number'&&lastSim&&Number(lastSim.grade)===site.action){
          const rb=document.createElement('button')
          rb.type='button'
          rb.className='resume-chip'
          rb.textContent='▶ Devam: '+lastSim.title
          rb.onclick=()=>visit({type:'sim',code:lastSim.code})
          chips.append(rb)
        }
        if(typeof site.action==='number'&&st.themeList.length){
          for(const th of st.themeList){
            const b=document.createElement('button')
            b.type='button'
            b.textContent=th
            b.onclick=()=>visit({type:'grade-theme',grade:site.action,theme:th})
            chips.append(b)
          }
        }
        chips.hidden=!chips.childElementCount
      }
      preview.hidden=!parts.length&&!(chips&&!chips.hidden)
    }
  }
}
window.addEventListener('campus-expo-progress',()=>{
  if(lastArea&&lastView!=null)showEntrance(lastArea,lastView)
})
// Do not add an iframe history entry on every change of view.
export function navigate(route){ location.replace('#'+route) }

// The GLB batches meshes by material across multiple buildings. Pick the
// visible surface first, then look up its position in the campus layout.
export function bindBuildings(canvas,camera,activeModel,select,signal){
  const T=window.THREE,ray=new T.Raycaster()
  let start=null,model,facades
  const opts=signal?{signal}:undefined
  canvas.addEventListener('pointerdown',e=>{
    start=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null
  },opts)
  canvas.addEventListener('pointermove',e=>{
    if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)start=null
  },opts)
  canvas.addEventListener('pointercancel',()=>{start=null},opts)
  canvas.addEventListener('pointerup',e=>{
    const current=activeModel()
    if(!current||!start||!e.isPrimary)return
    start=null
    if(current!==model){
      model=current
      facades=[]
      for(const layer of ['Architecture','Brickwork','Steel','Windows','CurtainWall','Copper','Enamel','Basin','ScientistsMuseumBuilding']){
        model.getObjectByName(layer)?.traverse(o=>{if(o.isMesh)facades.push(o)})
      }
    }
    const b=canvas.getBoundingClientRect()
    ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera)
    const hit=ray.intersectObjects(facades,false)[0]
    const point=hit?.point
    if(!point)return
    const isBasin=hit.object?.parent?.name==='Basin'||hit.object?.name==='Basin'
    if(point.y<(isBasin?.35:1.2))return
    const site=nearbySite(point.x,point.z)
    if(!site)return
    const dx=Math.abs(site.x-point.x),dz=Math.abs(site.z-point.z)
    if(site.area==='kampus'&&(dx>24||dz>(typeof site.action==='number'?13:25)))return
    if(site.area==='vadi'&&(dx>30||dz>24))return
    select(site.area,site.view)
  },opts)
}
