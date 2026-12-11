var te="tf7-narrator-styles",be=[.85,1,1.15];function re(s){try{let e=typeof import.meta<"u"&&import.meta?.url?import.meta.url:"";if(e)return new URL(`../../assets/audio/${s}/`,e);let l=typeof document<"u"&&document.baseURI||typeof window<"u"&&window.location?.href||"http://localhost/";return new URL(`assets/audio/${s}/`,l)}catch{return null}}var he={"neural:tr-TR-EmelNeural":re("tr"),"neural:tr-TR-AhmetNeural":re("tr-ahmet")};function ye(s){return String(s||"").replace(/İ/g,"i").replace(/I/g,"i").replace(/ı/g,"i").replace(/Ş/g,"s").replace(/ş/g,"s").replace(/Ğ/g,"g").replace(/ğ/g,"g").replace(/Ü/g,"u").replace(/ü/g,"u").replace(/Ö/g,"o").replace(/ö/g,"o").replace(/Ç/g,"c").replace(/ç/g,"c").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}var ne={1:"birinci",2:"ikinci",3:"üçüncü",4:"dördüncü",5:"beşinci",6:"altıncı",7:"yedinci",8:"sekizinci",9:"dokuzuncu",10:"onuncu",11:"on birinci",12:"on ikinci",13:"on üçüncü",14:"on dördüncü",15:"on beşinci",16:"on altıncı",17:"on yedinci",18:"on sekizinci",19:"on dokuzuncu",20:"yirminci"};function M(s){let e=Number(s);return ne[e]?ne[e]:`${e}.`}function ke(s){return s?s.charAt(0).toLocaleUpperCase("tr-TR")+s.slice(1):""}function ae(s){return String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function ve(s){if(!s)return-1;let e=String(s.lang||"").toLowerCase().replace("_","-"),l=String(s.name||""),g=l.toLowerCase(),u=e==="tr"||e.startsWith("tr-"),o=/türkçe|turkish|\bemel\b|\bahmet\b|\byelda\b|\bcem\b/i.test(l);if(!u&&!o)return-1;let r=20,m="Standart";return/emel\s+online.*natural|ahmet\s+online.*natural/i.test(l)||/microsoft|edge/i.test(l)&&/natural|online/i.test(l)||/\bnatural\b/i.test(l)&&/\bonline\b/i.test(l)?(r=100,/emel/i.test(l)?r+=6:/ahmet/i.test(l)&&(r+=4),m="Doğal Neural"):/\bnatural\b|\bonline\b/i.test(l)?(r=100,m="Doğal Online"):/google\s*türkçe|google\s*turkish|wavenet|\bneural\b/i.test(l)?(r=80,/wavenet|neural/i.test(l)&&(r+=6),m="Google Doğal"):/\byelda\b|\bcem\b/i.test(l)?(r=60,/premium/i.test(l)?r+=14:/enhanced|gelişmiş/i.test(l)&&(r+=10),/yelda/i.test(l)&&(r+=2),m=/premium|enhanced|gelişmiş/i.test(l)?"Gelişmiş":"Sistem"):(r=20,e==="tr-tr"&&(r+=5),g.includes("compact")&&(r-=4),m="Standart"),{score:r,tier:m}}function oe(s){let e=Array.isArray(s)?s:typeof globalThis.speechSynthesis<"u"&&typeof globalThis.speechSynthesis.getVoices=="function"?globalThis.speechSynthesis.getVoices():[],l=[];for(let g of e){let u=ve(g);u&&typeof u=="object"&&u.score>=0&&l.push({voice:g,score:u.score,tier:u.tier})}return l.sort((g,u)=>u.score-g.score||String(g.voice.name).localeCompare(String(u.voice.name),"tr")),l}function Se(s){let e=oe(s);return e.length?e[0].voice:null}function G(s){if(s==null)return"";let e=String(s);return e=e.replace(/F[İI]Z\.(\d+)\.(\d+)\.(\d+)/gi,(l,g,u,o)=>{let r=ke(M(g)),m=M(u),p=M(o);return`${r} sınıf, ${m} ünite, ${p} kazanım`}),e=e.replace(/[×x]\s*10\^/gi," çarpı on üzeri "),e=e.replace(/\b10\^/g,"on üzeri "),e=e.replace(/\bkg\s*\/\s*m[³3^]\b/gi,"kilogram bölü metreküp"),e=e.replace(/kg\/m³/gi,"kilogram bölü metreküp"),e=e.replace(/kg\/m\^3/gi,"kilogram bölü metreküp"),e=e.replace(/m\/s²/gi,"metre bölü saniye kare"),e=e.replace(/m\/s\^2/gi,"metre bölü saniye kare"),e=e.replace(/\bm\/s\b/gi,"metre bölü saniye"),e=e.replace(/\bkm\/sa\b/gi,"kilometre bölü saat"),e=e.replace(/W\/m²/gi,"watt bölü metrekare"),e=e.replace(/\bN\/m\b/g,"newton bölü metre"),e=e.replace(/°C/g," santigrat derece"),e=e.replace(/Ω/g," ohm "),e=e.replace(/Δ/g,"delta "),e=e.replace(/λ/g," lambda "),e=e.replace(/μ/g," mü "),e=e.replace(/θ/g," teta "),e=e.replace(/π/g," pi "),e=e.replace(/√/g,"karekök "),e=e.replace(/·/g," çarpı "),e=e.replace(/≤/g," küçük eşit "),e=e.replace(/≥/g," büyük eşit "),e=e.replace(/≈/g," yaklaşık "),e=e.replace(/%(\d+(?:[.,]\d+)?)/g,"yüzde $1"),e=e.replace(/(\d+(?:[.,]\d+)?)\s*%/g,"yüzde $1"),e=e.replace(/²/g," kare"),e=e.replace(/³/g," küp"),e=e.replace(/°/g," derece"),e=e.replace(/[•|]/g,", "),e=e.replace(/\s*[–—]\s*/g,", "),e=e.replace(/\s+/g," ").trim(),e}function ie(s,e){let l=[],g=new RegExp(`[${e}]\\s+`,"g"),u=0,o;for(;(o=g.exec(s))!==null;)l.push(s.slice(u,o.index+1)),u=o.index+o[0].length;return l.push(s.slice(u)),l.map(r=>r.trim()).filter(Boolean)}function xe(s,e=190){let l=String(s||"").trim();if(!l)return[];let g=ie(l,".!?"),u=[],o="";for(let r of g)if(r)if((o+" "+r).trim().length<=e)o=(o?`${o} ${r}`:r).trim();else if(o&&u.push(o),r.length<=e)o=r;else{let m=ie(r,",;:"),p="";for(let d of m)(p+" "+d).trim().length<=e?p=(p?`${p} ${d}`:d).trim():(p&&u.push(p),p=d);o=p}return o&&u.push(o),u}function we(){if(typeof document>"u"||document.getElementById(te))return;let s=document.createElement("style");s.id=te,s.textContent=`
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
  `,document.head.appendChild(s)}function Te({stageRoot:s,getActiveSim:e,getSimState:l,onAnnounce:g,onStateChange:u}={}){let o=typeof globalThis<"u"?globalThis.speechSynthesis:null,r=null,m=!1,p=1,d=[],N="",k=!1,b=!1,D=[],S=0,V=null,C=null,v=null,_=null,T="neural:tr-TR-EmelNeural",$=null,q=!1,O=null;async function se(){return q?$:O||(typeof fetch!="function"?(q=!0,null):(O=(async()=>{let t=typeof window<"u"?window.location:null,n=t?.protocol==="file:",i=t?.hostname==="127.0.0.1"||t?.hostname==="localhost",c=[];n||c.push({health:"/api/tts/health",tts:"/api/tts",sameOrigin:!0}),i&&c.push({health:"http://127.0.0.1:8787/health",tts:"http://127.0.0.1:8787/tts",sameOrigin:!1});for(let f of c){let a=typeof AbortController<"u"?new AbortController:null,y=setTimeout(()=>a?.abort(),900);try{let A=await fetch(f.health,{signal:a?.signal});if(clearTimeout(y),!A.ok)continue;let w=String(A.headers?.get("content-type")||"").toLowerCase();if(w.includes("text/html")||!w.includes("application/json")&&!w.startsWith("audio/"))continue;if(w.includes("application/json")){let z=await A.json().catch(()=>null);if(!z||z.ok===!1)continue}$=f.tts;break}catch{clearTimeout(y)}}return q=!0,O=null,$})(),O))}function L(t){if(!r)return;let n=r.querySelector("[data-nar-caption]");n&&(n.textContent=t||"“Deneyi Anlat” veya “Ölçümleri Oku” düğmesine basarak dinleyebilirsiniz.")}function E(){if(v){try{v.pause(),v.onended=null,v.onerror=null,v.src=""}catch{}v=null}if(_){try{URL.revokeObjectURL(_)}catch{}_=null}}function x(t){typeof g=="function"&&g(t)}function B(){if(!o||typeof o.getVoices!="function"){d=[],j();return}d=oe(o.getVoices()),d.some(n=>n.voice.voiceURI===N)||(N=d.length?d[0].voice.voiceURI:""),j()}function le(){return d.length?(d.find(n=>n.voice.voiceURI===N)||d[0]).voice:null}function h(t){if(!r)return;let n=r.querySelector("[data-nar-status]");n&&(n.textContent=t),r.classList.toggle("is-speaking",k&&!b),r.classList.toggle("is-paused",k&&b);let i=r.querySelector("[data-nar-pause]");i&&(i.textContent=b?"Devam":"Duraklat",i.disabled=!k)}function j(){if(!r)return;let t=r.querySelector("[data-nar-voice]");if(!t)return;let n=[{value:"neural:tr-TR-EmelNeural",label:"Emel (Kadın)"},{value:"neural:tr-TR-AhmetNeural",label:"Ahmet (Erkek)"}],i=d.map(a=>({value:`sys:${a.voice.voiceURI}`,label:`Sistem · ${a.voice.name} (${a.tier})`})),c=[...n,...i],f=T||"neural:tr-TR-EmelNeural";t.innerHTML=c.map(a=>{let y=a.value===f?" selected":"";return`<option value="${ae(a.value)}"${y}>${ae(a.label)}</option>`}).join("")}function R(t=!1){if(S+=1,C&&(clearTimeout(C),C=null),E(),D=[],V=null,k=!1,b=!1,o&&typeof o.cancel=="function")try{o.cancel()}catch{}h("Hazır"),t||(L("Sesli rehber durduruldu."),x("Sesli rehber durduruldu."))}function K(t,n,i,c){return new Promise(f=>{if(n!==S||typeof Audio>"u"){f(!1);return}E();let a=new Audio;a.preload="auto",a.src=t,a.playbackRate=p,v=a;let y=!1,A=setTimeout(()=>{E(),w(!1)},14e3),w=ge=>{y||(y=!0,clearTimeout(A),f(ge))},z=()=>{if(n!==S){E(),w(!1);return}k=!0,b=!1,h(c),L(i),w(!0)};a.onplaying=z,a.onended=()=>{n===S&&(E(),k=!1,b=!1,h("Tamamlandı"))},a.onerror=()=>{E(),w(!1)};let H=a.play();H&&typeof H.then=="function"&&H.then(z).catch(()=>{E(),w(!1)})})}async function Y(t,n,i){if(!$||n!==S||$.startsWith("/")&&typeof window<"u"&&window.location?.protocol==="file:")return!1;let c=T.startsWith("neural:")?T.slice(7):"tr-TR-EmelNeural",f=c.includes("Ahmet")?"Ahmet":"Emel",a=`?voice=${encodeURIComponent(c)}&text=${encodeURIComponent(t.slice(0,650))}`;return await K(`${$}${a}`,n,i,f)}function U(t,n=0){if(t!==S)return;if(!D.length){V=null,k=!1,b=!1,h("Tamamlandı");return}let i=D.shift();L(i);let c=new SpeechSynthesisUtterance(i);c.lang="tr-TR",c.rate=p,c.pitch=1,c.volume=1;let f=n===0?le():d[n]?.voice||null;f&&(c.voice=f),V=c,c.onend=()=>{t===S&&U(t,0)},c.onerror=a=>{if(t===S&&!(a&&(a.error==="interrupted"||a.error==="canceled"))){if(n<d.length){D.unshift(i),U(t,n+1);return}k=!1,b=!1,h(`Ses çalma hatası (${a?.error||"bilinmiyor"})`)}};try{o.paused&&o.resume(),o.speak(c)}catch{k=!1,h("Ses motoru başlatılamadı")}}function I(t,n="Okunuyor"){if(!o||typeof SpeechSynthesisUtterance>"u")return h("Tarayıcı ses sentezini desteklemiyor"),x("Bu tarayıcı sesli okuma özelliğini desteklemiyor."),!1;d.length||B();let i=G(t),c=xe(i);if(!c.length)return h("Okunacak metin yok"),!1;let f=!!(o.speaking||o.pending||k);R(!0);let a=++S;return D=c,k=!0,b=!1,h(n),L(c[0]),f?C=setTimeout(()=>{C=null,U(a,0)},80):U(a,0),!0}function ce(){let t=e?.();if(!t)return"Şu anda aktif bir fizik deneyi seçili değil.";let n=[];t.code&&n.push(`${t.code}.`),t.title&&n.push(`${t.title}.`);let i=t.desc||t.purpose||t.outcome||t.summary;i&&n.push(i),t.context&&n.push(t.context),t.formula&&n.push(`Temel bağıntı: ${t.formula}.`);let f=(Array.isArray(t.guide)?t.guide:Array.isArray(t.instructions)?t.instructions:Array.isArray(t.steps)?t.steps:[]).slice(0,2).filter(Boolean);return f.length&&n.push(`Deney adımları: ${f.join(" ")}`),n.join(" ")}function ue(){let t=e?.(),n=l?.();if(!t||typeof t.measure!="function")return"Aktif deney için okunabilir canlı ölçüm bulunamadı.";let i=null;try{i=t.measure(n||{})}catch{i=null}let c=Array.isArray(i?.metrics)?i.metrics:[];if(!c.length)return"Henüz okunacak canlı ölçüm değeri oluşmadı.";let f=c.filter(a=>a&&a.label!=null&&a.value!==void 0&&a.value!==null).map(a=>{let y=a.unit?` ${a.unit}`:"";return`${a.label}: ${a.value}${y}`});return f.length?`Canlı ölçümler. ${f.join(". ")}.`:"Canlı ölçüm listesi boş."}async function X(){P(),F();let t=e?.(),n=ce(),i=G(n);if(!T.startsWith("sys:")&&t?.code){R(!0);let a=++S;k=!0,h("Ses yükleniyor..."),L(i);let y=he[T];if(y){let A=new URL(`${ye(t.code)}.mp3`,y).href,w=T.includes("Ahmet")?"Ahmet":"Emel";if(await K(A,a,i,w))return x("Deney sesli olarak anlatılıyor."),!0}if($&&await Y(i,a,i))return x("Deney sesli olarak anlatılıyor."),!0}let f=I(n,"Tarayıcı Sesi");return f&&x("Deney sesli rehberi başlatıldı."),f}async function Z(){P(),F();let t=ue(),n=G(t);if(T.startsWith("sys:")||!$){let y=I(t,"Tarayıcı Sesi");return y&&x("Canlı ölçümler okunuyor."),y}R(!0);let c=++S;if(k=!0,h("Ses hazırlanıyor..."),L(n),await Y(n,c,n))return x("Canlı ölçümler okunuyor."),!0;let a=I(t,"Tarayıcı Sesi");return a&&x("Canlı ölçümler okunuyor."),a}function J(){if(k){if(v){b?(v.play().catch(()=>{}),b=!1,h("Devam ediyor")):(v.pause(),b=!0,h("Duraklatıldı"));return}o&&(b?(o.resume(),b=!1,h("Devam ediliyor..."),x("Sesli rehber devam ediyor.")):(o.pause(),b=!0,h("Duraklatıldı"),x("Sesli rehber duraklatıldı.")))}}function Q(t){let n=Number(t);!Number.isFinite(n)||n<=0||(p=n,v&&(v.playbackRate=p),r&&r.querySelectorAll("[data-nar-rate]").forEach(i=>{i.classList.toggle("active",Number(i.getAttribute("data-nar-rate"))===p)}),x(`Okuma hızı ${p}x olarak ayarlandı.`))}function fe(t){N=String(t||""),j()}function P(){if(r||typeof document>"u")return r;we();let t=s||document.body;r=document.createElement("section"),r.id="tf7NarratorBar",r.setAttribute("role","region"),r.setAttribute("aria-label","Türkçe Sesli Deney Rehberi");let n=be.map(i=>{let c=`${i.toFixed(i===1?1:2)}x`;return`<button type="button" class="tf7-nar-rate${i===p?" active":""}" data-nar-rate="${i}">${c}</button>`}).join("");return r.innerHTML=`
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
    `,r.querySelector("[data-nar-exp]")?.addEventListener("click",X),r.querySelector("[data-nar-metrics]")?.addEventListener("click",Z),r.querySelector("[data-nar-pause]")?.addEventListener("click",J),r.querySelector("[data-nar-stop]")?.addEventListener("click",()=>R(!1)),r.querySelector("[data-nar-close]")?.addEventListener("click",W),r.querySelectorAll("[data-nar-rate]").forEach(i=>{i.addEventListener("click",()=>Q(i.getAttribute("data-nar-rate")))}),r.querySelector("[data-nar-voice]")?.addEventListener("change",i=>{T=i.target.value||"neural:tr-TR-EmelNeural",T.startsWith("sys:")&&(N=T.slice(4)),x("Ses motoru değiştirildi.")}),(document.body||t).appendChild(r),B(),r}function F(){P(),m=!0,r&&r.classList.add("is-open"),B(),se(),u?.(!0)}function W(){R(!0),m=!1,r&&r.classList.remove("is-open"),u?.(!1)}function pe(){m?W():F()}function de(){return m}function ee(){B()}o&&typeof o.addEventListener=="function"&&o.addEventListener("voiceschanged",ee),B();function me(){R(!0),o&&typeof o.removeEventListener=="function"&&o.removeEventListener("voiceschanged",ee),r&&(r.remove(),r=null);let t=m;m=!1,t&&u?.(!1)}return{open:F,close:W,toggle:pe,isOpen:de,narrateExperiment:X,narrateMetrics:Z,togglePause:J,stop:R,setRate:Q,setVoiceByURI:fe,getRankedVoices:()=>d.slice(),destroy:me}}export{Se as a,G as b,Te as c};
