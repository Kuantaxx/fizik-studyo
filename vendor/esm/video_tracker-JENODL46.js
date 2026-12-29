import{a as ht,b as kt,c as St,d as Ft}from"./chunk-CXSYX6FA.js";import{p as it}from"./chunk-MWT3ROR5.js";import"./chunk-DRRXYZ42.js";var tt=30,Vt=10,qt=.65,Pt=.55,Bt=4.2,Rt=6.35,H=1.4,I=100;function _t(h){return String(h??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function P(h,S,r){return Math.max(S,Math.min(r,h))}function $t(h,S){let r=h.length;if(r<2)return null;let T=0,k=0,o=0,w=0;for(let p=0;p<r;p++)T+=h[p],k+=S[p],o+=h[p]*h[p],w+=h[p]*S[p];let A=r*o-T*T;if(Math.abs(A)<1e-12)return null;let g=(r*w-T*k)/A,v=(k-g*T)/r,V=k/r,M=0,m=0;for(let p=0;p<r;p++){let q=g*h[p]+v;m+=(S[p]-q)**2,M+=(S[p]-V)**2}let x=M>1e-12?P(1-m/M,0,1):1;return{slope:g,intercept:v,r2:x}}function Nt(h,S){let r=h.length;if(r<3)return null;let T=r,k=0,o=0,w=0,A=0,g=0,v=0,V=0,M=0;for(let i=0;i<r;i++)M+=h[i];M/=r;for(let i=0;i<r;i++){let b=h[i]-M,D=b*b;k+=b,o+=D,w+=D*b,A+=D*D,g+=S[i],v+=b*S[i],V+=D*S[i]}let m=[[T,k,o,g],[k,o,w,v],[o,w,A,V]];for(let i=0;i<3;i++){let b=i;for(let F=i+1;F<3;F++)Math.abs(m[F][i])>Math.abs(m[b][i])&&(b=F);if(Math.abs(m[b][i])<1e-12)return null;if(b!==i){let F=m[i];m[i]=m[b],m[b]=F}let D=m[i][i];for(let F=i;F<4;F++)m[i][F]/=D;for(let F=0;F<3;F++){if(F===i)continue;let et=m[F][i];for(let W=i;W<4;W++)m[F][W]-=et*m[i][W]}}let x=m[0][3],p=m[1][3],q=m[2][3],B=p-2*q*M,R=x-p*M+q*M*M;if(!Number.isFinite(q)||!Number.isFinite(B)||!Number.isFinite(R))return null;let z=g/r,_=0,L=0;for(let i=0;i<r;i++){let b=h[i],D=q*b*b+B*b+R;L+=(S[i]-D)**2,_+=(S[i]-z)**2}let X=_>1e-12?P(1-L/_,0,1):1;return{a:q,b:B,c:R,gEst:-2*q,r2:X}}function It(){if(document.getElementById("tf7VideoTrackerStyle"))return;let h=document.createElement("style");h.id="tf7VideoTrackerStyle",h.textContent=`
    #videoTrackerModal .tf7-cm-dialog {
      width: min(1160px, 96vw);
      max-height: 92vh;
    }
    .tf7-vt-body {
      display: grid;
      grid-template-columns: minmax(0, 1.45fr) minmax(300px, 1fr);
      gap: 14px;
      padding: 14px 16px;
      overflow: auto;
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font-family: var(--tf7-sans, system-ui, sans-serif);
    }
    @media (max-width: 900px) {
      .tf7-vt-body { grid-template-columns: 1fr; }
    }
    .tf7-vt-left, .tf7-vt-right {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }
    .tf7-vt-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .tf7-vt-btn {
      padding: 6px 10px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel2, #E9E6DD);
      color: var(--tf7-ink, #15171A);
      font: 700 12px var(--tf7-sans, system-ui, sans-serif);
      cursor: pointer;
    }
    .tf7-vt-btn:hover { background: var(--tf7-hover, #E0DCD1); }
    .tf7-vt-btn.primary {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #fff;
    }
    .tf7-vt-btn.primary:hover { background: var(--tf7-orange-hover, #DF4200); }
    .tf7-vt-btn.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-vt-stage-wrap {
      position: relative;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: #0D1117;
      overflow: hidden;
    }
    .tf7-vt-canvas {
      display: block;
      width: 100%;
      aspect-ratio: 12 / 7;
      cursor: crosshair;
    }
    .tf7-vt-scrubber {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
      font: 600 11.5px var(--tf7-mono, 'Space Mono', monospace);
    }
    .tf7-vt-scale-input {
      width: 74px;
      padding: 4px 6px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font: 700 12px var(--tf7-mono, 'Space Mono', monospace);
    }
    .tf7-vt-reg-cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .tf7-vt-card {
      padding: 8px 10px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-vt-card-label {
      font: 700 10px var(--tf7-mono, 'Space Mono', monospace);
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
      letter-spacing: 0.05em;
    }
    .tf7-vt-card-val {
      margin-top: 3px;
      font: 700 15px var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-ink, #15171A);
    }
    .tf7-vt-graph-box {
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: #0D1117;
      padding: 6px;
    }
    .tf7-vt-graph-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
      gap: 6px;
    }
    .tf7-vt-graph-canvas {
      display: block;
      width: 100%;
      height: 168px;
    }
    .tf7-vt-table-wrap {
      flex: 1;
      min-height: 140px;
      max-height: 220px;
      overflow: auto;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-vt-table {
      width: 100%;
      border-collapse: collapse;
      font: 500 11.5px var(--tf7-mono, 'Space Mono', monospace);
    }
    .tf7-vt-table th {
      position: sticky;
      top: 0;
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-mut, #50565E);
      text-align: right;
      padding: 5px 7px;
      border-bottom: 1px solid var(--tf7-seam-strong, #A8A295);
      font-weight: 700;
    }
    .tf7-vt-table th:first-child, .tf7-vt-table td:first-child { text-align: center; }
    .tf7-vt-table td {
      padding: 4px 7px;
      text-align: right;
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-vt-del-row {
      background: transparent;
      border: none;
      color: var(--tf7-mut, #50565E);
      cursor: pointer;
      font-weight: 700;
      padding: 0 4px;
    }
    .tf7-vt-del-row:hover { color: var(--tf7-orange, #0F6B63); }
    .tf7-vt-hint {
      font: 500 11.5px var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-mut, #50565E);
      padding: 6px 9px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel2, #E9E6DD);
      border-left: 3px solid var(--tf7-orange, #0F6B63);
    }
  `,document.head.appendChild(h)}function Ht({getActiveSim:h,onAnnounce:S}={}){let r=null,T=!1,k="demo",o=null,w=null,A="Örnek İki Boyutta Hareket (Eğik) Videosu",g=720,v=420,V=I,M=!0,m="y",x=!1,p=0,q=H,B=0,R=0,z=tt,_=0,L=[],X=null,i=g/2,b=v/2;function D(t,e){let l=k==="video"&&o?o.currentTime||0:p;L.push({t:l,px:t,py:e}),O(),C(),S?.(L.length+". nokta kaydedildi."),M&&!x&&Z(1)}function F(t){if(!T)return;if(t.key==="Escape"){t.preventDefault(),t.stopPropagation(),J();return}if(St(t,r))return;let e=(t.target?.tagName||"").toUpperCase();if(!["INPUT","TEXTAREA","BUTTON","SELECT"].includes(e)){if(t.target?.id==="vtStageCanvas"){let l=t.shiftKey?10:1;if(t.key==="Enter"){t.preventDefault(),D(i,b);return}if(t.key.startsWith("Arrow")){t.preventDefault();let u=+(t.key==="ArrowRight")-+(t.key==="ArrowLeft"),a=+(t.key==="ArrowDown")-+(t.key==="ArrowUp");i=P(i+u*l,0,g-1),b=P(b+a*l,0,v-1),r.querySelector("#vtCursor").textContent=i+", "+b+" px",C();return}}t.code==="Space"?(t.preventDefault(),ft()):t.key==="ArrowRight"?(t.preventDefault(),Z(1)):t.key==="ArrowLeft"&&(t.preventDefault(),Z(-1))}}function et(){if(w){try{URL.revokeObjectURL(w)}catch{}w=null}}function W(t){let e=qt+Bt*t,l=Math.max(.14,Pt+Rt*t-.5*Vt*t*t);return{x:e,y:l}}function lt(t,e){let l=t/V,u=(v-e)/V;return{xM:l,yM:u}}function st(){let t=[...L].sort((e,l)=>e.t-l.t);return t.map((e,l)=>{let{xM:u,yM:a}=lt(e.px,e.py),s=null,c=null,n=null;if(l>0){let f=t[l-1],d=e.t-f.t;if(Math.abs(d)>1e-5){let y=lt(f.px,f.py);s=(u-y.xM)/d,c=(a-y.yM)/d,n=Math.hypot(s,c)}}return{idx:l+1,t:e.t,x:u,y:a,vx:s,vy:c,v:n,px:e.px,py:e.py,ref:e}})}function ct(t){let e=dt();if(p=P(t,0,Math.max(.01,e)),k==="video"&&o&&Number.isFinite(o.duration))try{o.currentTime=p}catch{}G(),C()}function dt(){return k==="video"&&o&&Number.isFinite(o.duration)&&o.duration>0?o.duration:H}function ft(){if(k==="video"&&o){o.paused?o.play().then(()=>{x=!0,pt(),$()}).catch(()=>{}):(o.pause(),x=!1,$());return}x=!x,x&&p>=H-.01&&(p=0),B=performance.now(),$()}function Z(t){x&&(k==="video"&&o&&o.pause(),x=!1,$());let l=1/(k==="video"?z:tt);ct(p+t*l)}function Et(){if(o)try{o.pause()}catch{}_+=1,x=!1,k="demo",A="Örnek İki Boyutta Hareket (Eğik) Videosu (g = 10 m/s²)",q=H,V=I,p=0,L=[];let t=r?.querySelector("#vtScaleInput");t&&(t.value=String(V));let e=r?.querySelector("#vtSourceLabel");e&&(e.textContent=A),$(),G(),O(),C(),S?.("Örnek İki Boyutta Hareket (Eğik) Videosu yüklendi. Topun üzerine tıklayarak kare kare izle.")}function pt(){if(!o||typeof o.requestVideoFrameCallback!="function")return;let t=++_,e=[],l=(u,a)=>{if(!(t!==_||!o||!a||!Number.isFinite(a.mediaTime))){if(e.push({time:a.mediaTime,frames:a.presentedFrames}),e.length>=12){let s=e[0],c=e[e.length-1],n=c.time-s.time,f=c.frames-s.frames;n>.05&&f>0&&(z=P(f/n,1,240),C()),e=[]}!o.paused&&!o.ended&&o.requestVideoFrameCallback(l)}};o.requestVideoFrameCallback(l)}function Mt(t){if(!t)return;_+=1,z=tt,et(),w=URL.createObjectURL(t),o||(o=document.createElement("video"),o.playsInline=!0,o.muted=!0,o.preload="auto",o.addEventListener("loadedmetadata",()=>{q=Number.isFinite(o.duration)?o.duration:1,p=0,z=tt,pt(),G(),C()}),o.addEventListener("seeked",()=>C()),o.addEventListener("ended",()=>{x=!1,$()})),o.src=w,o.load(),k="video",x=!1,L=[],A=t.name||"Yerel Video";let e=r?.querySelector("#vtSourceLabel");e&&(e.textContent=A),$(),O(),S?.(`Video yüklendi: ${A}`)}function Tt(){let t=st();if(!t.length){S?.("CSV indirmek için önce en az bir nokta işaretleyin.");return}let e="nokta,t_s,x_m,y_m,vx_m_s,vy_m_s,v_m_s",l=t.map(f=>[f.idx,f.t.toFixed(4),f.x.toFixed(4),f.y.toFixed(4),f.vx===null?"":f.vx.toFixed(4),f.vy===null?"":f.vy.toFixed(4),f.v===null?"":f.v.toFixed(4)].join(",")),u=[e,...l].join(`
`),a=new Blob([u],{type:"text/csv;charset=utf-8;"}),s=URL.createObjectURL(a),c=document.createElement("a");c.href=s;let n=(h?.()?.code||"video_tracker").replace(/[^a-zA-Z0-9_-]/g,"_");c.download=`${n}_tracker.csv`,document.body.appendChild(c),c.click(),c.remove(),setTimeout(()=>URL.revokeObjectURL(s),1e3),S?.(`${t.length} nokta CSV olarak indirildi.`)}function Ct(t,e){let l=t.createLinearGradient(0,0,0,v);l.addColorStop(0,"#121822"),l.addColorStop(1,"#1A2332"),t.fillStyle=l,t.fillRect(0,0,g,v),t.strokeStyle="rgba(148, 163, 184, 0.14)",t.lineWidth=1;for(let d=0;d<=g;d+=I/2)t.beginPath(),t.moveTo(d,0),t.lineTo(d,v),t.stroke();for(let d=v;d>=0;d-=I/2)t.beginPath(),t.moveTo(0,d),t.lineTo(g,d),t.stroke();t.fillStyle="#253142",t.fillRect(0,v-14,g,14),t.strokeStyle="rgba(184, 255, 207, 0.45)",t.beginPath(),t.moveTo(0,v-14),t.lineTo(g,v-14),t.stroke();let u=560,a=42;t.fillStyle="#F59E0B",t.fillRect(u,a,I,8),t.fillStyle="#15171A";for(let d=0;d<5;d++)d%2===0&&t.fillRect(u+d*20,a,20,8);t.font='700 11px "Space Mono", monospace',t.fillStyle="#F59E0B",t.fillText("1.00 m (100 px)",u-2,a-6);for(let d=0;d<e;d+=.1){let y=W(d),j=y.x*I,U=v-y.y*I;t.fillStyle="rgba(20, 184, 166, 0.20)",t.beginPath(),t.arc(j,U,8,0,Math.PI*2),t.fill()}let s=W(e),c=s.x*I,n=v-s.y*I,f=t.createRadialGradient(c-4,n-4,2,c,n,13);f.addColorStop(0,"#FFF5CC"),f.addColorStop(.45,"#FF6B1A"),f.addColorStop(1,"#B32D00"),t.fillStyle=f,t.beginPath(),t.arc(c,n,12,0,Math.PI*2),t.fill(),t.strokeStyle="rgba(255,255,255,0.65)",t.lineWidth=1.2,t.stroke()}function C(){if(!r)return;let t=r.querySelector("#vtStageCanvas");if(!t)return;(t.width!==g||t.height!==v)&&(t.width=g,t.height=v);let e=t.getContext("2d");if(!e)return;if(e.clearRect(0,0,g,v),k==="video"&&o&&o.readyState>=2){let a=o.videoWidth||g,s=o.videoHeight||v,c=Math.min(g/a,v/s),n=a*c,f=s*c,d=(g-n)*.5,y=(v-f)*.5;e.fillStyle="#0D1117",e.fillRect(0,0,g,v),e.drawImage(o,d,y,n,f)}else Ct(e,p);let l=[...L].sort((a,s)=>a.t-s.t);l.length>1&&(e.strokeStyle="rgba(56, 189, 248, 0.72)",e.lineWidth=1.8,e.setLineDash([5,4]),e.beginPath(),l.forEach((a,s)=>{s===0?e.moveTo(a.px,a.py):e.lineTo(a.px,a.py)}),e.stroke(),e.setLineDash([])),l.forEach((a,s)=>{let c=s+1;e.strokeStyle="#B8FFCF",e.lineWidth=1.6,e.beginPath(),e.moveTo(a.px-9,a.py),e.lineTo(a.px+9,a.py),e.moveTo(a.px,a.py-9),e.lineTo(a.px,a.py+9),e.stroke(),e.beginPath(),e.arc(a.px,a.py,5.5,0,Math.PI*2),e.strokeStyle="#14B8A6",e.lineWidth=2,e.stroke(),e.font='700 11px "Space Mono", monospace',e.fillStyle="#0D1117",e.fillRect(a.px+8,a.py-18,24,14),e.fillStyle="#F59E0B",e.fillText(`#${c}`,a.px+10,a.py-7)}),document.activeElement===t&&(e.save(),e.beginPath(),e.moveTo(i-9,b),e.lineTo(i+9,b),e.moveTo(i,b-9),e.lineTo(i,b+9),e.strokeStyle="#07110f",e.lineWidth=4,e.stroke(),e.strokeStyle="#fff",e.lineWidth=2,e.stroke(),e.restore());let u=Math.round(p*(k==="video"?z:tt));e.fillStyle="rgba(13, 17, 23, 0.78)",e.fillRect(10,10,210,24),e.font='700 11.5px "Space Mono", monospace',e.fillStyle="#B8FFCF",e.fillText(`t = ${p.toFixed(3)} s · Kare ${u}`,18,26)}function wt(t,e,l){if(!r)return;let u=r.querySelector("#vtGraphCanvas");if(!u)return;let a=Math.min(window.devicePixelRatio||1,2),s=u.clientWidth||320,c=u.clientHeight||168;(u.width!==Math.round(s*a)||u.height!==Math.round(c*a))&&(u.width=Math.round(s*a),u.height=Math.round(c*a));let n=u.getContext("2d");if(!n)return;n.save(),n.scale(a,a),n.fillStyle="#0D1117",n.fillRect(0,0,s,c);let f=38,d=14,y=16,j=24,U=Math.max(40,s-f-d),N=Math.max(40,c-y-j);if(n.strokeStyle="rgba(148, 163, 184, 0.32)",n.lineWidth=1,n.beginPath(),n.moveTo(f,y),n.lineTo(f,y+N),n.lineTo(f+U,y+N),n.stroke(),!t.length){n.font='500 11px "Space Mono", monospace',n.fillStyle="rgba(203, 213, 225, 0.6)",n.fillText("Video üzerinde topa tıklayın → grafik çizilir",f+8,y+N*.5),n.restore();return}let mt=t.map(E=>E.t),bt=t.map(E=>m==="y"?E.y:E.x),K=Math.min(...mt),Q=Math.max(K+.1,...mt),nt=Math.min(0,...bt),yt=Math.max(nt+.5,...bt)*1.08,ot=E=>f+(E-K)/(Q-K)*U,at=E=>y+N-(E-nt)/(yt-nt)*N;if(m==="y"&&e){n.strokeStyle="#14B8A6",n.lineWidth=2,n.beginPath();for(let E=0;E<=50;E++){let Y=K+E/50*(Q-K),rt=e.a*Y*Y+e.b*Y+e.c,gt=ot(Y),xt=P(at(rt),y,y+N);E===0?n.moveTo(gt,xt):n.lineTo(gt,xt)}n.stroke()}else m==="x"&&l&&(n.strokeStyle="#38bdf8",n.lineWidth=2,n.beginPath(),n.moveTo(ot(K),P(at(l.slope*K+l.intercept),y,y+N)),n.lineTo(ot(Q),P(at(l.slope*Q+l.intercept),y,y+N)),n.stroke());t.forEach(E=>{let Y=ot(E.t),rt=at(m==="y"?E.y:E.x);n.fillStyle="#F59E0B",n.beginPath(),n.arc(Y,rt,3.6,0,Math.PI*2),n.fill()}),n.font='600 10px "Space Mono", monospace',n.fillStyle="#B8FFCF",n.fillText(m==="y"?"y (m)":"x (m)",4,12),n.fillText("t (s)",s-34,c-6),n.fillStyle="rgba(203, 213, 225, 0.72)",n.fillText(yt.toFixed(1),4,y+6),n.fillText(nt.toFixed(1),4,y+N),n.fillText(Q.toFixed(2),f+U-24,c-6),n.restore()}function O(){if(!r)return;let t=st(),e=t.map(d=>d.t),l=t.map(d=>d.x),u=t.map(d=>d.y),a=Nt(e,u),s=$t(e,l),c=r.querySelector("#vtRegG"),n=r.querySelector("#vtRegVx");c&&(c.innerHTML=a?it(`${a.gEst.toFixed(2)} m/s² (R²=${a.r2.toFixed(3)})`):"≥3 nokta gerekli"),n&&(n.innerHTML=s?it(`${s.slope.toFixed(2)} m/s (R²=${s.r2.toFixed(3)})`):"≥2 nokta gerekli");let f=r.querySelector("#vtTableBody");f&&(t.length?(f.innerHTML=t.map((d,y)=>`
          <tr>
            <td>#${d.idx}</td>
            <td>${d.t.toFixed(3)}</td>
            <td>${d.x.toFixed(2)}</td>
            <td>${d.y.toFixed(2)}</td>
            <td>${d.v===null?"—":d.v.toFixed(2)}</td>
            <td><button type="button" class="tf7-vt-del-row" data-vt-del="${y}" title="Noktayı sil">×</button></td>
          </tr>
        `).join(""),f.querySelectorAll("[data-vt-del]").forEach(d=>{d.addEventListener("click",()=>{let y=Number(d.getAttribute("data-vt-del")),j=t[y]?.ref;if(j){let U=L.indexOf(j);U>=0&&L.splice(U,1),O(),C()}})})):f.innerHTML='<tr><td colspan="6" style="text-align:center;color:var(--tf7-mut,#50565E);padding:12px;">Henüz nokta yok — video karesine tıklayın.</td></tr>'),wt(t,a,s)}function $(){let t=r?.querySelector("#btnVtPlay");t&&(t.textContent=x?"Duraklat":"Oynat",t.classList.toggle("active",x))}function G(){if(!r)return;let t=dt(),e=r.querySelector("#vtScrubber"),l=r.querySelector("#vtTimeLabel");e&&(e.max=String(t.toFixed(3)),e.value=String(p.toFixed(3))),l&&(l.textContent=`${p.toFixed(2)}s / ${t.toFixed(2)}s`)}function ut(t){if(T){if(x){if(k==="video"&&o)p=o.currentTime||0,G();else{let e=B?Math.min(.08,(t-B)/1e3):0;p+=e,p>=H&&(p=H,x=!1,$()),G()}C()}B=t,R=requestAnimationFrame(ut)}}function vt(){return It(),r||(r=document.createElement("div"),r.id="videoTrackerModal",r.className="tf7-cm-backdrop",r.setAttribute("role","dialog"),r.setAttribute("aria-modal","true"),r.setAttribute("aria-label","Video Hareket Analizi"),r.addEventListener("click",t=>{t.target===r&&J()}),document.body.appendChild(r),r)}function At(){let t=vt();t.innerHTML=`
      <div class="tf7-cm-dialog">
        <div class="tf7-cm-header">
          <div>
            <div class="tf7-cm-title">Video Hareket Analizi — Kare Kare İnceleme</div>
            <div id="vtSourceLabel" class="tf7-cm-sub">${_t(A)}</div>
          </div>
          <button type="button" id="btnCloseVideoTracker" class="tf7-cm-close">Kapat</button>
        </div>
        <div class="tf7-vt-body">
          <div class="tf7-vt-left">
            <div class="tf7-vt-toolbar">
              <button type="button" id="btnVtUpload" class="tf7-vt-btn">Video Yükle</button>
              <input type="file" id="vtFileInput" aria-label="Video seç" accept="video/*,.mp4,.webm,.mov" hidden />
              <button type="button" id="btnVtDemo" class="tf7-vt-btn primary">Örnek İki Boyutta Hareket (Eğik) Videosu</button>
              <button type="button" id="btnVtClear" class="tf7-vt-btn">Noktaları Temizle</button>
              <button type="button" id="btnVtCsv" class="tf7-vt-btn">CSV İndir</button>
            </div>
            <div class="tf7-vt-stage-wrap">
              <canvas id="vtStageCanvas" tabindex="0" aria-label="Hareket izleme alanı" aria-describedby="vtKeys" class="tf7-vt-canvas" width="${g}" height="${v}"></canvas>
            </div>
            <div class="tf7-vt-toolbar">
              <button type="button" id="btnVtPlay" class="tf7-vt-btn">Oynat</button>
              <button type="button" id="btnVtPrev" class="tf7-vt-btn">-1 Kare</button>
              <button type="button" id="btnVtNext" class="tf7-vt-btn">+1 Kare</button>
              <label style="display:inline-flex;align-items:center;gap:5px;font:600 11.5px var(--tf7-mono,monospace);margin-left:auto;">
                <span>Ölçek (px/m):</span>
                <input type="number" id="vtScaleInput" class="tf7-vt-scale-input" min="5" max="2000" step="1" value="${V}" />
              </label>
              <label style="display:inline-flex;align-items:center;gap:5px;font:600 11.5px var(--tf7-sans,sans-serif);cursor:pointer;">
                <input type="checkbox" id="chkVtAutoStep" ${M?"checked":""} style="accent-color:var(--tf7-orange,#0F6B63);" />
                <span>Tıklayınca +1 Kare</span>
              </label>
            </div>
            <div class="tf7-vt-scrubber">
              <span id="vtTimeLabel">0.00s / ${H.toFixed(2)}s</span>
              <input type="range" id="vtScrubber" min="0" max="${H}" step="0.005" value="0" style="flex:1;accent-color:var(--tf7-orange,#0F6B63);" />
            </div>
            <div class="tf7-vt-hint">
              Cismin merkezine tıklayın veya <span id="vtKeys">izleme alanında oklarla ilerleyip Enter ile nokta ekleyin. Shift ile 10 piksel ilerleyin.</span>
              <output id="vtCursor" aria-label="İşaretçi konumu">${i}, ${b} px</output>
            </div>
          </div>

          <div class="tf7-vt-right">
            <div class="tf7-vt-reg-cards">
              <div class="tf7-vt-card">
                <div class="tf7-vt-card-label">Kuadratik Regresyon (g)</div>
                <div id="vtRegG" class="tf7-vt-card-val">≥3 nokta gerekli</div>
              </div>
              <div class="tf7-vt-card">
                <div class="tf7-vt-card-label">Lineer Regresyon (v_x)</div>
                <div id="vtRegVx" class="tf7-vt-card-val">≥2 nokta gerekli</div>
              </div>
            </div>

            <div class="tf7-vt-graph-box">
              <div class="tf7-vt-graph-head">
                <span style="font:700 11px var(--tf7-mono,monospace);color:#B8FFCF;">CANLI KONUM-ZAMAN GRAFİĞİ</span>
                <div style="display:flex;gap:4px;">
                  <button type="button" class="tf7-vt-btn${m==="y"?" active":""}" data-vt-axis="y" style="padding:3px 8px;font-size:11px;">y(t)</button>
                  <button type="button" class="tf7-vt-btn${m==="x"?" active":""}" data-vt-axis="x" style="padding:3px 8px;font-size:11px;">x(t)</button>
                </div>
              </div>
              <canvas id="vtGraphCanvas" class="tf7-vt-graph-canvas"></canvas>
            </div>

            <div class="tf7-vt-table-wrap">
              <table class="tf7-vt-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>t (s)</th>
                    <th>x (m)</th>
                    <th>y (m)</th>
                    <th>v (m/s)</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="vtTableBody"></tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `,t.querySelector("#btnCloseVideoTracker")?.addEventListener("click",J),t.querySelector("#btnVtUpload").addEventListener("click",()=>t.querySelector("#vtFileInput").click()),t.querySelector("#vtFileInput")?.addEventListener("change",s=>{let c=s.target?.files?.[0];c&&Mt(c)}),t.querySelector("#btnVtDemo")?.addEventListener("click",Et),t.querySelector("#btnVtPlay")?.addEventListener("click",ft),t.querySelector("#btnVtPrev")?.addEventListener("click",()=>Z(-1)),t.querySelector("#btnVtNext")?.addEventListener("click",()=>Z(1)),t.querySelector("#btnVtClear")?.addEventListener("click",()=>{L=[],O(),C(),S?.("İşaretli noktalar temizlendi.")}),t.querySelector("#btnVtCsv")?.addEventListener("click",Tt);let e=t.querySelector("#vtScaleInput");e?.addEventListener("input",()=>{let s=Number(e.value);Number.isFinite(s)&&s>=5&&s<=2e3&&(V=s,O())});let l=t.querySelector("#chkVtAutoStep");l?.addEventListener("change",()=>{M=!!l.checked});let u=t.querySelector("#vtScrubber");u?.addEventListener("input",()=>{x&&(k==="video"&&o&&o.pause(),x=!1,$()),ct(Number(u.value)||0)}),t.querySelectorAll("[data-vt-axis]").forEach(s=>{s.addEventListener("click",()=>{m=s.getAttribute("data-vt-axis")==="x"?"x":"y",t.querySelectorAll("[data-vt-axis]").forEach(c=>{c.classList.toggle("active",c.getAttribute("data-vt-axis")===m)}),O()})});let a=t.querySelector("#vtStageCanvas");a.addEventListener("focus",C),a.addEventListener("blur",C),a.addEventListener("click",s=>{let c=a.getBoundingClientRect(),n=(s.clientX-c.left)/Math.max(1,c.width)*g,f=(s.clientY-c.top)/Math.max(1,c.height)*v;i=P(Math.round(n),0,g-1),b=P(Math.round(f),0,v-1),t.querySelector("#vtCursor").textContent=i+", "+b+" px",D(n,f)})}function Lt(){let t=vt();T||(X=ht()),T=!0,t.style.display="flex",At(),kt(t,t.querySelector("#btnCloseVideoTracker")),window.addEventListener("keydown",F,!0),G(),O(),C(),B=performance.now(),cancelAnimationFrame(R),R=requestAnimationFrame(ut)}function J(){let t=T;if(T=!1,x=!1,_+=1,cancelAnimationFrame(R),R=0,o)try{o.pause()}catch{}window.removeEventListener("keydown",F,!0),r&&(r.style.display="none"),t&&Ft(X),X=null}function Dt(){J(),et(),o&&(o.src="",o=null),r&&(r.remove(),r=null)}return{open:Lt,close:J,destroy:Dt}}export{Ht as createVideoTrackerModal};
