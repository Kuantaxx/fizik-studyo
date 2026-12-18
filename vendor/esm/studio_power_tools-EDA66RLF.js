function _({getActiveCanvas:D,getSimCode:I,buttonEl:S,onAnnounce:c}){let r=null,h=[],d=0,u=null;function k(g,F=0){if(!S)return;S.setAttribute("aria-pressed",String(g)),S.classList.toggle("active",g),S.classList.toggle("is-recording",g);let v=S.querySelector("span");if(v)if(g){let C=String(Math.floor(F/60)).padStart(2,"0"),l=String(F%60).padStart(2,"0");v.textContent=`● Kaydı durdur (${C}:${l})`}else v.textContent="Video kaydet (WebM)"}function K(){return typeof MediaRecorder>"u"?"":["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(F=>MediaRecorder.isTypeSupported(F))||""}function y(){!r||r.state==="inactive"||(clearInterval(u),u=null,r.stop(),k(!1))}function w(){let g=D?.();if(!g||typeof g.captureStream!="function"||typeof MediaRecorder>"u")return c?.("Bu tarayıcıda doğrudan video kaydı desteklenmiyor."),!1;let F=g.captureStream(30),v=K();h=[];let C=()=>{u&&(clearInterval(u),u=null),F.getTracks().forEach(l=>l.stop()),r=null,h=[],k(!1)};try{try{r=v?new MediaRecorder(F,{mimeType:v}):new MediaRecorder(F)}catch{r=new MediaRecorder(F)}return r.ondataavailable=l=>{l.data&&l.data.size>0&&h.push(l.data)},r.onerror=()=>{C(),c?.("Video kaydı sırasında hata oluştu.")},r.onstop=()=>{u&&(clearInterval(u),u=null);let l=new Blob(h,{type:r?.mimeType||"video/webm"}),A=URL.createObjectURL(l),x=document.createElement("a"),B=String(I?.()||"fizik_deney").replace(/[^a-zA-Z0-9._-]/g,"_");x.href=A,x.download=`${B}_kayit.webm`,x.click(),setTimeout(()=>URL.revokeObjectURL(A),4e3),F.getTracks().forEach(O=>O.stop()),r=null,h=[],k(!1),c?.("Deney videosu WebM olarak indirildi.")},d=Date.now(),r.start(250),k(!0,0),u=setInterval(()=>{let l=Math.floor((Date.now()-d)/1e3);k(!0,l),l>=60&&y()},500),c?.("Video kaydı başlatıldı."),!0}catch{return C(),c?.("Video kaydı başlatılamadı."),!1}}function E(){r&&r.state!=="inactive"?y():w()}return{start:w,stop:y,toggle:E,isRecording:()=>!!(r&&r.state!=="inactive")}}var j=[["FİZ.9.1.1","FİZ.9.2.1"],["FİZ.9.2.1","FİZ.9.2.2"],["FİZ.9.2.2","FİZ.9.2.4"],["FİZ.9.2.4","FİZ.10.1.1"],["FİZ.9.2.6","FİZ.10.1.1"],["FİZ.10.1.1","FİZ.10.1.2"],["FİZ.10.1.2","FİZ.11.1.1"],["FİZ.11.1.1","FİZ.11.1.3"],["FİZ.9.2.3","FİZ.11.1.4"],["FİZ.11.1.4","FİZ.11.1.5"],["FİZ.11.1.5","FİZ.11.1.6"],["FİZ.11.1.6","FİZ.11.1.9"],["FİZ.11.1.9","FİZ.11.1.10"],["FİZ.11.1.5","FİZ.12.1.1"],["FİZ.12.1.1","FİZ.12.1.2"],["FİZ.11.1.4","FİZ.12.1.3"],["FİZ.12.1.3","FİZ.12.1.4"],["FİZ.11.1.9","FİZ.12.1.5"],["FİZ.12.1.5","FİZ.12.1.6"],["FİZ.9.3.1","FİZ.9.3.2"],["FİZ.9.3.2","FİZ.9.3.3"],["FİZ.9.3.2","FİZ.9.3.5"],["FİZ.9.3.5","FİZ.9.3.7"],["FİZ.9.4.1","FİZ.9.4.3"],["FİZ.9.4.3","FİZ.9.4.4"],["FİZ.9.4.1","FİZ.10.2.1"],["FİZ.10.2.1","FİZ.10.2.4"],["FİZ.10.2.4","FİZ.12.2.1"],["FİZ.12.2.1","FİZ.12.2.3"],["FİZ.10.2.4","FİZ.12.2.5"],["FİZ.12.2.5","FİZ.12.2.6"],["FİZ.10.3.1","FİZ.10.3.3"],["FİZ.10.3.3","FİZ.10.3.4"],["FİZ.10.3.4","FİZ.10.3.5"],["FİZ.10.3.3","FİZ.11.2.1"],["FİZ.11.2.1","FİZ.11.2.2"],["FİZ.11.2.4","FİZ.11.2.5"],["FİZ.11.2.5","FİZ.11.2.8"],["FİZ.11.2.8","FİZ.11.2.9"],["FİZ.11.2.10","FİZ.11.2.11"],["FİZ.11.2.11","FİZ.11.2.12"],["FİZ.11.2.12","FİZ.11.2.13"],["FİZ.10.4.1","FİZ.10.4.2"],["FİZ.10.4.2","FİZ.10.4.4"],["FİZ.10.4.4","FİZ.10.4.5"],["FİZ.10.4.5","FİZ.11.3.5"],["FİZ.11.3.2","FİZ.11.3.4"],["FİZ.11.3.5","FİZ.11.3.8"],["FİZ.11.3.5","FİZ.11.3.9"],["FİZ.10.4.5","FİZ.12.3.1"],["FİZ.12.3.1","FİZ.12.3.2"],["FİZ.12.3.2","FİZ.12.3.3"],["FİZ.11.3.8","FİZ.12.3.6"],["FİZ.12.3.5","FİZ.12.3.7"],["FİZ.9.2.5","FİZ.12.4.6"],["FİZ.12.3.5","FİZ.12.4.1"],["FİZ.12.4.1","FİZ.12.4.2"],["FİZ.12.4.2","FİZ.12.4.3"],["FİZ.12.4.6","FİZ.12.4.7"],["FİZ.12.4.7","FİZ.12.4.8"]],V={"Fizik Bilimi ve Kariyer Keşfi":"#6366f1","Kuvvet ve Hareket":"#0ea5e9",Akışkanlar:"#06b6d4",Enerji:"#f59e0b",Elektrik:"#eab308","Elektrik ve Manyetizma":"#ec4899",Dalgalar:"#14b8a6",Optik:"#8b5cf6","Madde ve Doğası":"#10b981"};function U({sims:D,onSelectSim:I,getActiveCode:S}){let c=null,r="ALL",h="",d=null,u=null,k=!1,K=[{id:"ALL",label:"Tümü (9→12)",color:"#0f6b63"},{id:"Kuvvet ve Hareket",label:"Kuvvet ve Hareket",color:"#0ea5e9"},{id:"Enerji",label:"Enerji",color:"#f59e0b"},{id:"Akışkanlar",label:"Akışkanlar",color:"#06b6d4"},{id:"Elektrik",label:"Elektrik & Manyetizma",color:"#ec4899"},{id:"Dalgalar",label:"Dalgalar",color:"#14b8a6"},{id:"Optik",label:"Optik",color:"#8b5cf6"},{id:"Madde ve Doğası",label:"Madde ve Doğası",color:"#10b981"}],y=new Map,w=new Map;for(let[e,a]of j)w.has(e)||w.set(e,[]),w.get(e).push(a),y.has(a)||y.set(a,[]),y.get(a).push(e);let E=new Map;for(let e of D)e.supplementary||E.set(e.code,e);function g(e){if(r!=="ALL"){if(r==="Elektrik"){if(e.theme!=="Elektrik"&&e.theme!=="Elektrik ve Manyetizma")return!1}else if(e.theme!==r)return!1}if(h.trim()){let a=h.trim().toLocaleLowerCase("tr-TR");if(!`${e.code} ${e.title} ${e.theme||""}`.toLocaleLowerCase("tr-TR").includes(a))return!1}return!0}function F(){return c||(c=document.createElement("div"),c.id="conceptMapModal",c.className="tf7-cm-backdrop",c.setAttribute("role","dialog"),c.setAttribute("aria-modal","true"),c.setAttribute("aria-label","9-12 TYMM Etkileşimli Kavram Haritası"),c.addEventListener("click",e=>{e.target===c&&T()}),document.body.appendChild(c),c)}function v(e){let a=u||d||null,i=new Set(a?y.get(a)||[]:[]),L=new Set(a?w.get(a)||[]:[]);e.querySelectorAll("[data-cm-code]").forEach(n=>{let b=n.getAttribute("data-cm-code"),s=n.querySelector(".tf7-cm-rel-badge");if(n.classList.remove("is-focused","is-prereq","is-next","is-dimmed"),!a){s&&(s.textContent="",s.hidden=!0);return}b===a?(n.classList.add("is-focused"),s&&(s.textContent=d===b?"Seçili":"İnceleniyor",s.dataset.rel="focus",s.hidden=!1)):i.has(b)?(n.classList.add("is-prereq"),s&&(s.textContent="Önkoşul",s.dataset.rel="prereq",s.hidden=!1)):L.has(b)?(n.classList.add("is-next"),s&&(s.textContent="Sonraki",s.dataset.rel="next",s.hidden=!1)):(n.classList.add("is-dimmed"),s&&(s.textContent="",s.hidden=!0))}),e.querySelectorAll("#cmEdgesSvg path").forEach(n=>{let b=n.getAttribute("data-edge-from"),s=n.getAttribute("data-edge-to");if(!a){n.setAttribute("stroke","var(--tf7-seam-strong)"),n.setAttribute("stroke-opacity","0.45"),n.setAttribute("stroke-width","1.4"),n.setAttribute("marker-end","url(#cmArrowBase)");return}s===a?(n.setAttribute("stroke","#f59e0b"),n.setAttribute("stroke-opacity","1"),n.setAttribute("stroke-width","2.6"),n.setAttribute("marker-end","url(#cmArrowIn)")):b===a?(n.setAttribute("stroke","#0ea5e9"),n.setAttribute("stroke-opacity","1"),n.setAttribute("stroke-width","2.6"),n.setAttribute("marker-end","url(#cmArrowOut)")):(n.setAttribute("stroke","var(--tf7-seam-strong)"),n.setAttribute("stroke-opacity","0.1"),n.setAttribute("stroke-width","1.1"),n.setAttribute("marker-end","none"))})}function C(e){let a=e.querySelector("#cmEdgesSvg"),i=e.querySelector("#cmBoard");if(!a||!i)return;let L=i.getBoundingClientRect(),n=Math.max(1,i.scrollWidth),b=Math.max(1,i.scrollHeight);a.setAttribute("width",String(n)),a.setAttribute("height",String(b)),a.setAttribute("viewBox",`0 0 ${n} ${b}`);let s=`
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
    `;a.innerHTML=s;let f=new Map;i.querySelectorAll("[data-cm-code]").forEach(m=>{let t=m.getBoundingClientRect();f.set(m.getAttribute("data-cm-code"),{left:t.left-L.left+i.scrollLeft,right:t.right-L.left+i.scrollLeft,cy:t.top-L.top+i.scrollTop+t.height*.5})});for(let[m,t]of j){let o=f.get(m),Z=f.get(t);if(!o||!Z)continue;let p=Math.abs(o.left-Z.left)<20,H=p?o.right-6:o.right,R=o.cy,M=p?Z.right-6:Z.left-3,$=Z.cy,z=p?38:Math.max(28,Math.abs(M-H)*.45),W=H+z,Y=p?M+z:M-z,q=document.createElementNS("http://www.w3.org/2000/svg","path");q.setAttribute("d",`M ${H} ${R} C ${W} ${R}, ${Y} ${$}, ${M} ${$}`),q.setAttribute("fill","none"),q.setAttribute("stroke-linecap","round"),q.setAttribute("data-edge-from",m),q.setAttribute("data-edge-to",t),a.appendChild(q)}v(e)}function l(e){let a=e.querySelector("#cmFooter");if(!a)return;let i=d?E.get(d):null;if(!i){a.innerHTML=`
        <div class="tf7-cm-legend">
          <span class="tf7-cm-leg-item"><i class="tf7-cm-leg-dot is-in"></i> Önkoşul (önceki kazanım)</span>
          <span class="tf7-cm-leg-item"><i class="tf7-cm-leg-dot is-focus"></i> Seçili / Açık deney</span>
          <span class="tf7-cm-leg-item"><i class="tf7-cm-leg-dot is-out"></i> Sonraki konu (devamı)</span>
        </div>
        <div class="tf7-cm-tip">Bir karta tıklayarak bağlantı zincirini sabitleyin, çift tıklayarak deneyi açın.</div>
      `;return}let L=(y.get(i.code)||[]).map(f=>E.get(f)).filter(Boolean),n=(w.get(i.code)||[]).map(f=>E.get(f)).filter(Boolean),b=V[i.theme]||"#0f6b63",s=(f,m)=>f.length?f.map(t=>`
        <button type="button" class="tf7-cm-link-chip" data-cm-jump="${escapeHTML(t.code)}" title="${escapeHTML(t.title)}">
          <span class="tf7-cm-link-code">${escapeHTML(t.code)}</span>
          <span class="tf7-cm-link-name">${formatMathHTML(t.title)}</span>
        </button>
      `).join(""):`<span class="tf7-cm-none">${m==="in"?"Temel kazanım":"Son aşama"}</span>`;a.innerHTML=`
      <div class="tf7-cm-detail-main">
        <div class="tf7-cm-detail-info">
          <div class="tf7-cm-detail-badges">
            <span class="tf7-cm-detail-code">${escapeHTML(i.code)}</span>
            <span class="tf7-cm-detail-theme" style="--node-accent:${b};">${formatMathHTML(i.theme||"")}</span>
            <span class="tf7-cm-detail-grade">${i.grade}. Sınıf</span>
          </div>
          <div class="tf7-cm-detail-title">${formatMathHTML(i.title)}</div>
        </div>
        <div class="tf7-cm-detail-chains">
          <div class="tf7-cm-chain-group">
            <span class="tf7-cm-chain-lbl">← Önkoşul</span>
            <div class="tf7-cm-chain-chips">${s(L,"in")}</div>
          </div>
          <div class="tf7-cm-chain-group">
            <span class="tf7-cm-chain-lbl">Sonraki →</span>
            <div class="tf7-cm-chain-chips">${s(n,"out")}</div>
          </div>
        </div>
      </div>
      <div class="tf7-cm-detail-actions">
        <button type="button" class="tf7-cm-btn-ghost" id="btnCmClearSel">Seçimi kaldır</button>
        <button type="button" class="tf7-cm-btn-primary" id="btnCmOpenSelected">Deneyi Aç →</button>
      </div>
    `,a.querySelector("#btnCmClearSel")?.addEventListener("click",()=>{d=null,l(e),v(e)}),a.querySelector("#btnCmOpenSelected")?.addEventListener("click",()=>{let f=i.code;T(),I?.(f)}),a.querySelectorAll("[data-cm-jump]").forEach(f=>{f.addEventListener("click",()=>{let m=f.getAttribute("data-cm-jump");if(!m)return;let t=e.querySelector(`[data-cm-code="${CSS.escape(m)}"]`);if(!t&&r!=="ALL"){r="ALL",d=m,A();return}d=m,l(e),v(e),t?.scrollIntoView({behavior:"smooth",block:"center",inline:"center"})})})}function A(){let e=F(),a=S?.()||"",i=D.filter(t=>!t.supplementary&&g(t)),L=new Set(i.map(t=>t.code)),n=j.filter(([t,o])=>L.has(t)&&L.has(o)).length,b=[9,10,11,12],s=K.map(t=>`
      <button type="button" class="tf7-cm-pill${r===t.id?" active":""}" data-cm-strand="${t.id}">
        <span class="tf7-cm-pill-dot" style="background:${t.color};"></span>
        <span>${escapeHTML(t.label)}</span>
      </button>
    `).join(""),f=b.map(t=>{let o=i.filter(p=>p.grade===t),Z=o.map(p=>{let H=V[p.theme]||"#0ea5e9",R=p.code===a,M=(y.get(p.code)||[]).length,$=(w.get(p.code)||[]).length,z=M||$?`<span class="tf7-cm-conn" title="${M} önkoşul, ${$} sonraki konu">${M?`←${M}`:""}${M&&$?" ":""}${$?`${$}→`:""}</span>`:"";return`
          <button type="button" class="tf7-cm-node${R?" is-current":""}" data-cm-code="${escapeHTML(p.code)}" style="--node-accent:${H};">
            <div class="tf7-cm-node-top">
              <span class="tf7-cm-node-code">
                <span class="tf7-cm-dot" style="background:${H};"></span>
                <span>${escapeHTML(p.code)}</span>
              </span>
              <span class="tf7-cm-node-badges">
                ${R?'<span class="tf7-cm-cur-badge">Açık</span>':""}
                <span class="tf7-cm-rel-badge" hidden></span>
              </span>
            </div>
            <div class="tf7-cm-node-title">${formatMathHTML(p.title)}</div>
            <div class="tf7-cm-node-foot">
              <span class="tf7-cm-node-theme">${formatMathHTML(p.theme||"")}</span>
              ${z}
            </div>
          </button>
        `}).join("");return`
        <div class="tf7-cm-col">
          <div class="tf7-cm-col-head">
            <span class="tf7-cm-col-title">
              <span class="tf7-cm-grade-num">${t}.</span>
              <span>Sınıf TYMM</span>
            </span>
            <span class="tf7-cm-col-count">${o.length}</span>
          </div>
          <div class="tf7-cm-col-list">
            ${Z||'<div class="tf7-cm-empty">Eşleşen deney bulunamadı</div>'}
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
            <span class="tf7-cm-stats">${i.length} deney · ${n} bağlantı</span>
            ${a?'<button type="button" id="btnCmFocusActive" class="tf7-cm-focus-btn" title="Şu an açık olan deneye odaklan">Aktif Deney</button>':""}
            <button type="button" id="btnCloseConceptMap" class="tf7-cm-close" aria-label="Kavram Haritasını Kapat">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>
        <div class="tf7-cm-toolbar">
          <div class="tf7-cm-search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="search" id="cmSearchInput" class="tf7-cm-search" placeholder="Deney veya kod ara (ör. FİZ.10, atış, devre)…" value="${escapeHTML(h)}" aria-label="Kavram haritasında deney ara" />
          </div>
          <div class="tf7-cm-strands">
            ${s}
          </div>
        </div>
        <div id="cmBoard" class="tf7-cm-board">
          <svg id="cmEdgesSvg" class="tf7-cm-svg"></svg>
          <div class="tf7-cm-cols">
            ${f}
          </div>
        </div>
        <div id="cmFooter" class="tf7-cm-footer"></div>
      </div>
    `,e.querySelector("#btnCloseConceptMap")?.addEventListener("click",T);let m=e.querySelector("#cmSearchInput");m&&m.addEventListener("input",t=>{h=t.target.value||"";let o=t.target.selectionStart??h.length;A();let Z=e.querySelector("#cmSearchInput");if(Z){Z.focus();try{Z.setSelectionRange(o,o)}catch{}}}),e.querySelector("#btnCmFocusActive")?.addEventListener("click",()=>{a&&(r!=="ALL"||h?(r="ALL",h="",d=a,A()):(d=a,l(e),v(e)),requestAnimationFrame(()=>{e.querySelector(`[data-cm-code="${CSS.escape(a)}"]`)?.scrollIntoView({behavior:"smooth",block:"center",inline:"center"})}))}),e.querySelectorAll("[data-cm-strand]").forEach(t=>{t.addEventListener("click",()=>{r=t.getAttribute("data-cm-strand")||"ALL",A()})}),e.querySelectorAll("[data-cm-code]").forEach(t=>{let o=t.getAttribute("data-cm-code");t.addEventListener("click",()=>{d=d===o?null:o,l(e),v(e)}),t.addEventListener("dblclick",()=>{T(),I?.(o)}),t.addEventListener("mouseenter",()=>{u=o,v(e)}),t.addEventListener("mouseleave",()=>{u===o&&(u=null),v(e)})}),l(e),requestAnimationFrame(()=>C(e))}function x(){k&&c&&C(c)}let B=null;function O(e){if(k){if(e.key==="Escape"){e.preventDefault(),e.stopPropagation(),T();return}trapDialogTabKey(e,c)}}function N(){let e=F();k||(B=captureFocusOpener()),k=!0,d=S?.()||null,u=null,e.style.display="flex",typeof window<"u"&&(window.addEventListener("keydown",O,!0),window.addEventListener("resize",x)),A(),focusDialogInitial(e,e.querySelector("#btnCloseConceptMap")),d&&requestAnimationFrame(()=>{e.querySelector(`[data-cm-code="${CSS.escape(d)}"]`)?.scrollIntoView({block:"center",inline:"center"})})}function T(){let e=k;k=!1,typeof window<"u"&&(window.removeEventListener("keydown",O,!0),window.removeEventListener("resize",x)),c&&(c.style.display="none"),e&&restoreFocusOpener(B),B=null}return{open:N,close:T}}export{_ as createCanvasVideoRecorder,U as createConceptMapModal};
