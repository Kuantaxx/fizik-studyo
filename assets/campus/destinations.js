// Coordinates are in the viewer's X,Z plane. View IDs also identify the
// corresponding menu option when the campus is explored from above.
export const sites = [
  ['kampus',4,-61,44,9,'9. sınıf deneyleri'],
  ['kampus',20,61,44,10,'10. sınıf deneyleri'],
  ['kampus',18,-61,-44,11,'11. sınıf deneyleri'],
  ['kampus',19,61,-44,12,'12. sınıf deneyleri'],
  ['kampus',6,-134,-35,'catalogue','Deney Dolabı'],
  ['kampus',7,-134,-170],
  ['kampus',17,-171,50],
  ['kampus',8,-61,-99,'catalogue','Laboratuvar deneyleri'],
  ['kampus',9,61,-166,'workshop','Deneyap Atölyesi'],
  ['kampus',10,-134,25,'museum','Bilim Tarihi Müzesi'],
  ['kampus',11,-61,-166,'tua','Uzay Ajansı'],
  ['kampus',12,130,78,'technology','Türkiye Yüzyılı Teknoloji Merkezi'],
  ['kampus',14,61,84,'waves','Dalga deneyleri'],
  ['kampus',15,0,-98,'orbit','Gök mekaniği'],
  ['kampus',16,61,-99,'matter','Madde ve parçacıklar'],
  ['vadi',10,222,-25],
  ['vadi',4,368,-26,'missions','Görevler'],
  ['vadi',5,274,43,'catalogue','Deney Dolabı'],
  ['vadi',6,470,-107,'aviation','Uçuş ve aerodinamik'],
  ['vadi',7,274,-107,'seismic','Deprem ve titreşim'],
  ['vadi',8,470,43,'energy','Enerji deneyleri']
].map(([area,view,x,z,action,title])=>({area,view,x,z,action,title}))

const filters={
 catalogue:()=>true,
 energy:s=>s.theme==='Enerji',
 waves:s=>s.theme==='Dalgalar',
 aviation:s=>/kanat|hava direnci|bernoulli|açık hava basıncı/i.test(s.title),
 seismic:s=>/deprem|rezonans|enine ve boyuna|harmonik hareket/i.test(s.title),
 orbit:s=>/kepler|kütle çekim|yörünge|uydu|gezegenlerde çekim|teleskop|elektromanyetik dalga spektrumu/i.test(s.title),
 pendulum:s=>/sarkaç|periyot/i.test(s.title),
 matter:s=>s.theme==='Madde ve Doğası'
}
const hubNotes={
 workshop:'Uygulamalı tasarım ve deney atölyesi',
 museum:'Bilim tarihi sergisi ve dönüm noktaları',
 tua:'Uzay, yörünge ve uydu görevleri',
 technology:'Türkiye Yüzyılı teknoloji ve inovasyon',
 missions:'Sokratik görevler ve keşif senaryoları'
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
 else if(Object.hasOwn(filters,action))list=sims.filter(filters[action])
 if(!list.length)return {count:0,done:0,note:hubNotes[action]||'',themeList:[]}
 const seen=visitedCodes()
 const done=list.filter(s=>seen.has(s.code)).length
 const themeList=[...new Set(list.map(s=>s.theme).filter(Boolean))]
 const themes=themeList.slice(0,3).join(', ')
 return {count:list.length,done,themes,themeList}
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
export function showEntrance(area,view){
  const site=sites.find(s=>s.area===area&&s.view===view&&s.action)
  const button=document.querySelector('#entrance')
  const preview=document.querySelector('#site-preview')
  button.hidden=!site
  button.onclick=null
  if(preview)preview.hidden=!site
  if(site){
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
// Do not add an iframe history entry on every change of view.
export function navigate(route){ location.replace('#'+route) }

// The GLB batches meshes by material across multiple buildings. Pick the
// visible surface first, then look up its position in the campus layout.
export function bindBuildings(canvas,camera,activeModel,select){
  const T=window.THREE,ray=new T.Raycaster()
  let start=null,model,facades
  canvas.addEventListener('pointerdown',e=>{
    start=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null
  })
  canvas.addEventListener('pointermove',e=>{
    if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)start=null
  })
  canvas.addEventListener('pointerup',e=>{
    const current=activeModel()
    if(!current||!start||!e.isPrimary)return
    start=null
    if(current!==model){
      model=current
      facades=[]
      for(const layer of ['Architecture','Brickwork','Steel','Windows','CurtainWall','Copper','Enamel']){
        model.getObjectByName(layer)?.traverse(o=>{if(o.isMesh)facades.push(o)})
      }
    }
    const b=canvas.getBoundingClientRect()
    ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera)
    const point=ray.intersectObjects(facades,false)[0]?.point
    if(!point||point.y<1.2)return
    const site=nearbySite(point.x,point.z)
    if(!site)return
    const dx=Math.abs(site.x-point.x),dz=Math.abs(site.z-point.z)
    if(site.area==='kampus'&&(dx>23||dz>(typeof site.action==='number'?12:19)))return
    select(site.area,site.view)
  })
}
