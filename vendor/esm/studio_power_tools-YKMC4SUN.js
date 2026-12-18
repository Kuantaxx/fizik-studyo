import{a as _,b as U,c as W,d as Y}from"./chunk-CXSYX6FA.js";import{$ as z}from"./chunk-KJEN36WM.js";var X=["#38bdf8","#f59e0b","#a855f7","#10b981"],G=4;function H(y){return String(y??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function te(y,M){if(!y||!M||!Array.isArray(y.controls))return"";let k=[];for(let o of y.controls.slice(0,2)){let s=M[o.id];if(s!==void 0){if(o.type==="select"&&Array.isArray(o.options)){let i=o.options.find(d=>String(d.value)===String(s));k.push(i?i.label:String(s))}else if(typeof s=="number"){let i=o.unit?` ${o.unit}`:"",d=Number.isInteger(s)?s:Number(s.toFixed(1));k.push(`${d}${i}`)}}}return k.join(" · ")}function se({stageRoot:y,getCanvas2D:M,getActiveSim:k,getSimState:o,onAnnounce:s}){let i=[],d=null,c=null;function F(){return y?(d||(d=document.createElement("canvas"),d.id="multiGhostCanvas",d.setAttribute("aria-hidden","true"),d.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:12;opacity:0.92;",y.appendChild(d)),c||(c=document.createElement("div"),c.id="multiGhostHud",c.className="tf7-ghost-hud",y.appendChild(c)),d):null}function q(){let l=M?.(),a=F();if(!a||!l)return;(a.width!==l.width||a.height!==l.height)&&(a.width=l.width,a.height=l.height);let p=window.getComputedStyle(l);a.style.left=p.left,a.style.top=p.top,a.style.width=p.width,a.style.height=p.height;let u=a.getContext("2d");if(u){if(u.clearRect(0,0,a.width,a.height),!i.length){a.style.display="none",c&&(c.style.display="none");return}a.style.display="block";for(let w of i)u.save(),u.globalAlpha=.34,u.drawImage(w.canvas,0,0,a.width,a.height),u.restore();A()}}function A(){if(!c)return;if(!i.length){c.style.display="none",c.innerHTML="";return}c.style.display="flex";let l=i.map((a,p)=>`
      <div class="tf7-ghost-item">
        <span class="tf7-ghost-label">
          <span class="tf7-ghost-dot" style="background:${a.color};"></span>
          <span>#${p+1} ${z(a.label||"Deneme")}</span>
        </span>
        <button type="button" class="tf7-ghost-del" data-ghost-del="${p}" title="İzi kaldır">×</button>
      </div>
    `).join("");c.innerHTML=`
      <div class="tf7-ghost-head">
        <span>GÖLGE İZ (${i.length}/${G})</span>
        <button type="button" class="tf7-ghost-clear" data-ghost-clear="1">Temizle</button>
      </div>
      ${l}
    `,c.querySelector("[data-ghost-clear]")?.addEventListener("click",x),c.querySelectorAll("[data-ghost-del]").forEach(a=>{a.addEventListener("click",()=>{let p=Number(a.getAttribute("data-ghost-del"));Number.isInteger(p)&&p>=0&&p<i.length&&(i.splice(p,1),q())})})}function $(){let l=M?.();if(!l||!l.width||!l.height)return!1;let a=document.createElement("canvas");a.width=l.width,a.height=l.height;let p=a.getContext("2d");if(!p)return!1;p.drawImage(l,0,0);let u=X[i.length%X.length],w=te(k?.(),o?.())||`Kare ${i.length+1}`;return i.length>=G&&i.shift(),i.push({canvas:a,color:u,label:w}),q(),s?.(`Gölge iz kaydedildi (${i.length}/${G}): ${w}`),!0}function x(){i.length=0,q()}function Z(l){d&&(d.style.display=l&&i.length?"block":"none"),c&&(c.style.display=l&&i.length?"flex":"none")}return{captureRun:$,clear:x,redrawOverlay:q,setVisible:Z,count:()=>i.length}}function ie({getActiveCanvas:y,getSimCode:M,buttonEl:k,onAnnounce:o}){let s=null,i=[],d=0,c=null;function F(Z,l=0){if(!k)return;k.setAttribute("aria-pressed",String(Z)),k.classList.toggle("active",Z),k.classList.toggle("is-recording",Z);let a=k.querySelector("span");if(a)if(Z){let p=String(Math.floor(l/60)).padStart(2,"0"),u=String(l%60).padStart(2,"0");a.textContent=`● Kaydı durdur (${p}:${u})`}else a.textContent="Video kaydet (WebM)"}function q(){return typeof MediaRecorder>"u"?"":["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(l=>MediaRecorder.isTypeSupported(l))||""}function A(){!s||s.state==="inactive"||(clearInterval(c),c=null,s.stop(),F(!1))}function $(){let Z=y?.();if(!Z||typeof Z.captureStream!="function"||typeof MediaRecorder>"u")return o?.("Bu tarayıcıda doğrudan video kaydı desteklenmiyor."),!1;let l=Z.captureStream(30),a=q();i=[];let p=()=>{c&&(clearInterval(c),c=null),l.getTracks().forEach(u=>u.stop()),s=null,i=[],F(!1)};try{try{s=a?new MediaRecorder(l,{mimeType:a}):new MediaRecorder(l)}catch{s=new MediaRecorder(l)}return s.ondataavailable=u=>{u.data&&u.data.size>0&&i.push(u.data)},s.onerror=()=>{p(),o?.("Video kaydı sırasında hata oluştu.")},s.onstop=()=>{c&&(clearInterval(c),c=null);let u=new Blob(i,{type:s?.mimeType||"video/webm"}),w=URL.createObjectURL(u),R=document.createElement("a"),D=String(M?.()||"fizik_deney").replace(/[^a-zA-Z0-9._-]/g,"_");R.href=w,R.download=`${D}_kayit.webm`,R.click(),setTimeout(()=>URL.revokeObjectURL(w),4e3),l.getTracks().forEach(N=>N.stop()),s=null,i=[],F(!1),o?.("Deney videosu WebM olarak indirildi.")},d=Date.now(),s.start(250),F(!0,0),c=setInterval(()=>{let u=Math.floor((Date.now()-d)/1e3);F(!0,u),u>=60&&A()},500),o?.("Video kaydı başlatıldı."),!0}catch{return p(),o?.("Video kaydı başlatılamadı."),!1}}function x(){s&&s.state!=="inactive"?A():$()}return{start:$,stop:A,toggle:x,isRecording:()=>!!(s&&s.state!=="inactive")}}var V=[["FİZ.9.1.1","FİZ.9.2.1"],["FİZ.9.2.1","FİZ.9.2.2"],["FİZ.9.2.2","FİZ.9.2.4"],["FİZ.9.2.4","FİZ.10.1.1"],["FİZ.9.2.6","FİZ.10.1.1"],["FİZ.10.1.1","FİZ.10.1.2"],["FİZ.10.1.2","FİZ.11.1.1"],["FİZ.11.1.1","FİZ.11.1.3"],["FİZ.9.2.3","FİZ.11.1.4"],["FİZ.11.1.4","FİZ.11.1.5"],["FİZ.11.1.5","FİZ.11.1.6"],["FİZ.11.1.6","FİZ.11.1.9"],["FİZ.11.1.9","FİZ.11.1.10"],["FİZ.11.1.5","FİZ.12.1.1"],["FİZ.12.1.1","FİZ.12.1.2"],["FİZ.11.1.4","FİZ.12.1.3"],["FİZ.12.1.3","FİZ.12.1.4"],["FİZ.11.1.9","FİZ.12.1.5"],["FİZ.12.1.5","FİZ.12.1.6"],["FİZ.9.3.1","FİZ.9.3.2"],["FİZ.9.3.2","FİZ.9.3.3"],["FİZ.9.3.2","FİZ.9.3.5"],["FİZ.9.3.5","FİZ.9.3.7"],["FİZ.9.4.1","FİZ.9.4.3"],["FİZ.9.4.3","FİZ.9.4.4"],["FİZ.9.4.1","FİZ.10.2.1"],["FİZ.10.2.1","FİZ.10.2.4"],["FİZ.10.2.4","FİZ.12.2.1"],["FİZ.12.2.1","FİZ.12.2.3"],["FİZ.10.2.4","FİZ.12.2.5"],["FİZ.12.2.5","FİZ.12.2.6"],["FİZ.10.3.1","FİZ.10.3.3"],["FİZ.10.3.3","FİZ.10.3.4"],["FİZ.10.3.4","FİZ.10.3.5"],["FİZ.10.3.3","FİZ.11.2.1"],["FİZ.11.2.1","FİZ.11.2.2"],["FİZ.11.2.4","FİZ.11.2.5"],["FİZ.11.2.5","FİZ.11.2.8"],["FİZ.11.2.8","FİZ.11.2.9"],["FİZ.11.2.10","FİZ.11.2.11"],["FİZ.11.2.11","FİZ.11.2.12"],["FİZ.11.2.12","FİZ.11.2.13"],["FİZ.10.4.1","FİZ.10.4.2"],["FİZ.10.4.2","FİZ.10.4.4"],["FİZ.10.4.4","FİZ.10.4.5"],["FİZ.10.4.5","FİZ.11.3.5"],["FİZ.11.3.2","FİZ.11.3.4"],["FİZ.11.3.5","FİZ.11.3.8"],["FİZ.11.3.5","FİZ.11.3.9"],["FİZ.10.4.5","FİZ.12.3.1"],["FİZ.12.3.1","FİZ.12.3.2"],["FİZ.12.3.2","FİZ.12.3.3"],["FİZ.11.3.8","FİZ.12.3.6"],["FİZ.12.3.5","FİZ.12.3.7"],["FİZ.9.2.5","FİZ.12.4.6"],["FİZ.12.3.5","FİZ.12.4.1"],["FİZ.12.4.1","FİZ.12.4.2"],["FİZ.12.4.2","FİZ.12.4.3"],["FİZ.12.4.6","FİZ.12.4.7"],["FİZ.12.4.7","FİZ.12.4.8"]],P={"Fizik Bilimi ve Kariyer Keşfi":"#6366f1","Kuvvet ve Hareket":"#0ea5e9",Akışkanlar:"#06b6d4",Enerji:"#f59e0b",Elektrik:"#eab308","Elektrik ve Manyetizma":"#ec4899",Dalgalar:"#14b8a6",Optik:"#8b5cf6","Madde ve Doğası":"#10b981"};function re({sims:y,onSelectSim:M,getActiveCode:k}){let o=null,s="ALL",i="",d=null,c=null,F=!1,q=[{id:"ALL",label:"Tümü (9→12)",color:"#0f6b63"},{id:"Kuvvet ve Hareket",label:"Kuvvet ve Hareket",color:"#0ea5e9"},{id:"Enerji",label:"Enerji",color:"#f59e0b"},{id:"Akışkanlar",label:"Akışkanlar",color:"#06b6d4"},{id:"Elektrik",label:"Elektrik & Manyetizma",color:"#ec4899"},{id:"Dalgalar",label:"Dalgalar",color:"#14b8a6"},{id:"Optik",label:"Optik",color:"#8b5cf6"},{id:"Madde ve Doğası",label:"Madde ve Doğası",color:"#10b981"}],A=new Map,$=new Map;for(let[e,n]of V)$.has(e)||$.set(e,[]),$.get(e).push(n),A.has(n)||A.set(n,[]),A.get(n).push(e);let x=new Map;for(let e of y)e.supplementary||x.set(e.code,e);function Z(e){if(s!=="ALL"){if(s==="Elektrik"){if(e.theme!=="Elektrik"&&e.theme!=="Elektrik ve Manyetizma")return!1}else if(e.theme!==s)return!1}if(i.trim()){let n=i.trim().toLocaleLowerCase("tr-TR");if(!`${e.code} ${e.title} ${e.theme||""}`.toLocaleLowerCase("tr-TR").includes(n))return!1}return!0}function l(){return o||(o=document.createElement("div"),o.id="conceptMapModal",o.className="tf7-cm-backdrop",o.setAttribute("role","dialog"),o.setAttribute("aria-modal","true"),o.setAttribute("aria-label","9-12 TYMM Etkileşimli Kavram Haritası"),o.addEventListener("click",e=>{e.target===o&&B()}),document.body.appendChild(o),o)}function a(e){let n=c||d||null,m=new Set(n?A.get(n)||[]:[]),C=new Set(n?$.get(n)||[]:[]);e.querySelectorAll("[data-cm-code]").forEach(r=>{let S=r.getAttribute("data-cm-code"),f=r.querySelector(".tf7-cm-rel-badge");if(r.classList.remove("is-focused","is-prereq","is-next","is-dimmed"),!n){f&&(f.textContent="",f.hidden=!0);return}S===n?(r.classList.add("is-focused"),f&&(f.textContent=d===S?"Seçili":"İnceleniyor",f.dataset.rel="focus",f.hidden=!1)):m.has(S)?(r.classList.add("is-prereq"),f&&(f.textContent="Önkoşul",f.dataset.rel="prereq",f.hidden=!1)):C.has(S)?(r.classList.add("is-next"),f&&(f.textContent="Sonraki",f.dataset.rel="next",f.hidden=!1)):(r.classList.add("is-dimmed"),f&&(f.textContent="",f.hidden=!0))}),e.querySelectorAll("#cmEdgesSvg path").forEach(r=>{let S=r.getAttribute("data-edge-from"),f=r.getAttribute("data-edge-to");if(!n){r.setAttribute("stroke","var(--tf7-seam-strong)"),r.setAttribute("stroke-opacity","0.45"),r.setAttribute("stroke-width","1.4"),r.setAttribute("marker-end","url(#cmArrowBase)");return}f===n?(r.setAttribute("stroke","#f59e0b"),r.setAttribute("stroke-opacity","1"),r.setAttribute("stroke-width","2.6"),r.setAttribute("marker-end","url(#cmArrowIn)")):S===n?(r.setAttribute("stroke","#0ea5e9"),r.setAttribute("stroke-opacity","1"),r.setAttribute("stroke-width","2.6"),r.setAttribute("marker-end","url(#cmArrowOut)")):(r.setAttribute("stroke","var(--tf7-seam-strong)"),r.setAttribute("stroke-opacity","0.1"),r.setAttribute("stroke-width","1.1"),r.setAttribute("marker-end","none"))})}function p(e){let n=e.querySelector("#cmEdgesSvg"),m=e.querySelector("#cmBoard");if(!n||!m)return;let C=m.getBoundingClientRect(),r=Math.max(1,m.scrollWidth),S=Math.max(1,m.scrollHeight);n.setAttribute("width",String(r)),n.setAttribute("height",String(S)),n.setAttribute("viewBox",`0 0 ${r} ${S}`);let f=`
      <defs>
        <marker id="cmArrowBase" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 1 2 L 9 5 L 1 8 z" fill="var(--tf7-seam-strong)" fill-opacity="0.65"></path>
        </marker>
        <marker id="cmArrowIn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#f59e0b"></path>
        </marker>
        <marker id="cmArrowOut" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#0ea5e9"></path>
        </marker>
      </defs>
    `;n.innerHTML=f;let g=new Map;m.querySelectorAll("[data-cm-code]").forEach(v=>{let t=v.getBoundingClientRect();g.set(v.getAttribute("data-cm-code"),{left:t.left-C.left+m.scrollLeft,right:t.right-C.left+m.scrollLeft,cy:t.top-C.top+m.scrollTop+t.height*.5})});for(let[v,t]of V){let h=g.get(v),L=g.get(t);if(!h||!L)continue;let b=Math.abs(h.left-L.left)<20,I=b?h.right-6:h.right,j=h.cy,E=b?L.right-6:L.left-3,T=L.cy,K=b?38:Math.max(28,Math.abs(E-I)*.45),J=I+K,ee=b?E+K:E-K,O=document.createElementNS("http://www.w3.org/2000/svg","path");O.setAttribute("d",`M ${I} ${j} C ${J} ${j}, ${ee} ${T}, ${E} ${T}`),O.setAttribute("fill","none"),O.setAttribute("stroke-linecap","round"),O.setAttribute("data-edge-from",v),O.setAttribute("data-edge-to",t),n.appendChild(O)}a(e)}function u(e){let n=e.querySelector("#cmFooter");if(!n)return;let m=d?x.get(d):null;if(!m){n.innerHTML=`
        <div class="tf7-cm-legend">
          <span class="tf7-cm-leg-item"><i class="tf7-cm-leg-dot is-in"></i> Önkoşul (önceki kazanım)</span>
          <span class="tf7-cm-leg-item"><i class="tf7-cm-leg-dot is-focus"></i> Seçili / Açık deney</span>
          <span class="tf7-cm-leg-item"><i class="tf7-cm-leg-dot is-out"></i> Sonraki konu (devamı)</span>
        </div>
        <div class="tf7-cm-tip">Bir karta tıklayarak bağlantı zincirini sabitleyin, çift tıklayarak deneyi açın.</div>
      `;return}let C=(A.get(m.code)||[]).map(g=>x.get(g)).filter(Boolean),r=($.get(m.code)||[]).map(g=>x.get(g)).filter(Boolean),S=P[m.theme]||"#0f6b63",f=(g,v)=>g.length?g.map(t=>`
        <button type="button" class="tf7-cm-link-chip" data-cm-jump="${H(t.code)}" title="${H(t.title)}">
          <span class="tf7-cm-link-code">${H(t.code)}</span>
          <span class="tf7-cm-link-name">${z(t.title)}</span>
        </button>
      `).join(""):`<span class="tf7-cm-none">${v==="in"?"Temel kazanım":"Son aşama"}</span>`;n.innerHTML=`
      <div class="tf7-cm-detail-main">
        <div class="tf7-cm-detail-info">
          <div class="tf7-cm-detail-badges">
            <span class="tf7-cm-detail-code">${H(m.code)}</span>
            <span class="tf7-cm-detail-theme" style="--node-accent:${S};">${z(m.theme||"")}</span>
            <span class="tf7-cm-detail-grade">${m.grade}. Sınıf</span>
          </div>
          <div class="tf7-cm-detail-title">${z(m.title)}</div>
        </div>
        <div class="tf7-cm-detail-chains">
          <div class="tf7-cm-chain-group">
            <span class="tf7-cm-chain-lbl">← Önkoşul</span>
            <div class="tf7-cm-chain-chips">${f(C,"in")}</div>
          </div>
          <div class="tf7-cm-chain-group">
            <span class="tf7-cm-chain-lbl">Sonraki →</span>
            <div class="tf7-cm-chain-chips">${f(r,"out")}</div>
          </div>
        </div>
      </div>
      <div class="tf7-cm-detail-actions">
        <button type="button" class="tf7-cm-btn-ghost" id="btnCmClearSel">Seçimi kaldır</button>
        <button type="button" class="tf7-cm-btn-primary" id="btnCmOpenSelected">Deneyi Aç →</button>
      </div>
    `,n.querySelector("#btnCmClearSel")?.addEventListener("click",()=>{d=null,u(e),a(e)}),n.querySelector("#btnCmOpenSelected")?.addEventListener("click",()=>{let g=m.code;B(),M?.(g)}),n.querySelectorAll("[data-cm-jump]").forEach(g=>{g.addEventListener("click",()=>{let v=g.getAttribute("data-cm-jump");if(!v)return;let t=e.querySelector(`[data-cm-code="${CSS.escape(v)}"]`);if(!t&&s!=="ALL"){s="ALL",d=v,w();return}d=v,u(e),a(e),t?.scrollIntoView({behavior:"smooth",block:"center",inline:"center"})})})}function w(){let e=l(),n=k?.()||"",m=y.filter(t=>!t.supplementary&&Z(t)),C=new Set(m.map(t=>t.code)),r=V.filter(([t,h])=>C.has(t)&&C.has(h)).length,S=[9,10,11,12],f=q.map(t=>`
      <button type="button" class="tf7-cm-pill${s===t.id?" active":""}" data-cm-strand="${t.id}">
        <span class="tf7-cm-pill-dot" style="background:${t.color};"></span>
        <span>${H(t.label)}</span>
      </button>
    `).join(""),g=S.map(t=>{let h=m.filter(b=>b.grade===t),L=h.map(b=>{let I=P[b.theme]||"#0ea5e9",j=b.code===n,E=(A.get(b.code)||[]).length,T=($.get(b.code)||[]).length,K=E||T?`<span class="tf7-cm-conn" title="${E} önkoşul, ${T} sonraki konu">${E?`←${E}`:""}${E&&T?" ":""}${T?`${T}→`:""}</span>`:"";return`
          <button type="button" class="tf7-cm-node${j?" is-current":""}" data-cm-code="${H(b.code)}" style="--node-accent:${I};">
            <div class="tf7-cm-node-top">
              <span class="tf7-cm-node-code">
                <span class="tf7-cm-dot" style="background:${I};"></span>
                <span>${H(b.code)}</span>
              </span>
              <span class="tf7-cm-node-badges">
                ${j?'<span class="tf7-cm-cur-badge">Açık</span>':""}
                <span class="tf7-cm-rel-badge" hidden></span>
              </span>
            </div>
            <div class="tf7-cm-node-title">${z(b.title)}</div>
            <div class="tf7-cm-node-foot">
              <span class="tf7-cm-node-theme">${z(b.theme||"")}</span>
              ${K}
            </div>
          </button>
        `}).join("");return`
        <div class="tf7-cm-col">
          <div class="tf7-cm-col-head">
            <span class="tf7-cm-col-title">
              <span class="tf7-cm-grade-num">${t}.</span>
              <span>Sınıf TYMM</span>
            </span>
            <span class="tf7-cm-col-count">${h.length}</span>
          </div>
          <div class="tf7-cm-col-list">
            ${L||'<div class="tf7-cm-empty">Eşleşen deney bulunamadı</div>'}
          </div>
        </div>
      `}).join("");e.className="tf7-cm-backdrop",e.innerHTML=`
      <div class="tf7-cm-dialog">
        <div class="tf7-cm-header">
          <div class="tf7-cm-head-left">
            <div class="tf7-cm-logo" aria-hidden="true">9→12</div>
            <div>
              <div class="tf7-cm-title">TYMM Etkileşimli Kavram Haritası</div>
              <div class="tf7-cm-sub">Kazanımlar arası önkoşul zincirini inceleyin; tıklayarak seçin, çift tıklayarak deneyi açın.</div>
            </div>
          </div>
          <div class="tf7-cm-head-right">
            <span class="tf7-cm-stats">${m.length} deney · ${r} bağlantı</span>
            ${n?'<button type="button" id="btnCmFocusActive" class="tf7-cm-focus-btn" title="Şu an açık olan deneye odaklan">Aktif Deney</button>':""}
            <button type="button" id="btnCloseConceptMap" class="tf7-cm-close" aria-label="Kavram Haritasını Kapat">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>
        <div class="tf7-cm-toolbar">
          <div class="tf7-cm-search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="search" id="cmSearchInput" class="tf7-cm-search" placeholder="Deney veya kod ara (ör. FİZ.10, atış, devre)…" value="${H(i)}" aria-label="Kavram haritasında deney ara" />
          </div>
          <div class="tf7-cm-strands">
            ${f}
          </div>
        </div>
        <div id="cmBoard" class="tf7-cm-board">
          <svg id="cmEdgesSvg" class="tf7-cm-svg"></svg>
          <div class="tf7-cm-cols">
            ${g}
          </div>
        </div>
        <div id="cmFooter" class="tf7-cm-footer"></div>
      </div>
    `,e.querySelector("#btnCloseConceptMap")?.addEventListener("click",B);let v=e.querySelector("#cmSearchInput");v&&v.addEventListener("input",t=>{i=t.target.value||"";let h=t.target.selectionStart??i.length;w();let L=e.querySelector("#cmSearchInput");if(L){L.focus();try{L.setSelectionRange(h,h)}catch{}}}),e.querySelector("#btnCmFocusActive")?.addEventListener("click",()=>{n&&(s!=="ALL"||i?(s="ALL",i="",d=n,w()):(d=n,u(e),a(e)),requestAnimationFrame(()=>{e.querySelector(`[data-cm-code="${CSS.escape(n)}"]`)?.scrollIntoView({behavior:"smooth",block:"center",inline:"center"})}))}),e.querySelectorAll("[data-cm-strand]").forEach(t=>{t.addEventListener("click",()=>{s=t.getAttribute("data-cm-strand")||"ALL",w()})}),e.querySelectorAll("[data-cm-code]").forEach(t=>{let h=t.getAttribute("data-cm-code");t.addEventListener("click",()=>{d=d===h?null:h,u(e),a(e)}),t.addEventListener("dblclick",()=>{B(),M?.(h)}),t.addEventListener("mouseenter",()=>{c=h,a(e)}),t.addEventListener("mouseleave",()=>{c===h&&(c=null),a(e)})}),u(e),requestAnimationFrame(()=>p(e))}function R(){F&&o&&p(o)}let D=null;function N(e){if(F){if(e.key==="Escape"){e.preventDefault(),e.stopPropagation(),B();return}W(e,o)}}function Q(){let e=l();F||(D=_()),F=!0,d=k?.()||null,c=null,e.style.display="flex",typeof window<"u"&&(window.addEventListener("keydown",N,!0),window.addEventListener("resize",R)),w(),U(e,e.querySelector("#btnCloseConceptMap")),d&&requestAnimationFrame(()=>{e.querySelector(`[data-cm-code="${CSS.escape(d)}"]`)?.scrollIntoView({block:"center",inline:"center"})})}function B(){let e=F;F=!1,typeof window<"u"&&(window.removeEventListener("keydown",N,!0),window.removeEventListener("resize",R)),o&&(o.style.display="none"),e&&Y(D),D=null}return{open:Q,close:B}}export{ie as createCanvasVideoRecorder,re as createConceptMapModal,se as createMultiRunGhostController};
