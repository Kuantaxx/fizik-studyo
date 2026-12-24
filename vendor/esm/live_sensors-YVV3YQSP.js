import{a as qt,b as Dt,c as zt,d as Bt}from"./chunk-CXSYX6FA.js";import{s as At}from"./chunk-ILXOJZWL.js";import"./chunk-QN3AX4VH.js";var jt=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],et=10;function Z(r){return String(r??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function $(r,T,s){return Math.max(T,Math.min(s,r))}function Pt(r,T,s,l){let a=$(r,T,s);if(!l||l<=0)return Number(a.toFixed(3));let v=Math.round((a-T)/l),x=$(T+v*l,T,s),M=String(l).includes(".")?String(l).split(".")[1].length:0;return Number(x.toFixed(Math.min(4,M+1)))}function Jt(r){if(!Number.isFinite(r)||r<20||r>1e4)return{note:"—",cents:0};let T=69+12*Math.log2(r/440),s=Math.round(T),l=Math.round((T-s)*100),a=jt[(s%12+12)%12],v=Math.floor(s/12)-1;return{note:`${a}${v}`,cents:l}}function Qt(r,T){let s=r.length,l=0;for(let d=0;d<s;d++)l+=r[d]*r[d];if(l=Math.sqrt(l/s),l<.006)return{freq:0,rms:l};let a=Math.max(8,Math.floor(T/2400)),v=Math.min(Math.floor(s/2),Math.floor(T/55)),x=-1,M=0,L=0,V=!1;for(let d=a;d<=v;d++){let A=0,f=0,g=0;for(let S=0;S<s-d;S++){let B=r[S],Y=r[S+d];A+=B*Y,f+=B*B,g+=Y*Y}let h=Math.sqrt(f*g)||1,D=A/h;D<.3&&(V=!0),V&&D>M&&D>.52&&D>L&&(M=D,x=d),L=D}if(x<=0)return{freq:0,rms:l};let O=d=>{let A=0,f=0,g=0;for(let h=0;h<s-d;h++){let D=r[h],S=r[h+d];A+=D*S,f+=D*D,g+=S*S}return A/(Math.sqrt(f*g)||1)},U=x;if(x>a&&x<v){let d=O(x-1),A=M,f=O(x+1),g=d-2*A+f;Math.abs(g)>1e-6&&(U=x+.5*(d-f)/g)}return{freq:T/U,rms:l}}function Ht(r){if(!r||!Array.isArray(r.controls))return null;let T=new Set(["f","freq","frequency","fwave","fsource","fsound","f0","fo","fs","omega","w"]);for(let s of r.controls){if(s.type==="select"||s.type==="checkbox")continue;let l=String(s.id||"").toLowerCase();if(T.has(l))return s}for(let s of r.controls){if(s.type==="select"||s.type==="checkbox")continue;let l=String(s.id||"").toLowerCase(),a=String(s.label||"").toLowerCase(),v=String(s.unit||"").toLowerCase();if(l.includes("freq")||l.includes("omega")||v.includes("hz")||v.includes("rad/s")||a.includes("frekans")||a.includes("açısal hız"))return s}return null}function bt(r){if(!r||!Array.isArray(r.controls))return null;let T=new Set(["theta","angle","angledeg","inclinedeg","incline","tilt","slope","alpha","phi","a","accel","acceleration"]);for(let s of r.controls){if(s.type==="select"||s.type==="checkbox")continue;let l=String(s.id||"").toLowerCase();if(T.has(l))return s}for(let s of r.controls){if(s.type==="select"||s.type==="checkbox")continue;let l=String(s.id||"").toLowerCase(),a=String(s.label||"").toLowerCase(),v=String(s.unit||"").toLowerCase();if(l.includes("angle")||l.includes("theta")||l.includes("incline")||l.includes("tilt")||l.includes("accel")||v.includes("°")||v.includes("deg")||v.includes("m/s²")||v.includes("m/s2")||a.includes("açı")||a.includes("eğim")||a.includes("ivme"))return s}return null}function te(){if(document.getElementById("tf7LiveSensorsStyle"))return;let r=document.createElement("style");r.id="tf7LiveSensorsStyle",r.textContent=`
    #liveSensorModal .tf7-cm-dialog {
      width: min(920px, 95vw);
      max-height: 90vh;
    }
    .tf7-ls-body {
      padding: 16px 18px;
      overflow: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font-family: var(--tf7-sans, system-ui, sans-serif);
    }
    .tf7-ls-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .tf7-ls-btn {
      padding: 7px 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel2, #E9E6DD);
      color: var(--tf7-ink, #15171A);
      font: 700 12.5px var(--tf7-sans, system-ui, sans-serif);
      cursor: pointer;
      transition: background-color 0.12s ease, border-color 0.12s ease;
    }
    .tf7-ls-btn:hover { background: var(--tf7-hover, #E0DCD1); }
    .tf7-ls-btn.primary {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #fff;
    }
    .tf7-ls-btn.primary:hover {
      background: var(--tf7-orange-hover, #DF4200);
    }
    .tf7-ls-btn.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ls-metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 10px;
    }
    .tf7-ls-card {
      padding: 10px 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-ls-card-label {
      font: 700 10.5px var(--tf7-mono, 'Space Mono', monospace);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ls-card-val {
      margin-top: 4px;
      font: 700 18px var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-ink, #15171A);
    }
    .tf7-ls-canvas-wrap {
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: #0D1117;
      overflow: hidden;
      position: relative;
    }
    .tf7-ls-canvas {
      display: block;
      width: 100%;
      height: 290px;
    }
    .tf7-ls-status {
      font: 500 12px var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-mut, #50565E);
      padding: 8px 10px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel2, #E9E6DD);
      border-left: 3px solid var(--tf7-orange, #0F6B63);
    }
    .tf7-ls-tone-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      font: 600 12px var(--tf7-mono, 'Space Mono', monospace);
    }
    .tf7-ls-tilt-grid {
      display: grid;
      grid-template-columns: minmax(220px, 280px) 1fr;
      gap: 14px;
      align-items: stretch;
    }
    @media (max-width: 720px) {
      .tf7-ls-tilt-grid { grid-template-columns: 1fr; }
    }
    .tf7-ls-level-canvas {
      display: block;
      width: 100%;
      height: 240px;
      background: #0D1117;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
    }
    .tf7-ls-pad-box {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-ls-pad {
      position: relative;
      height: 128px;
      border-radius: var(--tf7-r, 4px);
      border: 1px dashed var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      cursor: crosshair;
      touch-action: none;
      user-select: none;
    }
    .tf7-ls-pad-dot {
      position: absolute;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--tf7-orange-bg, #0F6B63);
      border: 2px solid #fff;
      box-shadow: 0 2px 6px rgba(0,0,0,0.35);
      transform: translate(-50%, -50%);
      pointer-events: none;
    }
    .tf7-ls-switch {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font: 700 12.5px var(--tf7-sans, system-ui, sans-serif);
      cursor: pointer;
      padding: 6px 10px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-ls-db-bar {
      height: 6px;
      margin-top: 6px;
      border-radius: 3px;
      background: rgba(128,128,128,0.22);
      overflow: hidden;
    }
    .tf7-ls-db-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #10B981 0%, #F59E0B 65%, #E11D48 100%);
      transition: width 0.08s linear;
    }
  `,document.head.appendChild(r)}function ie({getActiveSim:r,getSimState:T,onApplyControl:s,onAnnounce:l}={}){let a=null,v=!1,x="mic",M=null,L=null,V=null,O=null,U=0,d=null,A=null,f="idle",g=440,h=0,D=-90,S=null,B=null;function Y(){W(),ot()}typeof window<"u"&&window.addEventListener("pagehide",Y);let G=!1,X=!1,E=0,_=0,nt=0,it=0,at=et,gt=0,ht=null,j=0,P="Mikrofonu başlatın veya Test Tonu (440 Hz) ile spektrumu deneyin.",I="Telefon sensörünü başlatın ya da masaüstünde sanal eğim padini sürükleyin.",dt=null;function yt(e){if(v){if(e.key==="Escape"){e.preventDefault(),e.stopPropagation(),J();return}zt(e,a)}}function W(){if(U+=1,d){try{d.stop()}catch{}try{d.disconnect()}catch{}d=null}if(A){try{A.disconnect()}catch{}A=null}if(O){try{O.disconnect()}catch{}O=null}if(V&&(V.getTracks().forEach(e=>{try{e.stop()}catch{}}),V=null),M){try{M.close()}catch{}M=null}L=null,S=null,B=null,f="idle"}function xt(){let e=window.AudioContext||window.webkitAudioContext;return e?(M||(M=new e,L=M.createAnalyser(),L.fftSize=2048,L.smoothingTimeConstant=.78,S=new Float32Array(L.fftSize),B=new Uint8Array(L.frequencyBinCount)),M.state==="suspended"&&M.resume().catch(()=>{}),M):null}function ft(e=g){W(),g=$(Number(e)||440,80,2200);let n=xt();if(!n||!L){P="Web Audio API desteklenmiyor — sentetik önizleme aktif.",f="tone",h=g,D=-18,z();return}d=n.createOscillator(),A=n.createGain(),d.type="sine",d.frequency.setValueAtTime(g,n.currentTime),A.gain.setValueAtTime(.14,n.currentTime),d.connect(A),A.connect(L);let o=n.createGain();o.gain.setValueAtTime(.06,n.currentTime),A.connect(o),o.connect(n.destination),d.start(),f="tone",P=`Sentetik Test Tonu aktif (${Math.round(g)} Hz).`,l?.(`Test tonu başlatıldı: ${Math.round(g)} Hz`),z()}async function It(){W();let e=++U;if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){P="Mikrofon erişimi bulunamadı. İstersen Test Tonu (440 Hz) düğmesini kullanabilirsin.",z();return}try{let n=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:!1,noiseSuppression:!1,autoGainControl:!1}});if(!v||e!==U){n.getTracks().forEach(i=>i.stop());return}V&&V!==n&&V.getTracks().forEach(i=>i.stop());let o=xt();if(!o||!L){n.getTracks().forEach(i=>i.stop()),ft(440);return}V=n,O=o.createMediaStreamSource(n),O.connect(L),f="mic",P="Canlı mikrofon dinleniyor — ses çıkarın veya diyapazon yaklaştırın.",l?.("Canlı mikrofon spektrumu başlatıldı."),z()}catch{P="Mikrofon izni verilmedi veya cihaz yok. İstersen Test Tonu (440 Hz) düğmesini kullanabilirsin.",z()}}function kt(e){typeof e.beta=="number"&&(E=$(e.beta,-45,45)),typeof e.gamma=="number"&&(_=$(e.gamma,-45,45)),Tt(),ut()}function St(e){let n=e.accelerationIncludingGravity||e.acceleration;n&&typeof n.x=="number"&&typeof n.y=="number"&&typeof n.z=="number"&&(nt=n.x,it=n.y,at=n.z)}function Tt(){let e=E*Math.PI/180,n=_*Math.PI/180;nt=et*Math.sin(n),it=et*Math.sin(e),at=et*Math.cos(e)*Math.cos(n)}async function Nt(){ot();try{if(typeof DeviceOrientationEvent<"u"&&typeof DeviceOrientationEvent.requestPermission=="function"){let e=await DeviceOrientationEvent.requestPermission();if(!v)return;if(e!=="granted"){I="iOS yönelim sensörü izni reddedildi — sanal eğim padini kullanabilirsiniz.",z();return}}if(typeof DeviceMotionEvent<"u"&&typeof DeviceMotionEvent.requestPermission=="function"){try{await DeviceMotionEvent.requestPermission()}catch{}if(!v)return}if(!v)return;window.addEventListener("deviceorientation",kt),window.addEventListener("devicemotion",St),G=!0,I="Cihaz eğim & ivme sensörleri dinleniyor (masaüstünde sanal pad de kullanılabilir).",l?.("Eğim ve ivme sensörü başlatıldı."),z()}catch{I="Cihaz sensörü başlatılamadı — masaüstü sanal eğim padini kullanın.",z()}}function ot(){window.removeEventListener("deviceorientation",kt),window.removeEventListener("devicemotion",St),G=!1}function Vt(){let e=r?.(),n=Ht(e);if(!n){P=`Aktif deneyde (${e?.title||"seçili değil"}) frekans kontrolü bulunamadı.`,l?.(P),z();return}let o=h>0?h:f==="tone"?g:0;if(o<=0){P="Aktarılacak baskın frekans tespit edilemedi — önce mikrofonu veya Test Tonunu başlatın.",z();return}let i=Number.isFinite(n.min)?n.min:.1,t=Number.isFinite(n.max)?n.max:2e3,u=Number.isFinite(n.step)?n.step:.1,C=String(n.unit||"").toLowerCase(),k=String(n.id||"").toLowerCase(),w=o,F="";if((k.includes("omega")||C.includes("rad/s"))&&(w=2*Math.PI*o),w>t||w<i)if(t<=50&&o>=50){let y=$((Math.log2(o)-Math.log2(80))/(Math.log2(2e3)-Math.log2(80)),0,1);w=i+y*(t-i),F=" (aralığa ölçeklendi)"}else w=$(w,i,t),F=" (sınıra uyarlandı)";let b=Pt(w,i,t,u);s?.(n.id,b);let p=n.unit?` ${n.unit}`:"";P=`${Math.round(o)} Hz → "${n.label||n.id}" = ${b}${p} uygulandı${F}.`,l?.(P),z()}function ut(e=!1){if(!X)return;let n=performance.now();if(!e&&n-gt<45)return;let o=r?.(),i=bt(o);if(!i)return;let t=Number.isFinite(i.min)?i.min:0,u=Number.isFinite(i.max)?i.max:45,C=Number.isFinite(i.step)?i.step:.5,k=String(i.id||"").toLowerCase(),w=String(i.unit||"").toLowerCase(),F;if(k==="a"||k.includes("accel")||w.includes("m/s"))F=et*Math.sin(E*Math.PI/180);else if(t>=0){let p=(E+45)/90;F=t+p*(u-t)}else F=E;let b=Pt(F,t,u,C);!e&&ht===b||(ht=b,gt=n,s?.(i.id,b))}function Rt(){if(!a)return;let e=a.querySelector("#lsAudioCanvas");if(!e)return;let n=Math.min(window.devicePixelRatio||1,2),o=e.clientWidth||640,i=e.clientHeight||290;(e.width!==Math.round(o*n)||e.height!==Math.round(i*n))&&(e.width=Math.round(o*n),e.height=Math.round(i*n));let t=e.getContext("2d");if(!t)return;t.save(),t.scale(n,n),t.fillStyle="#0D1117",t.fillRect(0,0,o,i);let u=Math.round(i*.48);t.strokeStyle="rgba(148, 163, 184, 0.14)",t.lineWidth=1;for(let c=0;c<=o;c+=o/10)t.beginPath(),t.moveTo(c,0),t.lineTo(c,i),t.stroke();for(let c=0;c<=i;c+=i/8)t.beginPath(),t.moveTo(0,c),t.lineTo(o,c),t.stroke();t.strokeStyle="rgba(244, 63, 94, 0.45)",t.beginPath(),t.moveTo(0,u),t.lineTo(o,u),t.stroke(),t.font='600 10px "Space Mono", monospace',t.fillStyle="rgba(184, 255, 207, 0.78)",t.fillText("OSİLOSKOP (ZAMAN ALANI)",10,16),t.fillStyle="rgba(245, 158, 11, 0.82)",t.fillText("FFT SPEKTRUM (0 – 2500 Hz)",10,u+16);let C=M?.sampleRate||44100,k=0;if(L&&S&&B&&f!=="idle"){L.getFloatTimeDomainData(S),L.getByteFrequencyData(B);let{freq:c,rms:R}=Qt(S,C);D=R>1e-5?$(20*Math.log10(R),-90,0):-90;let q=C/L.fftSize,H=Math.min(B.length-1,Math.ceil(2500/q)),N=0,K=0;for(let m=2;m<=H;m++)B[m]>N&&(N=B[m],K=m);let pt=N>22?K*q:0;k=c>0?c:pt,k>0?h=h>0?h*.65+k*.35:k:h=0;let Q=0;for(let m=1;m<S.length/2;m++)if(S[m-1]<0&&S[m]>=0){Q=m;break}let Lt=Math.min(512,S.length-Q),Wt=u*.54,Kt=u*.36;t.strokeStyle="#B8FFCF",t.lineWidth=1.8,t.beginPath();for(let m=0;m<Lt;m++){let st=m/(Lt-1)*o,rt=Wt-$(S[Q+m],-1,1)*Kt;m===0?t.moveTo(st,rt):t.lineTo(st,rt)}t.stroke();let mt=u+22,vt=i-22,Ut=Math.max(20,vt-mt),tt=Math.min(96,H),Et=o/tt;for(let m=0;m<tt;m++){let st=m/tt*2500,rt=(m+1)/tt*2500,Ct=Math.max(1,Math.floor(st/q)),Yt=Math.min(B.length-1,Math.max(Ct,Math.ceil(rt/q))),lt=0;for(let ct=Ct;ct<=Yt;ct++)B[ct]>lt&&(lt=B[ct]);let $t=lt/255*Ut,Xt=m*Et,Zt=18+m/tt*42;t.fillStyle=lt>170?"#F43F5E":`hsl(${Zt}, 95%, 56%)`,t.fillRect(Xt+.8,vt-$t,Math.max(1,Et-1.6),$t)}if(h>0&&h<=2500){let m=h/2500*o;t.strokeStyle="#F59E0B",t.setLineDash([4,3]),t.beginPath(),t.moveTo(m,mt),t.lineTo(m,vt),t.stroke(),t.setLineDash([]),t.fillStyle="#F59E0B",t.fillText(`${Math.round(h)} Hz`,$(m+4,8,o-62),mt+12)}}else t.strokeStyle="rgba(184, 255, 207, 0.35)",t.lineWidth=1.4,t.beginPath(),t.moveTo(0,u*.54),t.lineTo(o,u*.54),t.stroke(),t.fillStyle="rgba(203, 213, 225, 0.55)",t.font='500 12px "Space Mono", monospace',t.fillText("Sinyal bekleniyor — Mikrofonu Başlat veya Test Tonu (440 Hz)",14,u+62);t.font='500 10px "Space Mono", monospace',t.fillStyle="rgba(203, 213, 225, 0.72)";for(let c of[0,500,1e3,1500,2e3,2500]){let R=c/2500*(o-32)+4;t.fillText(`${c}`,R,i-6)}t.restore();let w=a.querySelector("#lsFreqVal"),F=a.querySelector("#lsNoteVal"),b=a.querySelector("#lsDbVal"),p=a.querySelector("#lsDbFill"),y=Jt(h);if(w&&(w.textContent=h>0?`${h.toFixed(1)} Hz`:"— Hz"),F)if(h>0){let c=y.cents>=0?"+":"";F.textContent=`${Math.round(h)} Hz · ${y.note} (${c}${y.cents}c)`}else F.textContent="—";if(b&&(b.textContent=f==="idle"?"— dB":`${D.toFixed(1)} dB`),p){let c=f==="idle"?0:$((D+72)/72*100,0,100);p.style.width=`${c.toFixed(1)}%`}}function Ot(){if(!a)return;let e=a.querySelector("#lsLevelCanvas");if(!e)return;let n=Math.min(window.devicePixelRatio||1,2),o=e.clientWidth||260,i=e.clientHeight||240;(e.width!==Math.round(o*n)||e.height!==Math.round(i*n))&&(e.width=Math.round(o*n),e.height=Math.round(i*n));let t=e.getContext("2d");if(!t)return;t.save(),t.scale(n,n),t.fillStyle="#0D1117",t.fillRect(0,0,o,i);let u=o*.5,C=i*.44,k=Math.min(o,i)*.34;t.strokeStyle="rgba(184, 255, 207, 0.35)",t.lineWidth=1.5,t.beginPath(),t.arc(u,C,k,0,Math.PI*2),t.stroke(),t.beginPath(),t.arc(u,C,k*.5,0,Math.PI*2),t.stroke(),t.beginPath(),t.arc(u,C,8,0,Math.PI*2),t.stroke(),t.strokeStyle="rgba(148, 163, 184, 0.25)",t.beginPath(),t.moveTo(u-k-8,C),t.lineTo(u+k+8,C),t.moveTo(u,C-k-8),t.lineTo(u,C+k+8),t.stroke();let w=u+$(_/45,-1,1)*(k-12),F=C+$(E/45,-1,1)*(k-12),b=t.createRadialGradient(w-3,F-3,2,w,F,12);b.addColorStop(0,"#F59E0B"),b.addColorStop(.65,"#F43F5E"),b.addColorStop(1,"rgba(244, 63, 94, 0.2)"),t.fillStyle=b,t.beginPath(),t.arc(w,F,11,0,Math.PI*2),t.fill();let p=i-30,y=o-36,c=18;t.fillStyle="rgba(148, 163, 184, 0.16)",t.fillRect(c,p,y,12),t.strokeStyle="rgba(184, 255, 207, 0.45)",t.strokeRect(c,p,y,12),t.beginPath(),t.moveTo(u,p-3),t.lineTo(u,p+15),t.stroke();let R=c+(E+45)/90*y;t.fillStyle="#B8FFCF",t.fillRect(R-4,p-1,8,14),t.font='600 10px "Space Mono", monospace',t.fillStyle="#B8FFCF",t.fillText(`β: ${E.toFixed(1)}°`,10,16),t.fillText(`γ: ${_.toFixed(1)}°`,o-72,16),t.fillStyle="rgba(203, 213, 225, 0.7)",t.fillText("-45°",c,p-6),t.fillText("+45°",c+y-26,p-6),t.restore();let q=a.querySelector("#lsBetaVal"),H=a.querySelector("#lsAccelVal");q&&(q.textContent=`${E>=0?"+":""}${E.toFixed(1)}°`),H&&(H.innerHTML=At(`a_x ${nt.toFixed(2)} · a_y ${it.toFixed(2)} · a_z ${at.toFixed(2)}`))}function Mt(){v&&(x==="mic"?Rt():Ot(),j=requestAnimationFrame(Mt))}function z(){if(!a)return;let e=a.querySelector("#lsMicStatus");e&&(e.textContent=P);let n=a.querySelector("#lsTiltStatus");n&&(n.textContent=I);let o=a.querySelector("#btnLsMicToggle");o&&(o.textContent=f==="mic"?"Mikrofonu Durdur":"Mikrofonu Başlat",o.classList.toggle("active",f==="mic"));let i=a.querySelector("#btnLsTestTone");i&&(i.textContent=f==="tone"?"Test Tonunu Durdur":"Test Tonu (440 Hz)",i.classList.toggle("active",f==="tone"));let t=a.querySelector("#btnLsStartTilt");t&&(t.textContent=G?"Sensörü Durdur":"Telefon Sensörünü Başlat",t.classList.toggle("active",G))}function wt(){return te(),a||(a=document.createElement("div"),a.id="liveSensorModal",a.className="tf7-cm-backdrop",a.setAttribute("role","dialog"),a.setAttribute("aria-modal","true"),a.setAttribute("aria-label","Canlı Sensörler — Mikrofon FFT ve Eğim Köprüsü"),a.addEventListener("click",e=>{e.target===a&&J()}),document.body.appendChild(a),a)}function Ft(){let e=wt(),n=r?.(),o=Ht(n),i=bt(n),t=o?`Hedef kontrol: ${Z(o.label||o.id)} (${o.min}–${o.max}${o.unit?" "+Z(o.unit):""})`:"Aktif deneyde frekans kontrolü yok",u=i?`Hedef kontrol: ${Z(i.label||i.id)} (${i.min}–${i.max}${i.unit?" "+Z(i.unit):""})`:"Aktif deneyde açı/eğim/ivme kontrolü yok",C=`
      <div class="tf7-ls-toolbar">
        <button type="button" id="btnLsMicToggle" class="tf7-ls-btn primary${f==="mic"?" active":""}">
          ${f==="mic"?"Mikrofonu Durdur":"Mikrofonu Başlat"}
        </button>
        <button type="button" id="btnLsTestTone" class="tf7-ls-btn${f==="tone"?" active":""}">
          ${f==="tone"?"Test Tonunu Durdur":"Test Tonu (440 Hz)"}
        </button>
        <button type="button" id="btnLsApplyFreq" class="tf7-ls-btn" title="${t}">
          Frekansı Deneye Aktar
        </button>
      </div>
      <div class="tf7-ls-tone-row">
        <span>Test Tonu:</span>
        <input type="range" id="lsToneSlider" min="110" max="1760" step="1" value="${Math.round(g)}" style="flex:1;min-width:140px;accent-color:var(--tf7-orange,#0F6B63);" />
        <span id="lsToneHzLabel">${Math.round(g)} Hz</span>
        <button type="button" class="tf7-ls-btn" data-tone-preset="220">220</button>
        <button type="button" class="tf7-ls-btn" data-tone-preset="440">440</button>
        <button type="button" class="tf7-ls-btn" data-tone-preset="880">880</button>
      </div>
      <div class="tf7-ls-metrics">
        <div class="tf7-ls-card">
          <div class="tf7-ls-card-label">Temel Frekans</div>
          <div id="lsFreqVal" class="tf7-ls-card-val">— Hz</div>
        </div>
        <div class="tf7-ls-card">
          <div class="tf7-ls-card-label">En Yakın Nota</div>
          <div id="lsNoteVal" class="tf7-ls-card-val">—</div>
        </div>
        <div class="tf7-ls-card">
          <div class="tf7-ls-card-label">Ses Düzeyi</div>
          <div id="lsDbVal" class="tf7-ls-card-val">— dB</div>
          <div class="tf7-ls-db-bar"><div id="lsDbFill" class="tf7-ls-db-fill"></div></div>
        </div>
      </div>
      <div class="tf7-ls-canvas-wrap">
        <canvas id="lsAudioCanvas" class="tf7-ls-canvas"></canvas>
      </div>
      <div id="lsMicStatus" class="tf7-ls-status">${Z(P)} · ${t}</div>
    `,k=(_+45)/90*100,w=(E+45)/90*100,F=`
      <div class="tf7-ls-toolbar">
        <button type="button" id="btnLsStartTilt" class="tf7-ls-btn primary${G?" active":""}">
          ${G?"Sensörü Durdur":"Telefon Sensörünü Başlat"}
        </button>
        <label class="tf7-ls-switch" title="${u}">
          <input type="checkbox" id="chkLsLinkTilt" ${X?"checked":""} style="accent-color:var(--tf7-orange,#0F6B63);" />
          <span>Eğimi Deneye Bağla</span>
        </label>
        <button type="button" id="btnLsResetTilt" class="tf7-ls-btn">Sıfırla (0°)</button>
      </div>
      <div class="tf7-ls-metrics">
        <div class="tf7-ls-card">
          <div class="tf7-ls-card-label">Eğim Açısı (β)</div>
          <div id="lsBetaVal" class="tf7-ls-card-val">${E>=0?"+":""}${E.toFixed(1)}°</div>
        </div>
        <div class="tf7-ls-card" style="grid-column: span 2;">
          <div class="tf7-ls-card-label">İvme Bileşenleri (m/s²)</div>
          <div id="lsAccelVal" class="tf7-ls-card-val" style="font-size:15px;">ax ${nt.toFixed(2)} · ay ${it.toFixed(2)} · az ${at.toFixed(2)}</div>
        </div>
      </div>
      <div class="tf7-ls-tilt-grid">
        <canvas id="lsLevelCanvas" class="tf7-ls-level-canvas"></canvas>
        <div class="tf7-ls-pad-box">
          <div class="tf7-ls-card-label">Masaüstü Sanal Eğim Padi (Sürükleyin)</div>
          <div id="lsVirtualPad" class="tf7-ls-pad" role="slider" aria-label="Sanal eğim padi">
            <div id="lsVirtualDot" class="tf7-ls-pad-dot" style="left:${k}%;top:${w}%;"></div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font:600 12px var(--tf7-mono,monospace);">
            <span>β (-45°..+45°):</span>
            <input type="range" id="lsBetaSlider" min="-45" max="45" step="0.5" value="${E}" style="flex:1;accent-color:var(--tf7-orange,#0F6B63);" />
          </label>
        </div>
      </div>
      <div id="lsTiltStatus" class="tf7-ls-status">${Z(I)} · ${u}</div>
    `;if(e.innerHTML=`
      <div class="tf7-cm-dialog">
        <div class="tf7-cm-header">
          <div>
            <div class="tf7-cm-title">Canlı Sensör Köprüsü (FFT &amp; Eğim)</div>
            <div class="tf7-cm-sub">Gerçek mikrofon spektrumunu ve cihaz eğimini aktif fizik deneyine bağlayın.</div>
          </div>
          <button type="button" id="btnCloseLiveSensors" class="tf7-cm-close">Kapat</button>
        </div>
        <div class="tf7-cm-strands">
          <button type="button" class="tf7-cm-pill${x==="mic"?" active":""}" data-ls-tab="mic">Canlı Mikrofon Spektrumu</button>
          <button type="button" class="tf7-cm-pill${x==="tilt"?" active":""}" data-ls-tab="tilt">Telefon Eğim &amp; İvme</button>
        </div>
        <div class="tf7-ls-body">
          ${x==="mic"?C:F}
        </div>
      </div>
    `,e.querySelector("#btnCloseLiveSensors")?.addEventListener("click",J),e.querySelectorAll("[data-ls-tab]").forEach(b=>{b.addEventListener("click",()=>{let p=b.getAttribute("data-ls-tab")||"mic";p!==x&&(x==="mic"&&p!=="mic"&&W(),x=p,Ft())})}),x==="mic"){e.querySelector("#btnLsMicToggle")?.addEventListener("click",()=>{f==="mic"?(W(),P="Mikrofon durduruldu.",z()):It()}),e.querySelector("#btnLsTestTone")?.addEventListener("click",()=>{f==="tone"?(W(),P="Test tonu durduruldu.",z()):ft(g)}),e.querySelector("#btnLsApplyFreq")?.addEventListener("click",Vt);let b=e.querySelector("#lsToneSlider"),p=e.querySelector("#lsToneHzLabel");b?.addEventListener("input",()=>{g=Number(b.value)||440,p&&(p.textContent=`${Math.round(g)} Hz`),f==="tone"&&d&&M&&d.frequency.setValueAtTime(g,M.currentTime)}),e.querySelectorAll("[data-tone-preset]").forEach(y=>{y.addEventListener("click",()=>{let c=Number(y.getAttribute("data-tone-preset"))||440;g=c,b&&(b.value=String(c)),p&&(p.textContent=`${c} Hz`),ft(c)})})}else{e.querySelector("#btnLsStartTilt")?.addEventListener("click",()=>{G?(ot(),I="Cihaz sensörü durduruldu.",z()):Nt()});let b=e.querySelector("#chkLsLinkTilt");b?.addEventListener("change",()=>{X=!!b.checked;let q=r?.(),H=bt(q);X&&!H?(I="Bu deneyde eğim/açı/ivme kontrolü bulunamadı.",l?.(I)):X?(I=`Eğim → "${H.label||H.id}" kontrolüne canlı bağlandı.`,l?.(I),ut(!0)):I="Eğim bağlantısı kapatıldı.",z()});let p=e.querySelector("#lsBetaSlider"),y=e.querySelector("#lsVirtualPad"),c=e.querySelector("#lsVirtualDot"),R=(q,H)=>{E=$(q,-45,45),_=$(H,-45,45),Tt(),p&&(p.value=String(E)),c&&(c.style.left=`${(_+45)/90*100}%`,c.style.top=`${(E+45)/90*100}%`),ut()};if(p?.addEventListener("input",()=>{R(Number(p.value)||0,_)}),e.querySelector("#btnLsResetTilt")?.addEventListener("click",()=>{R(0,0)}),y){let q=!1,H=N=>{let K=y.getBoundingClientRect(),pt=$((N.clientX-K.left)/Math.max(1,K.width),0,1),Q=$((N.clientY-K.top)/Math.max(1,K.height),0,1);R((Q-.5)*90,(pt-.5)*90)};y.addEventListener("pointerdown",N=>{q=!0,y.setPointerCapture?.(N.pointerId),H(N)}),y.addEventListener("pointermove",N=>{q&&H(N)}),y.addEventListener("pointerup",()=>{q=!1}),y.addEventListener("pointercancel",()=>{q=!1})}}}function _t(e){(e==="mic"||e==="tilt")&&(x=e);let n=wt();v||(dt=qt()),v=!0,n.style.display="flex",window.addEventListener("keydown",yt,!0),Ft(),Dt(n,n.querySelector("#btnCloseLiveSensors")),cancelAnimationFrame(j),j=requestAnimationFrame(Mt)}function J(){let e=v;v=!1,cancelAnimationFrame(j),j=0,W(),ot(),X=!1,window.removeEventListener("keydown",yt,!0),a&&(a.style.display="none"),e&&Bt(dt),dt=null}function Gt(){J(),typeof window<"u"&&window.removeEventListener("pagehide",Y),a&&(a.remove(),a=null)}return{open:_t,close:J,destroy:Gt}}export{ie as createLiveSensorsModal};
