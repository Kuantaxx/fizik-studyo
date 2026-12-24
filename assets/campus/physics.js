// SI units. The render layer uses the same results as the instrument readouts.
export const g=9.81, rad=Math.PI/180, day=86164.09, tau=2*Math.PI
export function pendulum(t,lat,hours){
 const rate=tau*Math.sin(lat*rad)/day
 const azimuth=rate*(hours*3600+t)
 const period=tau*Math.sqrt(8/g)
 const a=.18*Math.cos(tau*t/period)
 return {azimuth,period,h:8*Math.sin(a),drop:8*Math.cos(a),hours:rate===0?Infinity:tau/Math.abs(rate)/3600}
}
// Invert the pendulum time integral using sin(theta/2)=k sin(u).
// Adjacent equal spheres transfer velocity instantaneously at the bottom.
const L=3.1,alpha=32*rad,k=Math.sin(alpha/2)
const ts=[0],N=2048
for(let i=1;i<=N;i++){
 const du=Math.PI/(2*N)
 ts.push(ts[i-1]+du*Math.sqrt(L/g)/Math.sqrt(1-(k*Math.sin((i-.5)*du))**2))
}
export const quarter=ts[N]
export function cradle(t,n){
 const phase=(t/quarter)%4
 const right=phase>=1&&phase<3
 const f=Math.abs(phase-(right?2:phase>=3?4:0))
 const time=quarter*(1-f)
 let lo=0,hi=N
 while(hi-lo>1){const j=(hi+lo)>>1;if(ts[j]<time)lo=j;else hi=j}
 const u=(lo+(time-ts[lo])/(ts[hi]-ts[lo]))*Math.PI/(2*N)
 const a=2*Math.asin(k*Math.sin(u)),v=Math.sqrt(Math.max(0,2*g*L*(Math.cos(a)-Math.cos(alpha))))
 return {angles:Array.from({length:5},(_,j)=>right?(j>=5-n?a:0):(j<n?-a:0)),v,
  kinetic:n*.5*v*v,potential:n*g*L*(1-Math.cos(a)),momentum:n*v*(phase<2?1:-1)}
}
export const spectrum=[[656.3,1.51432,0xff3032],[589.3,1.51673,0xffbd19],[546.1,1.51872,0x42ff59],[486.1,1.52238,0x00cfff],[435.8,1.52668,0x6855ff],[404.7,1.53024,0xbe5bff]]
export function prism(inc,n){
 const r=Math.asin(Math.max(-1,Math.min(1,Math.sin(inc*rad)/n))),r2=Math.PI/3-r
 const exit=Math.asin(Math.max(-1,Math.min(1,n*Math.sin(r2))))
 const inside=r-Math.PI/6,out=Math.PI/6-exit
 const x=(Math.sqrt(3)-Math.tan(inside))/(Math.sqrt(3)+Math.tan(inside))
 const y=(x+1)*Math.tan(inside)
 return {r,r2,exit,x,y,out,deviation:inc+exit/rad-60}
}
export const focal=1.2,span=12
export const sag=r=>r*r/(4*focal)
export function echo(r,celsius){
 const d=sag(r),leg=Math.hypot(focal-d,r),length=2*leg+span-2*d
 const speed=331.3*Math.sqrt(1+celsius/273.15)
 return {d,leg,length,speed,delay:length/speed}
}
// Ideal opposed magnetic poles with constant gap flux coefficient B = C I / gap.
// Forces are calculated for the whole array. Lateral guidance is assumed.
export function train(t,I){
 const mass=1200,B=Math.sqrt(2*4e-7*Math.PI*mass*g/.8)
 const gap=.0008*I/B,omega=tau/10
 return {gap,B,lift:B*B*.8/(2*4e-7*Math.PI),x:-5*Math.cos(omega*t),v:5*omega*Math.sin(omega*t),drive:mass*5*omega**2*Math.cos(omega*t)}
}
export const planets=[['Merkür',.3871,0x9a8979],['Venüs',.7233,0xeaba72],['Dünya',1,0x298dc5],['Mars',1.5237,0xcf562f],['Jüpiter',5.2029,0xd6a579],['Satürn',9.5367,0xe9c58c],['Uranüs',19.1892,0x74ccda],['Neptün',30.0699,0x405ad1]]
export const lightSeconds=149597870700/299792458,scale=3.4
export const solarSpeed=d=>d<2?100:1000
export function bike(t,rpm){
 const a=tau*rpm/60,W=14*a
 return {phase:a*t,input:W,power:.8*W,energy:.8*W*t}
}
