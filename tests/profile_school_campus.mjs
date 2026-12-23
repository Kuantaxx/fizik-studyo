// Compare the same camera paths on one machine. Counts include shadow and mirror passes.
import {chromium} from 'playwright'
import {classroomServer} from '../scripts/city_classroom.mjs'
const server=classroomServer()
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
 const p=await browser.newPage({viewport:{width:1366,height:800},serviceWorkers:'block'})
 p.on('pageerror',e=>console.error(e.message))
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,400))})
 await p.addInitScript(()=>{
  const proto=WebGL2RenderingContext.prototype
  window.framesLog=[]
  let calls=0,triangles=0,last=0
  for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){
   const draw=proto[name]
   proto[name]=function(...args){
    calls++
    const count=args[name.includes('Arrays')?2:1]
    triangles+=count*(name.includes('Instanced')?args.at(-1):1)/3
    const result=draw.apply(this,args)
    if(count===6&&calls>10&&this.getParameter(this.FRAMEBUFFER_BINDING)===null){
     const now=performance.now()
     framesLog.push({dt:now-last,triangles,calls})
     last=now;calls=triangles=0
    }
    return result
   }
  }
 })
 await p.goto('http://127.0.0.1:'+server.address().port+'/assets/campus/index.html')
 await p.waitForSelector('body[data-ready=kampus]',{timeout:90000})
 console.log('ready(ms)',await p.evaluate(()=>Math.round(performance.now())))
 for(const hash of ['kampus','kampus/yuru','vadi/yuru','park/yuru']){
  await p.evaluate(h=>location.replace('#'+h),hash)
  // The overview and its walk share an area ID. Wait for the walk itself
  // before pressing W, otherwise the hash change can swallow the keydown.
  const walking=hash.endsWith('yuru')
  const state=walking?'.walking':':not(.walking)'
  await p.waitForSelector('body[data-ready='+hash.split('/')[0]+']'+state)
  if(walking)await p.keyboard.down('w')
  await p.waitForTimeout(900)
  await p.evaluate(()=>{framesLog.length=0})
  await p.waitForTimeout(3500)
  const data=await p.evaluate(()=>framesLog.slice())
  await p.keyboard.up('w')
  const avg=k=>data.reduce((s,r)=>s+r[k],0)/data.length
  const dt=data.map(r=>r.dt).sort((a,b)=>a-b)
  console.log(hash,{n:data.length,fps:+(1000/avg('dt')).toFixed(1),p95:Math.round(dt[Math.floor(dt.length*.95)]),calls:Math.round(avg('calls')),triangles:Math.round(avg('triangles'))})
 }
} finally {await browser.close();server.close()}
