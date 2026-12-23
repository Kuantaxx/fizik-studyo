import{s as ie}from"./chunk-7XZA3XTF.js";import{e as G}from"./chunk-7TNXA6BN.js";import"./chunk-QN3AX4VH.js";import"./chunk-V4XFAY32.js";var se="tf7-ar-lab-styles",le="tf7-classroom-modal-styles",be="tymm_classroom_poll",V=["A","B","C","D"],Z={A:"#38bdf8",B:"#10b981",C:"#f59e0b",D:"#a855f7"};function P(s){return String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function ce(){return String(Math.floor(1e5+Math.random()*9e5))}function me(s,i){let n="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",d="";for(let L=0;L<4;L++)d+=n[Math.floor(Math.random()*n.length)];let D=String(i||"000").slice(-3);return`TYMM-${s}-${D}${d}`}function de(){if(typeof document>"u"||document.getElementById(se))return;let s=document.createElement("style");s.id=se,s.textContent=`
    #tf7ArVideo {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      z-index: 2;
      pointer-events: none;
      background: #020617;
    }
    #tf7ArBar {
      position: absolute;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 48;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      padding: 8px 12px;
      border-radius: 13px;
      background: color-mix(in srgb, var(--bg-surface, #141415) 90%, transparent);
      border: 1px solid var(--border-strong, rgba(148, 163, 184, 0.36));
      box-shadow: 0 12px 32px rgba(2, 6, 23, 0.42);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      color: var(--text-primary, #f4f4f5);
      font-size: 12px;
      pointer-events: auto;
    }
    .tf7-ar-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent, #2dd4bf) 18%, transparent);
      color: var(--accent, #2dd4bf);
      font-size: 11px;
      letter-spacing: 0.02em;
    }
    .tf7-ar-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: #ef4444;
      box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.25);
    }
    .tf7-ar-scale {
      min-width: 44px;
      text-align: center;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      color: var(--text-muted, #a1a1aa);
    }
    .tf7-ar-btn {
      appearance: none;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.3));
      background: var(--bg-elevated, #22242b);
      color: var(--text-primary, #f4f4f5);
      border-radius: 8px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .tf7-ar-btn:hover {
      border-color: var(--accent, #2dd4bf);
    }
    .tf7-ar-btn.danger {
      background: rgba(185, 28, 28, 0.12);
      border-color: rgba(185, 28, 28, 0.55);
      color: #b91c1c;
    }
    html[data-theme="midnight"] .tf7-ar-btn.danger,
    html[data-theme="obsidian"] .tf7-ar-btn.danger,
    html[data-theme="phet-dark"] .tf7-ar-btn.danger,
    html[data-theme="blueprint"] .tf7-ar-btn.danger,
    html[data-theme="chalkboard"] .tf7-ar-btn.danger,
    html[data-theme="monochrome-pure"] .tf7-ar-btn.danger,
    html[data-theme="cyber-matrix"] .tf7-ar-btn.danger,
    html[data-theme="amber-solar"] .tf7-ar-btn.danger,
    html[data-theme="tokyo-night"] .tf7-ar-btn.danger,
    html[data-theme="academic-crimson"] .tf7-ar-btn.danger {
      background: rgba(127, 29, 29, 0.68);
      border-color: rgba(248, 113, 113, 0.55);
      color: #fca5a5;
    }
    .tf7-ar-btn.xr {
      background: var(--tf7-active-bg, #15171A);
      border-color: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
    }
    #tf7ArAlert {
      position: absolute;
      top: 16px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 50;
      max-width: min(480px, calc(100% - 28px));
      padding: 12px 14px;
      border-radius: 12px;
      background: color-mix(in srgb, var(--bg-surface, #141415) 95%, transparent);
      border: 1px solid rgba(245, 158, 11, 0.55);
      box-shadow: 0 14px 36px rgba(2, 6, 23, 0.45);
      color: var(--text-primary, #f4f4f5);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      font-size: 12.5px;
      line-height: 1.45;
    }
  `,document.head.appendChild(s)}function he({stageRoot:s,getViewport3D:i,getViewMode:n,onSwitchTo3D:d,onAnnounce:D,onStateChange:L}={}){let v=!1,w=null,u=0,x=null,l=null,g=null,E=null,$=null,f=null,h=!1,y=1,B=null;function q(){K()}typeof window<"u"&&window.addEventListener("pagehide",q);function A(t){typeof D=="function"&&D(t)}function z(){E&&(clearTimeout(E),E=null),g&&(g.remove(),g=null)}function H(t){if(typeof document>"u")return;de(),z();let r=s||document.body;g=document.createElement("div"),g.id="tf7ArAlert",g.setAttribute("role","alert"),g.innerHTML=`
      <div>
        <strong>AR Modu Başlatılamadı</strong>
        <div style="margin-top:3px;opacity:0.9;">${P(t)}</div>
      </div>
      <button type="button" class="tf7-ar-btn" data-ar-alert-close>Tamam</button>
    `,g.querySelector("[data-ar-alert-close]")?.addEventListener("click",z),r.appendChild(g),A(t),E=setTimeout(()=>{E=null,g&&z()},6500)}async function I(){try{if(typeof navigator<"u"&&navigator.xr&&typeof navigator.xr.isSessionSupported=="function")return await navigator.xr.isSessionSupported("immersive-ar")}catch{}return!1}function F(t){y=Math.max(.35,Math.min(2.5,Number(t)||1));let r=i?.();if(r?.simRoot?.scale&&r.simRoot.scale.set(y,y,y),l){let c=l.querySelector("[data-ar-scale-label]");c&&(c.textContent=`${y.toFixed(2)}x`)}}function U(){F(1);let t=i?.();t?.simRoot?.position&&t.simRoot.position.set(0,0,0),t?.controls?.reset&&t.controls.reset(),A("AR düzenek ölçeği ve konumu sıfırlandı.")}function Y(t){if(!t)return;let r=t.renderer,c=t.scene,p=r?.domElement,T=t.container,o=r&&typeof r.getClearColor=="function"&&t.THREE?r.getClearColor(new t.THREE.Color).clone():null,j=r&&typeof r.getClearAlpha=="function"?r.getClearAlpha():1;if(B={vp:t,background:c?c.background:null,fog:c?c.fog:null,stageVisible:t.stageGroup?t.stageGroup.visible:!0,prevClearColor:o,prevClearAlpha:j,domBg:p?p.style.background:"",domBlend:p?p.style.mixBlendMode:"",domZIndex:p?p.style.zIndex:"",domPosition:p?p.style.position:"",containerBg:T?T.style.background:"",containerZIndex:T?T.style.zIndex:"",simScale:t.simRoot?.scale?[t.simRoot.scale.x,t.simRoot.scale.y,t.simRoot.scale.z]:[1,1,1],simPos:t.simRoot?.position?[t.simRoot.position.x,t.simRoot.position.y,t.simRoot.position.z]:[0,0,0]},c&&(c.background=null,c.fog=null),r&&typeof r.setClearColor=="function"&&r.setClearColor(0,0),t.stageGroup&&(t.stageGroup.visible=!1),T&&(T.style.background="transparent",T.style.zIndex||(T.style.zIndex="6")),p){p.style.background="transparent",p.style.position=p.style.position||"relative",p.style.zIndex="6";let k=r?.getContextAttributes?.();k&&k.alpha===!1&&(p.style.mixBlendMode="screen")}}function N(){if(!B)return;let t=B,r=t.vp;r?.scene&&(r.scene.background=t.background,r.scene.fog=t.fog),r?.renderer&&typeof r.renderer.setClearColor=="function"&&(t.prevClearColor?r.renderer.setClearColor(t.prevClearColor,t.prevClearAlpha):r.renderer.setClearColor(0,t.prevClearAlpha)),r?.stageGroup&&(r.stageGroup.visible=t.stageVisible),r?.simRoot?.scale&&r.simRoot.scale.set(t.simScale[0],t.simScale[1],t.simScale[2]),r?.simRoot?.position&&r.simRoot.position.set(t.simPos[0],t.simPos[1],t.simPos[2]);let c=r?.renderer?.domElement;c&&(c.style.background=t.domBg,c.style.mixBlendMode=t.domBlend,c.style.zIndex=t.domZIndex,c.style.position=t.domPosition),r?.container&&(r.container.style.background=t.containerBg,r.container.style.zIndex=t.containerZIndex),B=null}async function W(){let t=i?.();if(!t?.renderer?.xr||!navigator.xr)return H("Artırılmış Gerçeklik oturumu bu 3B motor bağlamında başlatılamadı; Canlı Kamera AR modu kullanılıyor."),!1;try{return f=await navigator.xr.requestSession("immersive-ar",{optionalFeatures:["hit-test","local-floor","dom-overlay"],domOverlay:l?{root:l}:void 0}),t.renderer.xr.enabled=!0,await t.renderer.xr.setSession(f),f.addEventListener("end",()=>{f=null,t?.renderer?.xr&&(t.renderer.xr.enabled=!1)}),A("Doğrudan 3B AR oturumu başlatıldı."),!0}catch{return H("Artırılmış Gerçeklik oturumu açılamadı; Canlı Kamera AR modu aktif kalıyor."),!1}}function ae(){if(typeof document>"u")return;let t=s||document.body;l&&l.remove(),l=document.createElement("div"),l.id="tf7ArBar",l.setAttribute("role","toolbar"),l.setAttribute("aria-label","AR Kontrol Çubuğu"),l.innerHTML=`
      <span class="tf7-ar-badge">
        <span class="tf7-ar-dot" aria-hidden="true"></span>
        <span>AR Masaya Yerleştirme</span>
      </span>
      <button type="button" class="tf7-ar-btn" data-ar-scale-down title="Küçült">Ölçek −</button>
      <span class="tf7-ar-scale" data-ar-scale-label>${y.toFixed(2)}x</span>
      <button type="button" class="tf7-ar-btn" data-ar-scale-up title="Büyüt">Ölçek +</button>
      <button type="button" class="tf7-ar-btn" data-ar-reset>Sıfırla</button>
      ${h?'<button type="button" class="tf7-ar-btn xr" data-ar-xr>Doğrudan 3B AR</button>':""}
      <button type="button" class="tf7-ar-btn danger" data-ar-close>AR Modunu Kapat</button>
    `,l.querySelector("[data-ar-scale-down]")?.addEventListener("click",()=>F(y-.15)),l.querySelector("[data-ar-scale-up]")?.addEventListener("click",()=>F(y+.15)),l.querySelector("[data-ar-reset]")?.addEventListener("click",U),l.querySelector("[data-ar-xr]")?.addEventListener("click",W),l.querySelector("[data-ar-close]")?.addEventListener("click",K),t.appendChild(l)}async function Q(){if(typeof navigator>"u"||!navigator.mediaDevices||typeof navigator.mediaDevices.getUserMedia!="function")throw new Error("Tarayıcınız veya güvenli olmayan bağlantı (HTTPS dışı) kamera erişimini desteklemiyor.");try{return await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:!1})}catch(t){if(t&&(t.name==="NotAllowedError"||t.name==="PermissionDeniedError"))throw t;return await navigator.mediaDevices.getUserMedia({video:!0,audio:!1})}}async function X(){return v?!0:w||(w=J().finally(()=>{w=null}),w)}async function J(){if(v)return!0;let t=++u;if(de(),z(),(typeof n=="function"?n():"3d")!=="3d"&&typeof d=="function"){if(await d(),t!==u)return!1;await new Promise(o=>{typeof requestAnimationFrame=="function"?requestAnimationFrame(()=>requestAnimationFrame(o)):setTimeout(o,32)})}let c=i?.();if(!c||!c.renderer||!c.scene)return H("3B sahne hazır değil. Lütfen önce 3B görünümün yüklendiğinden emin olun."),!1;h=await I();let p;try{p=await Q()}catch(o){let j=o?.name||"",k="Kamera açılamadı. Cihazda kamera bulunamadı veya başka bir uygulama kullanıyor olabilir.";return j==="NotAllowedError"||j==="PermissionDeniedError"?k="Kamera izni reddedildi. AR modunu kullanmak için tarayıcı adres çubuğundan kamera izni verin.":j==="NotFoundError"||j==="DevicesNotFoundError"?k="Bu cihazda kullanılabilir bir kamera algılanamadı.":o?.message&&/HTTPS|desteklemiyor/i.test(o.message)&&(k=o.message),H(k),!1}if(t!==u)return p.getTracks().forEach(o=>o.stop()),!1;$&&$!==p&&$.getTracks().forEach(o=>o.stop()),$=p;let T=s||c.container?.parentElement||document.body;x=document.createElement("video"),x.id="tf7ArVideo",x.setAttribute("autoplay",""),x.setAttribute("playsinline",""),x.setAttribute("muted",""),x.muted=!0,x.srcObject=$,T.insertBefore(x,T.firstChild);try{await x.play()}catch{}return Y(c),y=1,F(y),ae(),v=!0,L?.(!0),A("AR Masaya Yerleştirme modu açıldı. 3B düzenek canlı kamera görüntüsü üzerine yerleştirildi."),!0}function K(){if(u+=1,z(),f){try{f.end()}catch{}f=null}$&&($.getTracks().forEach(r=>r.stop()),$=null),x&&(x.srcObject=null,x.remove(),x=null),l&&(l.remove(),l=null),N();let t=v;v=!1,t&&(L?.(!1),A("AR modu kapatıldı ve normal 3B görünüme dönüldü."))}function ee(){K(),typeof window<"u"&&window.removeEventListener("pagehide",q)}function te(){return v?(K(),Promise.resolve(!1)):X()}return{start:X,stop:K,toggle:te,isActive:()=>v,setScale:F,resetPlacement:U,checkWebXRSupport:I,destroy:ee}}function ge(){if(typeof document>"u"||document.getElementById(le))return;let s=document.createElement("style");s.id=le,s.textContent=`
    #classroomSessionModal {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      max-width: none;
      max-height: none;
      margin: 0;
      border: 0;
      z-index: 1250;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(2, 6, 23, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: var(--text-primary, #f4f4f5);
      font-family: inherit;
    }
    #classroomSessionModal[open] {
      display: flex;
    }
    .tf7-cls-dialog {
      width: min(940px, 100%);
      max-height: 100%;
      overflow: auto;
      border-radius: 16px;
      background: var(--bg-surface, #141415);
      border: 1px solid var(--border-strong, rgba(148, 163, 184, 0.34));
      box-shadow: 0 24px 64px rgba(2, 6, 23, 0.56);
      display: flex;
      flex-direction: column;
    }
    .tf7-cls-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 18px;
      border-bottom: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.22));
    }
    .tf7-cls-title {
      font-size: 16px;
      font-weight: 700;
    }
    .tf7-cls-sub {
      font-size: 12px;
      color: var(--text-muted, #a1a1aa);
      margin-top: 2px;
    }
    .tf7-cls-tabs {
      display: flex;
      gap: 8px;
      padding: 10px 18px 0;
      border-bottom: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.18));
    }
    .tf7-cls-tab {
      appearance: none;
      border: 0;
      border-bottom: 2px solid transparent;
      background: transparent;
      color: var(--text-muted, #a1a1aa);
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .tf7-cls-tab.active {
      color: var(--accent, #2dd4bf);
      border-bottom-color: var(--accent, #2dd4bf);
    }
    .tf7-cls-body {
      padding: 16px 18px 18px;
    }
    .tf7-cls-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(240px, 0.85fr);
      gap: 16px;
    }
    @media (max-width: 760px) {
      .tf7-cls-grid {
        grid-template-columns: 1fr;
      }
    }
    .tf7-cls-card {
      background: var(--bg-elevated, #1e2027);
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.22));
      border-radius: 13px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .tf7-cls-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted, #a1a1aa);
    }
    .tf7-cls-qtext {
      font-size: 14.5px;
      font-weight: 600;
      line-height: 1.48;
      margin: 0;
    }
    .tf7-cls-input, .tf7-cls-textarea {
      width: 100%;
      box-sizing: border-box;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.3));
      background: var(--bg-surface, #141415);
      color: var(--text-primary, #f4f4f5);
      border-radius: 9px;
      padding: 8px 10px;
      font-family: inherit;
      font-size: 13px;
    }
    .tf7-cls-textarea {
      min-height: 64px;
      resize: vertical;
    }
    .tf7-cls-bars {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .tf7-cls-bar-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px 10px;
      border-radius: 10px;
      background: color-mix(in srgb, var(--bg-surface, #141415) 75%, transparent);
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.2));
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    .tf7-cls-bar-item.is-correct {
      border-color: #10b981;
      background: rgba(16, 185, 129, 0.14);
    }
    .tf7-cls-bar-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
    }
    .tf7-cls-bar-label {
      display: flex;
      align-items: center;
      gap: 7px;
      font-weight: 600;
    }
    .tf7-cls-opt-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 700;
      color: #ffffff;
      flex-shrink: 0;
    }
    .tf7-cls-bar-stat {
      font-variant-numeric: tabular-nums;
      font-size: 12px;
      font-weight: 700;
      color: var(--text-muted, #a1a1aa);
      white-space: nowrap;
    }
    .tf7-cls-track {
      height: 10px;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.18);
      overflow: hidden;
    }
    .tf7-cls-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .tf7-cls-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      align-items: center;
    }
    .tf7-cls-btn {
      appearance: none;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.3));
      background: var(--bg-surface, #141415);
      color: var(--text-primary, #f4f4f5);
      border-radius: 9px;
      padding: 6px 11px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .tf7-cls-btn:hover {
      border-color: var(--accent, #2dd4bf);
    }
    .tf7-cls-btn.primary {
      background: var(--tf7-active-bg, #15171A);
      border-color: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
    }
    .tf7-cls-btn.active {
      border-color: var(--tf7-active-bg, #15171A);
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
    }
    .tf7-cls-code-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--bg-surface, #141415);
      border: 1px dashed var(--border-strong, rgba(148, 163, 184, 0.4));
    }
    .tf7-cls-code {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0.16em;
      font-variant-numeric: tabular-nums;
      color: var(--accent, #2dd4bf);
    }
    .tf7-cls-explain {
      padding: 10px 12px;
      border-radius: 10px;
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.35);
      font-size: 12.5px;
      line-height: 1.45;
    }
    .tf7-cls-student-opt {
      width: 100%;
      text-align: left;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 11px 12px;
      border-radius: 11px;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.28));
      background: var(--bg-surface, #141415);
      color: var(--text-primary, #f4f4f5);
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .tf7-cls-student-opt.selected {
      border-color: var(--accent, #2dd4bf);
      background: color-mix(in srgb, var(--accent, #2dd4bf) 16%, transparent);
    }
    .tf7-cls-verify {
      padding: 12px 14px;
      border-radius: 11px;
      background: rgba(56, 189, 248, 0.14);
      border: 1px solid rgba(56, 189, 248, 0.42);
      font-size: 13px;
      line-height: 1.5;
    }
  `,document.head.appendChild(s)}function ue(s){let i=s?.probe;return i?.question&&Array.isArray(i.options)&&i.options.length>=2&&i.options.length<=V.length&&Number.isInteger(i.correct)&&i.correct>=0&&i.correct<i.options.length?{question:String(i.question),options:i.options.map(String),correctIdx:i.correct,explanation:ie(s)}:{question:"Bir değişkenin ölçüm sonucuna etkisini sınamak için deney nasıl yapılmalıdır?",options:["İncelenen değişken değiştirilirken diğer koşullar sabit tutulmalıdır.","İncelenen değişken sabit tutulup tüm diğer koşullar değiştirilmelidir.","Tüm değişkenler her ölçümde farklı değerler almalıdır."],correctIdx:0,explanation:"Diğer koşulları sabit tutmak, ölçümdeki farkı incelenen değişkenle ilişkilendirmeyi sağlar."}}function ye(){let s=globalThis.crypto?.randomUUID?.()??Math.random().toString(36).slice(2),i="tymm_poll_student_id";try{let d=performance.getEntriesByType("navigation")[0]?.type==="reload"&&sessionStorage.getItem(i)||s;return sessionStorage.setItem(i,d),d}catch{return s}}function fe(){return{A:0,B:0,C:0,D:0}}function ke({getActiveSim:s,onAnnounce:i}={}){let n=null,d="teacher",D=null,L=!1,v=!1,w=!1,u=ce(),x="",l=0,g=ue(),E=fe(),$=new Map,f="",h=null,y="",B="",q=!1,A="",z=0,H=ye(),I=typeof BroadcastChannel<"u"?new BroadcastChannel(be):null;function F(){clearTimeout(z),y="",B="",q=!1}function U(e){e.code!==f||!Array.isArray(e.options)||e.options.length<2||e.options.length>V.length||(h?.round!==e.round&&F(),h={code:e.code,round:e.round,question:String(e.question),options:e.options.map(String)},q||(clearTimeout(z),A=""),n?.hasAttribute("open")&&d==="student"&&o())}function Y(){if(!L)return;let e={type:"sync-state",code:u,round:l,question:g.question,options:g.options};f===u&&U(e),I?.postMessage(e)}function N(){l+=1,E=fe(),$.clear(),w=!1,Y(),n?.hasAttribute("open")&&d==="teacher"&&o()}function W(){let e=s?.(),a=e?.code||"default";a!==x&&(x=a,g=ue(e),v=!1,N())}function ae(){let e=new URL(location.href),a=s?.()?.code;return e.search="",e.hash="",e.searchParams.set("poll",u),a&&e.searchParams.set("sim",a),e.href}function Q(e){return V.slice(0,g.options.length).includes(e)?(E[e]+=1,n?.hasAttribute("open")&&d==="teacher"&&!v&&o(),!0):!1}function X(e){if(!L||e.code!==u||e.round!==l||typeof e.studentId!="string")return null;if(!$.has(e.studentId)){if(!Q(e.choice))return null;$.set(e.studentId,{choice:e.choice,receipt:me(e.choice,u)})}return{...e,...$.get(e.studentId),type:"vote-receipt"}}function J(e){e.code!==f||e.round!==h?.round||e.studentId!==H||typeof e.receipt!="string"||(clearTimeout(z),q=!1,y=e.choice,B=e.receipt,A="",n?.hasAttribute("open")&&d==="student"&&o())}I?.addEventListener("message",({data:e})=>{if(!(!e||typeof e!="object")){if(e.type==="sync-request"&&e.code===u&&Y(),e.type==="sync-state"&&U(e),e.type==="vote"){let a=X(e);a&&I.postMessage(a)}e.type==="vote-receipt"&&J(e)}});function K(e){if(f=e.trim(),!/^\d{6}$/.test(f)){h=null,F(),A="Altı haneli oturum kodunu girin.",o();return}if(f===u&&L){Y(),n?.hasAttribute("open")||o();return}h?.code!==f&&(h=null,F()),A="Öğretmen sekmesi aranıyor…",o(),clearTimeout(z),z=setTimeout(()=>{A="Oturum bulunamadı. Öğretmen panosunu bu tarayıcının başka bir sekmesinde açıp kodu kontrol edin.",n?.hasAttribute("open")&&d==="student"&&o()},2500),I?.postMessage({type:"sync-request",code:f})}function ee(){return n||(ge(),n=document.createElement("dialog"),n.id="classroomSessionModal",n.setAttribute("role","dialog"),n.setAttribute("aria-modal","true"),n.setAttribute("aria-labelledby","classroomSessionTitle"),n.addEventListener("cancel",e=>{e.preventDefault(),k()}),n.addEventListener("click",e=>{e.target===n&&k()}),typeof n.showModal!="function"&&n.addEventListener("keydown",e=>{if(e.key==="Escape"&&(e.preventDefault(),e.stopPropagation(),k()),e.key!=="Tab")return;let a=[...n.querySelectorAll("button, input, select, textarea")].filter(R=>!R.disabled&&R.getClientRects().length),b=a[0],C=a[a.length-1],m=e.shiftKey?b:C,S=e.shiftKey?C:b;document.activeElement===m&&(e.preventDefault(),S?.focus())}),document.body.appendChild(n),n)}function te(){let{question:e,options:a,correctIdx:b,explanation:C}=g,m=V.slice(0,a.length),S=m.reduce((R,O)=>R+E[O],0);return{simCode:x,sessionCode:u,round:l,question:e,total:S,revealCorrect:w,correctIdx:b,explanation:C,options:m.map((R,O)=>({key:R,text:a[O]||"",count:E[R],pct:S>0?Math.round(E[R]/S*100):0,color:Z[R]}))}}function t(){let{question:e,options:a,correctIdx:b,explanation:C}=g,m=V.slice(0,a.length),{total:S}=te(),R=m.map((M,_)=>{let ne=E[M]||0,oe=S>0?Math.round(ne/S*100):0,re=w&&_===b;return`
        <div class="tf7-cls-bar-item${re?" is-correct":""}">
          <div class="tf7-cls-bar-top">
            <span class="tf7-cls-bar-label">
              <span class="tf7-cls-opt-badge" style="background:${Z[M]};">${M}</span>
              <span>${G(a[_]||"")}${re?" ✓":""}</span>
            </span>
            <span class="tf7-cls-bar-stat">${ne} oy · %${oe}</span>
          </div>
          <div class="tf7-cls-track">
            <div class="tf7-cls-fill" style="width:${oe}%;background:${re?"#10b981":Z[M]};"></div>
          </div>
        </div>
      `}).join(""),O=v?`
        <div style="display:flex;flex-direction:column;gap:8px;">
          <textarea class="tf7-cls-textarea" data-cls-q-edit aria-label="Soru metni">${P(e)}</textarea>
          ${m.map((M,_)=>`
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="tf7-cls-opt-badge" style="background:${Z[M]};">${M}</span>
              <input type="text" class="tf7-cls-input" data-cls-opt-edit="${_}" value="${P(a[_]||"")}" aria-label="${M} şıkkı" />
            </div>
          `).join("")}
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;">
            <label for="clsCorrectSelect">Doğru Şık:</label>
            <select id="clsCorrectSelect" class="tf7-cls-input" style="width:auto;" data-cls-correct-select>
              ${m.map((M,_)=>`<option value="${_}"${_===b?" selected":""}>${M}</option>`).join("")}
            </select>
            <button type="button" class="tf7-cls-btn primary" data-cls-save-edit>Kaydet</button>
          </div>
        </div>
      `:`<p class="tf7-cls-qtext">${G(e)}</p>`;return`
      <div class="tf7-cls-grid">
        <div class="tf7-cls-card">
          <div class="tf7-cls-card-head">
            <span>Kavram Sorusu & Canlı Dağılım</span>
            <span>Toplam Yanıt: <strong style="color:var(--text-primary,#f4f4f5);">${S}</strong></span>
          </div>
          ${O}
          <div class="tf7-cls-bars">${R}</div>
          ${w&&C?`<div class="tf7-cls-explain"><strong>Açıklama:</strong> ${G(C)}</div>`:""}
          <div class="tf7-cls-actions">
            <button type="button" class="tf7-cls-btn${w?" active":""}" data-cls-reveal>
              ${w?"Doğru Cevabı Gizle":"Doğru Cevabı Göster"}
            </button>
            <button type="button" class="tf7-cls-btn" data-cls-edit-toggle>
              ${v?"Düzenlemeyi Kapat":"Soruyu Düzenle"}
            </button>
            <button type="button" class="tf7-cls-btn" data-cls-reset>Sıfırla</button>
            <button type="button" class="tf7-cls-btn primary" data-cls-export-pdf title="Sınıf tahmin grafiğini yazdırılabilir Öğrenci Deney Föyüne aktar">Deney Föyüne Aktar (PDF)</button>
          </div>
          <div class="tf7-cls-actions" style="padding-top:4px;border-top:1px solid var(--border-subtle,rgba(148,163,184,0.18));">
            <span style="font-size:11.5px;color:var(--text-muted,#a1a1aa);font-weight:600;">Hızlı Sınıf Tıklayıcı:</span>
            ${m.map(M=>`<button type="button" class="tf7-cls-btn" data-cls-quick="${M}">+1 ${M}</button>`).join("")}
          </div>
        </div>

        <div class="tf7-cls-card">
          <div class="tf7-cls-card-head">
            <span>Öğrenci Katılımı (Aynı Tarayıcı)</span>
            <button type="button" class="tf7-cls-btn" data-cls-new-code style="padding:3px 8px;font-size:11px;">Yeni Kod</button>
          </div>
          <div class="tf7-cls-code-box">
            <div>
              <div style="font-size:10.5px;color:var(--text-muted,#a1a1aa);text-transform:uppercase;letter-spacing:0.06em;">Oturum Kodu</div>
              <div class="tf7-cls-code" data-cls-session-code>${P(u)}</div>
            </div>
            ${I?'<button type="button" class="tf7-cls-btn primary" data-cls-copy-link>Bağlantıyı kopyala</button>':""}
          </div>
          ${I?`<input class="tf7-cls-input" data-cls-link readonly value="${P(ae())}" aria-label="Öğrenci katılım bağlantısı" />`:""}
          <div style="font-size:12px;color:var(--text-muted,#a1a1aa);line-height:1.5;">
            ${I?"Katılım bağlantısını aynı tarayıcının yeni bir sekmesinde açın.":"Bu tarayıcıda öğrenci katılımı aynı sekmede kullanılabilir."}
            Sınıftaki diğer yanıtları hızlı tıklayıcıyla ekleyebilirsiniz.
          </div>
        </div>
      </div>
    `}function r(){let a=(h?.options??[]).map((b,C)=>{let m=V[C],S=y===m;return`
        <button type="button" class="tf7-cls-student-opt${S?" selected":""}" data-stu-choice="${m}"
          aria-pressed="${S}" ${q||B?"disabled":""}>
          <span class="tf7-cls-opt-badge" style="background:${Z[m]};">${m}</span>
          <span>${G(b)}</span>
        </button>
      `}).join("");return`
      <div class="tf7-cls-card" style="max-width:620px;margin:0 auto;">
        <div class="tf7-cls-card-head">
          <span>Öğrenci Katılımı</span>
          <span>Aynı tarayıcı</span>
        </div>
        <form data-stu-join style="display:flex;gap:8px;align-items:center;">
          <input type="text" inputmode="numeric" class="tf7-cls-input" data-stu-code ${q?"disabled":""} value="${P(f)}" placeholder="6 haneli oturum kodu" maxlength="6" aria-label="Oturum kodu" />
          <button type="submit" class="tf7-cls-btn" ${q?"disabled":""}>Soruyu Çek</button>
        </form>
        ${h?`
          <p class="tf7-cls-qtext">${G(h.question)}</p>
          <div style="display:flex;flex-direction:column;gap:8px;">${a}</div>
          <div class="tf7-cls-actions">
            <button type="button" class="tf7-cls-btn primary" data-stu-submit ${!y||q||B?"disabled":""}>Yanıtı Gönder</button>
          </div>
        `:""}
        <div role="status">
          ${P(A)}
          ${B?`
            <div class="tf7-cls-verify">
              <strong>Yanıtınız kaydedildi.</strong><br/>
              Seçiminiz: <strong>${P(y)}</strong> · Doğrulama Kodu: <strong>${P(B)}</strong>
            </div>
          `:""}
        </div>
      </div>
    `}function c(){if(!y||!h||q||B)return;let e={type:"vote",code:h.code,round:h.round,choice:y,studentId:H};if(L&&e.code===u){let a=X(e);a&&J(a);return}q=!0,A="Öğretmen sekmesinin onayı bekleniyor…",o(),z=setTimeout(()=>{q=!1,A="Yanıt onaylanmadı. Öğretmen sekmesinin açık olduğunu kontrol edip tekrar deneyin.",n?.hasAttribute("open")&&d==="student"&&o()},2500),I?.postMessage(e)}function p(e){d=e,e==="teacher"?(L=!0,Y(),o()):f||L?K(f||u):o()}function T(e){if(e.querySelector("[data-cls-close]").addEventListener("click",k),e.querySelectorAll("[data-cls-tab]").forEach(a=>{a.addEventListener("click",()=>p(a.dataset.clsTab))}),d==="teacher"){e.querySelector("[data-cls-reveal]").addEventListener("click",()=>{w=!w,o()}),e.querySelector("[data-cls-edit-toggle]").addEventListener("click",()=>{v=!v,o(),v&&e.querySelector("[data-cls-q-edit]").focus()}),e.querySelector("[data-cls-save-edit]")?.addEventListener("click",()=>{let a=e.querySelector("[data-cls-q-edit]").value.trim()||g.question,b=[...e.querySelectorAll("[data-cls-opt-edit]")].map((m,S)=>m.value.trim()||g.options[S]),C=Number(e.querySelector("[data-cls-correct-select]").value);g={question:a,options:b,correctIdx:C,explanation:""},v=!1,N(),e.querySelector("[data-cls-edit-toggle]").focus(),i?.("Kavram sorusu güncellendi.")}),e.querySelector("[data-cls-reset]").addEventListener("click",()=>{N(),i?.("Sınıf dağılım yanıtları sıfırlandı.")}),e.querySelectorAll("[data-cls-quick]").forEach(a=>{a.addEventListener("click",()=>Q(a.dataset.clsQuick))}),e.querySelector("[data-cls-new-code]").addEventListener("click",()=>{let a=u;do u=ce();while(u===a);f===a&&(f=u,h=null,F()),N(),i?.(`Yeni oturum kodu oluşturuldu: ${u}`)}),e.querySelector("[data-cls-export-pdf]")?.addEventListener("click",()=>{k(),document.getElementById("btnExportReport")?.click(),i?.("Sınıf tahmin dağılımı Öğrenci Deney Föyüne aktarıldı.")}),e.querySelector("[data-cls-copy-link]")?.addEventListener("click",async()=>{let a=e.querySelector("[data-cls-link]");try{await navigator.clipboard.writeText(a.value),i?.("Öğrenci katılım bağlantısı panoya kopyalandı.")}catch{a.select(),i?.("Bağlantı seçildi. Kopyalayabilirsiniz.")}});return}e.querySelector("[data-stu-join]").addEventListener("submit",a=>{a.preventDefault(),K(e.querySelector("[data-stu-code]").value)}),e.querySelectorAll("[data-stu-choice]").forEach(a=>{a.addEventListener("click",()=>{y=a.dataset.stuChoice,o()})}),e.querySelector("[data-stu-submit]")?.addEventListener("click",c)}function o(){let e=ee(),a=e.contains(document.activeElement)?document.activeElement:null,b=a&&[...a.attributes].find(({name:O})=>O.startsWith("data-")),m=e.querySelector(".tf7-cls-dialog")?.scrollTop??0,R=s?.()?.title||"Fizik kavram yoklaması";e.innerHTML=`
      <div class="tf7-cls-dialog">
        <div class="tf7-cls-header">
          <div>
            <div class="tf7-cls-title" id="classroomSessionTitle">Sınıf İçi Canlı Oturum ve Dağılım Panosu</div>
            <div class="tf7-cls-sub">${G(R)}</div>
          </div>
          <button type="button" class="tf7-cls-btn" data-cls-close>Kapat</button>
        </div>
        <div class="tf7-cls-tabs" role="group" aria-label="Katılım görünümü">
          <button type="button" class="tf7-cls-tab${d==="teacher"?" active":""}" aria-pressed="${d==="teacher"}" data-cls-tab="teacher">Öğretmen Panosu</button>
          <button type="button" class="tf7-cls-tab${d==="student"?" active":""}" aria-pressed="${d==="student"}" data-cls-tab="student">Öğrenci Katılımı</button>
        </div>
        <div class="tf7-cls-body">
          ${d==="teacher"?t():r()}
        </div>
      </div>
    `,T(e),e.querySelector(".tf7-cls-dialog").scrollTop=m,a&&(b&&e.querySelector(`[${b.name}="${CSS.escape(b.value)}"]:not(:disabled)`)||e.querySelector("[data-cls-close]")).focus({preventScroll:!0})}function j(e="teacher",a=document.activeElement){W();let b=ee();if(b.hasAttribute("open")||(D=a),e==="student"){let m=new URLSearchParams(location.search).get("poll");m&&(f=m)}p(e),b.hasAttribute("open")||(typeof b.showModal=="function"?b.showModal():b.setAttribute("open",""));let C=e==="student"?"[data-stu-code]":"[data-cls-close]";b.querySelector(C).focus()}function k(){n?.hasAttribute("open")&&(typeof n.close=="function"?n.close():n.removeAttribute("open"),D?.getClientRects().length&&D.focus(),D=null)}function pe(){k(),clearTimeout(z),I?.close(),n?.remove(),n=null}return{open:j,close:k,isOpen:()=>!!n?.hasAttribute("open"),getPollSnapshot:te,getSessionCode:()=>u,getVotes:()=>({...E}),recordVote:Q,resetVotes:N,refreshFromActiveSim:W,destroy:pe}}export{he as createARLabController,ke as createClassroomSessionModal};
