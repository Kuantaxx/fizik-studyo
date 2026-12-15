var re={tr:["fiz-10-1-1","fiz-10-1-2","fiz-10-1-3-fren","fiz-10-2-1","fiz-10-2-2","fiz-10-2-3","fiz-10-2-4","fiz-10-2-5","fiz-10-3-1","fiz-10-3-2","fiz-10-3-3-direnc","fiz-10-3-3","fiz-10-3-4-lamba","fiz-10-3-4-olcum","fiz-10-3-4","fiz-10-3-5","fiz-10-3-6","fiz-10-3-7","fiz-10-4-1","fiz-10-4-2","fiz-10-4-3","fiz-10-4-4-girisim","fiz-10-4-4-ortam","fiz-10-4-4","fiz-10-4-5","fiz-10-4-6-ses","fiz-10-4-6","fiz-10-4-7","fiz-11-1-1-vakum","fiz-11-1-1","fiz-11-1-10","fiz-11-1-11-konik","fiz-11-1-11-silindir","fiz-11-1-11-yatay","fiz-11-1-2-dusey","fiz-11-1-2","fiz-11-1-3-egik","fiz-11-1-3","fiz-11-1-4","fiz-11-1-5-asansor","fiz-11-1-5","fiz-11-1-6","fiz-11-1-8","fiz-11-1-9","fiz-11-2-1","fiz-11-2-10","fiz-11-2-11-ray","fiz-11-2-11","fiz-11-2-12","fiz-11-2-13-iletim","fiz-11-2-13","fiz-11-2-2","fiz-11-2-3","fiz-11-2-4","fiz-11-2-5","fiz-11-2-6","fiz-11-2-7","fiz-11-2-8-paralel","fiz-11-2-8","fiz-11-2-9","fiz-11-3-1","fiz-11-3-10-goz","fiz-11-3-2","fiz-11-3-4","fiz-11-3-5","fiz-11-3-6","fiz-11-3-7","fiz-11-3-8","fiz-11-3-9","fiz-12-1-1","fiz-12-1-2","fiz-12-1-3","fiz-12-1-4","fiz-12-1-5","fiz-12-1-6","fiz-12-2-1","fiz-12-2-3","fiz-12-2-4","fiz-12-2-5","fiz-12-2-6","fiz-12-3-1","fiz-12-3-2","fiz-12-3-3","fiz-12-3-4","fiz-12-3-5","fiz-12-3-6","fiz-12-3-7","fiz-12-4-1","fiz-12-4-2","fiz-12-4-3","fiz-12-4-4","fiz-12-4-5","fiz-12-4-6","fiz-12-4-7","fiz-12-4-8-radyoaktivite","fiz-12-4-8","fiz-9-1-1-yontem","fiz-9-1-1","fiz-9-1-2","fiz-9-1-3","fiz-9-1-4","fiz-9-2-1","fiz-9-2-2","fiz-9-2-3","fiz-9-2-4","fiz-9-2-5","fiz-9-2-6","fiz-9-2-7","fiz-9-3-1","fiz-9-3-2-uboru","fiz-9-3-2","fiz-9-3-3","fiz-9-3-4-manometre","fiz-9-3-4","fiz-9-3-5-tasirma","fiz-9-3-5","fiz-9-3-6","fiz-9-3-7-kanat","fiz-9-3-7","fiz-9-4-1","fiz-9-4-2","fiz-9-4-3","fiz-9-4-4-buzsu","fiz-9-4-4","fiz-9-4-5","fiz-9-4-6"],"tr-ahmet":["fiz-10-1-1","fiz-10-1-2","fiz-10-1-3-fren","fiz-10-2-1","fiz-10-2-2","fiz-10-2-3","fiz-10-2-4","fiz-10-2-5","fiz-10-3-1","fiz-10-3-2","fiz-10-3-3-direnc","fiz-10-3-3","fiz-10-3-4-lamba","fiz-10-3-4-olcum","fiz-10-3-4","fiz-10-3-5","fiz-10-3-6","fiz-10-3-7","fiz-10-4-1","fiz-10-4-2","fiz-10-4-3","fiz-10-4-4-girisim","fiz-10-4-4-ortam","fiz-10-4-4","fiz-10-4-5","fiz-10-4-6-ses","fiz-10-4-6","fiz-10-4-7","fiz-11-1-1-vakum","fiz-11-1-1","fiz-11-1-10","fiz-11-1-11-konik","fiz-11-1-11-silindir","fiz-11-1-11-yatay","fiz-11-1-2-dusey","fiz-11-1-2","fiz-11-1-3-egik","fiz-11-1-3","fiz-11-1-4","fiz-11-1-5-asansor","fiz-11-1-5","fiz-11-1-6","fiz-11-1-8","fiz-11-1-9","fiz-11-2-1","fiz-11-2-10","fiz-11-2-11-ray","fiz-11-2-11","fiz-11-2-12","fiz-11-2-13-iletim","fiz-11-2-13","fiz-11-2-2","fiz-11-2-3","fiz-11-2-4","fiz-11-2-5","fiz-11-2-6","fiz-11-2-7","fiz-11-2-8-paralel","fiz-11-2-8","fiz-11-2-9","fiz-11-3-1","fiz-11-3-10-goz","fiz-11-3-2","fiz-11-3-4","fiz-11-3-5","fiz-11-3-6","fiz-11-3-7","fiz-11-3-8","fiz-11-3-9","fiz-12-1-1","fiz-12-1-2","fiz-12-1-3","fiz-12-1-4","fiz-12-1-5","fiz-12-1-6","fiz-12-2-1","fiz-12-2-3","fiz-12-2-4","fiz-12-2-5","fiz-12-2-6","fiz-12-3-1","fiz-12-3-2","fiz-12-3-3","fiz-12-3-4","fiz-12-3-5","fiz-12-3-6","fiz-12-3-7","fiz-12-4-1","fiz-12-4-2","fiz-12-4-3","fiz-12-4-4","fiz-12-4-5","fiz-12-4-6","fiz-12-4-7","fiz-12-4-8-radyoaktivite","fiz-12-4-8","fiz-9-1-1-yontem","fiz-9-1-1","fiz-9-1-2","fiz-9-1-3","fiz-9-1-4","fiz-9-2-1","fiz-9-2-2","fiz-9-2-3","fiz-9-2-4","fiz-9-2-5","fiz-9-2-6","fiz-9-2-7","fiz-9-3-1","fiz-9-3-2-uboru","fiz-9-3-2","fiz-9-3-3","fiz-9-3-4-manometre","fiz-9-3-4","fiz-9-3-5-tasirma","fiz-9-3-5","fiz-9-3-6","fiz-9-3-7-kanat","fiz-9-3-7","fiz-9-4-1","fiz-9-4-2","fiz-9-4-3","fiz-9-4-4-buzsu","fiz-9-4-4","fiz-9-4-5","fiz-9-4-6"]};var ae="tf7-narrator-styles",be=[.85,1,1.15];function ne(t){try{let e=typeof import.meta<"u"&&import.meta?.url?import.meta.url:"";if(e)return new URL(`../../assets/audio/${t}/`,e);let s=typeof document<"u"&&document.baseURI||typeof window<"u"&&window.location?.href||"http://localhost/";return new URL(`assets/audio/${t}/`,s)}catch{return null}}var ye={"neural:tr-TR-EmelNeural":ne("tr"),"neural:tr-TR-AhmetNeural":ne("tr-ahmet")};function he(t){return String(t||"").replace(/İ/g,"i").replace(/I/g,"i").replace(/ı/g,"i").replace(/Ş/g,"s").replace(/ş/g,"s").replace(/Ğ/g,"g").replace(/ğ/g,"g").replace(/Ü/g,"u").replace(/ü/g,"u").replace(/Ö/g,"o").replace(/ö/g,"o").replace(/Ç/g,"c").replace(/ç/g,"c").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}var oe={1:"birinci",2:"ikinci",3:"üçüncü",4:"dördüncü",5:"beşinci",6:"altıncı",7:"yedinci",8:"sekizinci",9:"dokuzuncu",10:"onuncu",11:"on birinci",12:"on ikinci",13:"on üçüncü",14:"on dördüncü",15:"on beşinci",16:"on altıncı",17:"on yedinci",18:"on sekizinci",19:"on dokuzuncu",20:"yirminci"};function H(t){let e=Number(t);return oe[e]?oe[e]:`${e}.`}function ke(t){return t?t.charAt(0).toLocaleUpperCase("tr-TR")+t.slice(1):""}function le(t){return String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function ve(t){if(!t)return-1;let e=String(t.lang||"").toLowerCase().replace("_","-"),s=String(t.name||""),p=s.toLowerCase(),u=e==="tr"||e.startsWith("tr-"),c=/türkçe|turkish|\bemel\b|\bahmet\b|\byelda\b|\bcem\b/i.test(s);if(!u&&!c)return-1;let i=20,z="Standart";return/emel\s+online.*natural|ahmet\s+online.*natural/i.test(s)||/microsoft|edge/i.test(s)&&/natural|online/i.test(s)||/\bnatural\b/i.test(s)&&/\bonline\b/i.test(s)?(i=100,/emel/i.test(s)?i+=6:/ahmet/i.test(s)&&(i+=4),z="Doğal Neural"):/\bnatural\b|\bonline\b/i.test(s)?(i=100,z="Doğal Online"):/google\s*türkçe|google\s*turkish|wavenet|\bneural\b/i.test(s)?(i=80,/wavenet|neural/i.test(s)&&(i+=6),z="Google Doğal"):/\byelda\b|\bcem\b/i.test(s)?(i=60,/premium/i.test(s)?i+=14:/enhanced|gelişmiş/i.test(s)&&(i+=10),/yelda/i.test(s)&&(i+=2),z=/premium|enhanced|gelişmiş/i.test(s)?"Gelişmiş":"Sistem"):(i=20,e==="tr-tr"&&(i+=5),p.includes("compact")&&(i-=4),z="Standart"),{score:i,tier:z}}function fe(t){let e=Array.isArray(t)?t:typeof globalThis.speechSynthesis<"u"&&typeof globalThis.speechSynthesis.getVoices=="function"?globalThis.speechSynthesis.getVoices():[],s=[];for(let p of e){let u=ve(p);u&&typeof u=="object"&&u.score>=0&&s.push({voice:p,score:u.score,tier:u.tier})}return s.sort((p,u)=>u.score-p.score||String(p.voice.name).localeCompare(String(u.voice.name),"tr")),s}function Ee(t){let e=fe(t);return e.length?e[0].voice:null}function M(t){if(t==null)return"";let e=String(t);return e=e.replace(/F[İI]Z\.(\d+)\.(\d+)\.(\d+)/gi,(s,p,u,c)=>{let i=ke(H(p)),z=H(u),g=H(c);return`${i} sınıf, ${z} ünite, ${g} kazanım`}),e=e.replace(/[×x]\s*10\^/gi," çarpı on üzeri "),e=e.replace(/\b10\^/g,"on üzeri "),e=e.replace(/\bkg\s*\/\s*m[³3^]\b/gi,"kilogram bölü metreküp"),e=e.replace(/kg\/m³/gi,"kilogram bölü metreküp"),e=e.replace(/kg\/m\^3/gi,"kilogram bölü metreküp"),e=e.replace(/m\/s²/gi,"metre bölü saniye kare"),e=e.replace(/m\/s\^2/gi,"metre bölü saniye kare"),e=e.replace(/\bm\/s\b/gi,"metre bölü saniye"),e=e.replace(/\bkm\/sa\b/gi,"kilometre bölü saat"),e=e.replace(/W\/m²/gi,"watt bölü metrekare"),e=e.replace(/\bN\/m\b/g,"newton bölü metre"),e=e.replace(/°C/g," santigrat derece"),e=e.replace(/[μµ]T\b/g," mikrotesla "),e=e.replace(/[μµ]N\b/g," mikronewton "),e=e.replace(/[μµ]A\b/g," mikroamper "),e=e.replace(/[μµ]C\b/g," mikrokulon "),e=e.replace(/[μµ]F\b/g," mikrofarad "),e=e.replace(/[μµ]V\b/g," mikrovolt "),e=e.replace(/[μµ]W\b/g," mikrowatt "),e=e.replace(/[μµ]m\b/g," mikrometre "),e=e.replace(/[μµ]s\b/g," mikrosaniye "),e=e.replace(/Ω/g," ohm "),e=e.replace(/Δ/g,"delta "),e=e.replace(/λ/g," lambda "),e=e.replace(/[μµ]/g," mü "),e=e.replace(/θ/g," teta "),e=e.replace(/π/g," pi "),e=e.replace(/√/g,"karekök "),e=e.replace(/·/g," çarpı "),e=e.replace(/≤/g," küçük eşit "),e=e.replace(/≥/g," büyük eşit "),e=e.replace(/≈/g," yaklaşık "),e=e.replace(/%(\d+(?:[.,]\d+)?)/g,"yüzde $1"),e=e.replace(/(\d+(?:[.,]\d+)?)\s*%/g,"yüzde $1"),e=e.replace(/²/g," kare"),e=e.replace(/³/g," küp"),e=e.replace(/°/g," derece"),e=e.replace(/:\s*[–—](?=\s|$|[.,;])/g,": ölçüm yok"),e=e.replace(/[•|]/g,", "),e=e.replace(/\s*[–—]\s*/g,", "),e=e.replace(/^,\s*/,""),e=e.replace(/\s+/g," ").trim(),e}function se(t,e=190){let s=[],p=t.trim();for(;p.length>e;){let u=p.slice(0,e+1),c=0,i=0,z=0;for(let k of u.matchAll(/\s+/g)){let x=k.index;/\d/.test(u[x-1])||(z=x,/[.!?]/.test(u[x-1])&&(c=x),/[,;:]/.test(u[x-1])&&(i=x))}let g=c||i||z||u.lastIndexOf(" ");g<=0&&(g=e),/[\uD800-\uDBFF]/.test(p[g-1])&&g--,s.push(p.slice(0,g)),p=p.slice(g).trimStart()}return p&&s.push(p),s}function xe(t){let e={"FİZ.11.1.9-konik":"FİZ.11.1.11-konik","FİZ.11.1.9-silindir":"FİZ.11.1.11-silindir","FİZ.11.1.10-yatay":"FİZ.11.1.11-yatay"}[t];return he(e||t)}function Se(t){if(!t)return"Şu anda aktif bir fizik deneyi seçili değil.";let e=[];t.code&&e.push(`${t.code}.`),t.title&&e.push(`${t.title}.`);let s=t.desc||t.purpose||t.outcome||t.summary;s&&e.push(s),t.context&&e.push(t.context),t.formula&&e.push(`Temel bağıntı: ${t.formula}.`);let u=(Array.isArray(t.guide)?t.guide:Array.isArray(t.instructions)?t.instructions:Array.isArray(t.steps)?t.steps:[]).filter(Boolean);return u.length&&e.push(`Deney adımları: ${u.join(" ")}`),e.join(" ")}function we(){if(typeof document>"u"||document.getElementById(ae))return;let t=document.createElement("style");t.id=ae,t.textContent=`
    #tf7NarratorBar {
      position: fixed !important;
      left: calc((100vw - var(--inspector-w, 340px)) * 0.5) !important;
      top: calc(var(--live-header-height, var(--topbar-h, 52px)) + 8px) !important;
      bottom: auto !important;
      transform: translateX(-50%) !important;
      z-index: 1180 !important;
      display: none;
      flex-direction: column;
      gap: 8px;
      width: min(560px, calc(100vw - var(--inspector-w, 340px) - 84px));
      max-width: min(560px, calc(100vw - var(--inspector-w, 340px) - 84px));
      padding: 10px 14px;
      border-radius: var(--tf7-r, 6px);
      background: var(--tf7-panel, #1B1F25);
      border: 1px solid var(--tf7-seam-strong, rgba(148, 163, 184, 0.38));
      border-top: 3px solid var(--tf7-orange, #0F6B63);
      box-shadow: var(--tf7-elev-lg, 0 14px 36px rgba(2, 6, 23, 0.36));
      color: var(--tf7-ink, #f4f4f5);
      font-family: var(--tf7-sans, inherit);
      font-size: 12.5px;
      pointer-events: auto;
    }
    body.inspector-closed #tf7NarratorBar {
      left: 50% !important;
      width: min(560px, calc(100vw - 24px));
      max-width: calc(100vw - 24px);
    }
    @media (max-width: 900px) {
      #tf7NarratorBar {
        left: 50% !important;
        width: min(560px, calc(100vw - 24px));
        max-width: calc(100vw - 24px);
      }
    }
    .tf7-nar-caption {
      font-size: 12px;
      line-height: 1.4;
      color: var(--tf7-ink2, #cbd5e1);
      background: var(--tf7-panel2, rgba(30, 41, 59, 0.6));
      border: 1px solid var(--tf7-seam, rgba(148, 163, 184, 0.22));
      border-radius: var(--tf7-r, 4px);
      padding: 6px 9px;
      max-height: 54px;
      overflow-y: auto;
    }
    #tf7NarratorBar.is-open {
      display: flex;
    }
    .tf7-nar-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .tf7-nar-head {
      justify-content: space-between;
      border-bottom: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.2));
      padding-bottom: 6px;
    }
    .tf7-nar-brand {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-weight: 600;
      letter-spacing: 0.01em;
    }
    .tf7-nar-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--text-muted, #94a3b8);
      transition: background 0.2s ease, box-shadow 0.2s ease;
    }
    #tf7NarratorBar.is-speaking .tf7-nar-dot {
      background: var(--accent, #2dd4bf);
      box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent, #2dd4bf) 26%, transparent);
    }
    #tf7NarratorBar.is-paused .tf7-nar-dot {
      background: #f59e0b;
      box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.22);
    }
    .tf7-nar-status {
      font-size: 11.5px;
      color: var(--text-muted, #a1a1aa);
      margin-left: 4px;
      font-weight: 500;
    }
    .tf7-nar-btn {
      appearance: none;
      border: 1px solid var(--tf7-seam-strong, rgba(148, 163, 184, 0.28));
      background: var(--tf7-panel2, #22242b);
      color: var(--tf7-ink, #f4f4f5);
      border-radius: var(--tf7-r, 4px);
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: border-color 0.15s ease, background 0.15s ease, transform 0.12s ease;
    }
    .tf7-nar-btn:hover {
      background: var(--tf7-hover, #2d333d);
      border-color: var(--tf7-orange, #0F6B63);
    }
    .tf7-nar-btn:active {
      transform: translateY(1px);
    }
    .tf7-nar-btn.primary {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #ffffff;
    }
    .tf7-nar-btn.is-active {
      border-color: var(--tf7-orange, #0F6B63);
      color: var(--tf7-orange, #0F6B63);
    }
    .tf7-nar-btn.icon-close {
      padding: 4px 8px;
      font-size: 15px;
      line-height: 1;
    }
    .tf7-nar-rates {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--tf7-seam-strong, rgba(148, 163, 184, 0.26));
      border-radius: var(--tf7-r, 4px);
      overflow: hidden;
      background: var(--tf7-panel2, #22242b);
    }
    .tf7-nar-rate {
      appearance: none;
      border: 0;
      background: transparent;
      color: var(--tf7-mut, #a1a1aa);
      padding: 5px 8px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .tf7-nar-rate.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
    }
    .tf7-nar-select {
      flex: 1 1 180px;
      min-width: 150px;
      max-width: 260px;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.28));
      background: var(--bg-elevated, #22242b);
      color: var(--text-primary, #f4f4f5);
      border-radius: 9px;
      padding: 5px 8px;
      font-size: 11.5px;
      outline: none;
    }
    .tf7-nar-select:focus {
      border-color: var(--accent, #2dd4bf);
    }
  `,document.head.appendChild(t)}function Re({stageRoot:t,getActiveSim:e,getSimState:s,onAnnounce:p,onStateChange:u}={}){let c=typeof globalThis<"u"?globalThis.speechSynthesis:null,i=null,z=!1,g=1,k=[],x="",b=!1,y=!1,$=[],v=0,q=null,N=null,E=null,I=null,T="neural:tr-TR-EmelNeural",C=null,j=!1,O=null;async function ce(){return j?C:O||(typeof fetch!="function"?(j=!0,null):(O=(async()=>{let r=typeof window<"u"?window.location:null,n=r?.protocol==="file:",o=r?.hostname==="127.0.0.1"||r?.hostname==="localhost",l=[];n||l.push({health:"/api/tts/health",tts:"/api/tts",sameOrigin:!0}),o&&l.push({health:"http://127.0.0.1:8787/health",tts:"http://127.0.0.1:8787/tts",sameOrigin:!1});for(let d of l){let a=typeof AbortController<"u"?new AbortController:null,f=setTimeout(()=>a?.abort(),900);try{let m=await fetch(d.health,{signal:a?.signal});if(clearTimeout(f),!m.ok)continue;let w=String(m.headers?.get("content-type")||"").toLowerCase();if(w.includes("text/html")||!w.includes("application/json")&&!w.startsWith("audio/"))continue;if(w.includes("application/json")){let A=await m.json().catch(()=>null);if(!A||A.ok===!1)continue}C=d.tts;break}catch{clearTimeout(f)}}return j=!0,O=null,C})(),O))}function D(r){if(!i)return;let n=i.querySelector("[data-nar-caption]");n&&(n.textContent=r||"“Deneyi Anlat” veya “Ölçümleri Oku” düğmesine basarak dinleyebilirsiniz.")}function G(){I?.()}function S(r){typeof p=="function"&&p(r)}function B(){if(!c||typeof c.getVoices!="function"){k=[],P();return}k=fe(c.getVoices()),k.some(n=>n.voice.voiceURI===x)||(x=k.length?k[0].voice.voiceURI:""),P()}function ue(){return k.length?(k.find(n=>n.voice.voiceURI===x)||k[0]).voice:null}function h(r){if(!i)return;let n=i.querySelector("[data-nar-status]");n&&(n.textContent=r),i.classList.toggle("is-speaking",b&&!y),i.classList.toggle("is-paused",b&&y);let o=i.querySelector("[data-nar-pause]");o&&(o.textContent=y?"Devam":"Duraklat",o.disabled=!b)}function P(){if(!i)return;let r=i.querySelector("[data-nar-voice]");if(!r)return;let n=[{value:"neural:tr-TR-EmelNeural",label:"Emel (Kadın)"},{value:"neural:tr-TR-AhmetNeural",label:"Ahmet (Erkek)"}],o=k.map(a=>({value:`sys:${a.voice.voiceURI}`,label:`Sistem · ${a.voice.name} (${a.tier})`})),l=[...n,...o],d=T||"neural:tr-TR-EmelNeural";r.innerHTML=l.map(a=>{let f=a.value===d?" selected":"";return`<option value="${le(a.value)}"${f}>${le(a.label)}</option>`}).join("")}function L(r=!1){if(v+=1,N&&(clearTimeout(N),N=null),G(),$=[],q=null,b=!1,y=!1,c&&typeof c.cancel=="function")try{c.cancel()}catch{}h("Hazır"),r||(D("Sesli rehber durduruldu."),S("Sesli rehber durduruldu."))}function K(r,n,o,l,d){return new Promise(a=>{if(n!==v||typeof Audio>"u"){a(!1);return}G();let f=new Audio;f.preload="auto",f.src=r,f.playbackRate=g,E=f;let m=()=>n===v&&E===f,w=setTimeout(R,14e3),A=()=>{clearTimeout(w),f.onplaying=f.onended=f.onerror=null,E===f&&(E=null,I=null),f.pause(),f.removeAttribute?.("src"),a(!1)};I=A;function R(){m()&&(A(),b=y=!1,h("Ses yüklenemedi"))}let _=()=>{m()&&(clearTimeout(w),b=!0,y=!1,h(l),D(o),a(!0))};f.onplaying=_,f.onended=()=>{if(m()){if(A(),d){d();return}b=y=!1,h("Tamamlandı")}},f.onerror=R;try{f.play()?.then(_,R)}catch{R()}})}async function Y(r,n){let o=C||await ce();if(!o||n!==v)return!1;let l=T.slice(7),d=l.includes("Ahmet")?"Ahmet":"Emel",a=se(r,650);async function f(m){if(n!==v)return!1;let w=`?voice=${encodeURIComponent(l)}&text=${encodeURIComponent(a[m])}`,A=m+1<a.length?()=>f(m+1):null,R=await K(o+w,n,a[m],d,A);return n!==v?!1:!R&&m>0?U(a.slice(m).join(" "),"Tarayıcı Sesi"):R}return a.length>0&&f(0)}function F(r,n=0){if(r!==v)return;if(!$.length){q=null,b=!1,y=!1,h("Tamamlandı");return}let o=$.shift();D(o);let l=new SpeechSynthesisUtterance(o);l.lang="tr-TR",l.rate=g,l.pitch=1,l.volume=1;let d=n===0?ue():k[n]?.voice||null;d&&(l.voice=d),q=l,l.onend=()=>{r===v&&F(r,0)},l.onerror=a=>{if(r===v&&!(a&&(a.error==="interrupted"||a.error==="canceled"))){if(n<k.length){$.unshift(o),F(r,n+1);return}b=!1,y=!1,h(`Ses çalma hatası (${a?.error||"bilinmiyor"})`)}};try{c.paused&&c.resume(),c.speak(l)}catch{b=!1,h("Ses motoru başlatılamadı")}}function U(r,n="Okunuyor"){if(!c||typeof SpeechSynthesisUtterance>"u")return h("Tarayıcı ses sentezini desteklemiyor"),S("Bu tarayıcı sesli okuma özelliğini desteklemiyor."),!1;k.length||B();let o=M(r),l=se(o);if(!l.length)return h("Okunacak metin yok"),!1;let d=!!(c.speaking||c.pending||b);L(!0);let a=++v;return $=l,b=!0,y=!1,h(n),D(l[0]),d?N=setTimeout(()=>{N=null,F(a,0)},80):F(a,0),!0}function pe(){let r=e?.(),n=s?.();if(!r||typeof r.measure!="function")return"Aktif deney için okunabilir canlı ölçüm bulunamadı.";let o=null;try{o=r.measure(n||{})}catch{o=null}let l=Array.isArray(o?.metrics)?o.metrics:[];if(!l.length)return"Henüz okunacak canlı ölçüm değeri oluşmadı.";let d=l.filter(a=>a&&a.label!=null&&a.value!==void 0&&a.value!==null).map(a=>{let f=a.unit?` ${a.unit}`:"";return`${a.label}: ${a.value}${f}`});return d.length?`Canlı ölçümler. ${d.join(". ")}.`:"Canlı ölçüm listesi boş."}async function X(){W(),V();let r=e?.(),n=Se(r),o=M(n),l=T.startsWith("sys:");if(!l&&r?.code){L(!0);let a=++v;b=!0,h("Ses yükleniyor..."),D(o);let f=ye[T],m=xe(r.code),w=T.includes("Ahmet")?"tr-ahmet":"tr";if(f&&re[w].includes(m)){let R=new URL(`${m}.mp3`,f).href,_=T.includes("Ahmet")?"Ahmet":"Emel",ie=await K(R,a,o,_);if(a!==v)return!1;if(ie)return S("Deney sesli olarak anlatılıyor."),!0}let A=await Y(o,a);if(a!==v)return!1;if(A)return S("Deney sesli olarak anlatılıyor."),!0}l||(b=!1);let d=U(n,"Tarayıcı Sesi");return d&&S("Deney sesli rehberi başlatıldı."),d}async function J(){W(),V();let r=pe(),n=M(r);if(T.startsWith("sys:")||!C){let f=U(r,"Tarayıcı Sesi");return f&&S("Canlı ölçümler okunuyor."),f}L(!0);let l=++v;b=!0,h("Ses hazırlanıyor..."),D(n);let d=await Y(n,l);if(l!==v)return!1;if(d)return S("Canlı ölçümler okunuyor."),!0;let a=U(r,"Tarayıcı Sesi");return a&&S("Canlı ölçümler okunuyor."),a}function Q(){if(b){if(E){y?(E.play().catch(()=>{}),y=!1,h("Devam ediyor")):(E.pause(),y=!0,h("Duraklatıldı"));return}c&&(y?(c.resume(),y=!1,h("Devam ediliyor..."),S("Sesli rehber devam ediyor.")):(c.pause(),y=!0,h("Duraklatıldı"),S("Sesli rehber duraklatıldı.")))}}function ee(r){let n=Number(r);!Number.isFinite(n)||n<=0||(g=n,E&&(E.playbackRate=g),i&&i.querySelectorAll("[data-nar-rate]").forEach(o=>{o.classList.toggle("active",Number(o.getAttribute("data-nar-rate"))===g)}),S(`Okuma hızı ${g}x olarak ayarlandı.`))}function de(r){x=String(r||""),P()}function W(){if(i||typeof document>"u")return i;we();let r=t||document.body;i=document.createElement("section"),i.id="tf7NarratorBar",i.setAttribute("role","region"),i.setAttribute("aria-label","Türkçe Sesli Deney Rehberi");let n=be.map(o=>{let l=`${o.toFixed(o===1?1:2)}x`;return`<button type="button" class="tf7-nar-rate${o===g?" active":""}" data-nar-rate="${o}">${l}</button>`}).join("");return i.innerHTML=`
      <div class="tf7-nar-row tf7-nar-head">
        <div class="tf7-nar-brand">
          <span class="tf7-nar-dot" aria-hidden="true"></span>
          <span>Sesli Deney Rehberi</span>
          <span class="tf7-nar-status" data-nar-status>Hazır</span>
        </div>
        <button type="button" class="tf7-nar-btn icon-close" data-nar-close aria-label="Sesli rehberi kapat" title="Kapat">×</button>
      </div>
      <div class="tf7-nar-row">
        <button type="button" class="tf7-nar-btn primary" data-nar-exp>Deneyi Anlat</button>
        <button type="button" class="tf7-nar-btn" data-nar-metrics>Ölçümleri Oku</button>
        <button type="button" class="tf7-nar-btn" data-nar-pause disabled>Duraklat</button>
        <button type="button" class="tf7-nar-btn" data-nar-stop>Durdur</button>
        <div class="tf7-nar-rates" role="group" aria-label="Okuma hızı">
          ${n}
        </div>
        <select class="tf7-nar-select" data-nar-voice aria-label="Türkçe ses seçimi"></select>
      </div>
      <div class="tf7-nar-caption" data-nar-caption>Deneyin amacını, formülünü ve canlı ölçümlerini dinlemek için “Deneyi Anlat” veya “Ölçümleri Oku” düğmesine basın.</div>
    `,i.querySelector("[data-nar-exp]")?.addEventListener("click",X),i.querySelector("[data-nar-metrics]")?.addEventListener("click",J),i.querySelector("[data-nar-pause]")?.addEventListener("click",Q),i.querySelector("[data-nar-stop]")?.addEventListener("click",()=>L(!1)),i.querySelector("[data-nar-close]")?.addEventListener("click",Z),i.querySelectorAll("[data-nar-rate]").forEach(o=>{o.addEventListener("click",()=>ee(o.getAttribute("data-nar-rate")))}),i.querySelector("[data-nar-voice]")?.addEventListener("change",o=>{T=o.target.value||"neural:tr-TR-EmelNeural",T.startsWith("sys:")&&(x=T.slice(4)),S("Ses motoru değiştirildi.")}),(document.body||r).appendChild(i),B(),i}function V(){W(),z=!0,i&&i.classList.add("is-open"),B(),u?.(!0)}function Z(){L(!0),z=!1,i&&i.classList.remove("is-open"),u?.(!1)}function ze(){z?Z():V()}function me(){return z}function te(){B()}c&&typeof c.addEventListener=="function"&&c.addEventListener("voiceschanged",te),B();function ge(){L(!0),c&&typeof c.removeEventListener=="function"&&c.removeEventListener("voiceschanged",te),i&&(i.remove(),i=null);let r=z;z=!1,r&&u?.(!1)}return{open:V,close:Z,toggle:ze,isOpen:me,narrateExperiment:X,narrateMetrics:J,togglePause:Q,stop:L,setRate:ee,setVoiceByURI:de,getRankedVoices:()=>k.slice(),destroy:ge}}export{Ee as a,M as b,Re as c};
