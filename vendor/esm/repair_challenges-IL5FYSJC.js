import{a as j,b as Z,c as H,d as J}from"./chunk-CXSYX6FA.js";import{e as w}from"./chunk-7TNXA6BN.js";import"./chunk-QN3AX4VH.js";var W="tymm_repair_solved_v1",X="tymm_daily_streak",q="tymm_cert_profile_v1",de=["tymm_visited_sims_v3","tymm_visited_sims_v2","tymm_visited_sims"];function b(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function k(e){if(typeof e=="number")return Number.isFinite(e)?e:NaN;if(e==null)return NaN;let a=String(e).replace(/,/g,".").match(/-?\d+(?:\.\d+)?/);return a?Number(a[0]):NaN}function y(e,a){if(!e||!Array.isArray(e.metrics))return;let t=a.toLocaleLowerCase("tr"),r=e.metrics.find(n=>String(n?.label||"").toLocaleLowerCase("tr").includes(t));return r?r.value:void 0}function z(e=new Date){let a=e.getFullYear(),t=String(e.getMonth()+1).padStart(2,"0"),r=String(e.getDate()).padStart(2,"0");return`${a}-${t}-${r}`}function Q(e){let[a,t,r]=e.split("-").map(Number),n=new Date(a,(t||1)-1,(r||1)-1);return z(n)}function R(e=new Date){try{return e.toLocaleDateString("tr-TR",{day:"2-digit",month:"long",year:"numeric"})}catch{return z(e)}}function ee(e){let a=2166136261;for(let t=0;t<e.length;t++)a^=e.charCodeAt(t),a=Math.imul(a,16777619);return a>>>0}function K(e,a){try{let t=typeof localStorage<"u"?localStorage.getItem(e):null;if(!t)return a;let r=JSON.parse(t);return r&&typeof r=="object"?r:a}catch{return a}}function G(e,a){try{typeof localStorage<"u"&&localStorage.setItem(e,JSON.stringify(a))}catch{}}function ce(){try{if(typeof localStorage>"u")return 0;for(let e of de){let a=localStorage.getItem(e);if(!a)continue;let t=JSON.parse(a);if(Array.isArray(t))return t.length}}catch{}return 0}var E=[{id:"repair-ammeter",grade:10,code:"FİZ.10.3.4-olcum",points:100,title:"Ampermetre Kısa Devre Yapıyor!",symptom:"Ampermetre lambaya paralel bağlandığı için kısa devre akımı oluşuyor ve lamba yanmıyor.",hint:'Ampermetre devreye seri, voltmetre lambaya paralel bağlanmalıdır ("Doğru Bağlantı" seçeneğini seçin).',brokenValues:{wiring:"ammeter_parallel",voltage:12,resistance:12},verify(e,a){if(!e||e.wiring!=="correct")return!1;let t=a?.lampPowerW;return Number.isFinite(t)&&t>1}},{id:"repair-lamp-short",grade:10,code:"FİZ.10.3.4-lamba",points:100,title:"Kısa Devre Yapan Lamba",symptom:"Devrede kısa devre yolu oluştuğu için lambalar sönük ve kaynak aşırı akım veriyor.",hint:'Bağlantı türünü Seri, Paralel veya Karma yapıp anahtarı "Kapalı" konuma getirin.',brokenValues:{topology:"short",switchState:"closed",voltage:12,lampR:12},verify(e,a){if(!e||e.topology==="short"||e.switchState!=="closed")return!1;let t=k(y(a,"Toplam Güç"));return Number.isFinite(t)&&t>.5}},{id:"repair-home-fuse",grade:10,code:"FİZ.10.3.6",points:120,title:"Ev Sigortası Sürekli Atıyor",symptom:"Kısa devre ve aynı anda çalışan yüksek güçlü cihazlar nedeniyle sigorta devreyi kesiyor.",hint:'Önce kısa devreyi "Yok" yapın; ardından cihaz güçlerini veya sigorta sınırını ayarlayarak talep akımını sigorta sınırının altına indirin.',brokenValues:{I_fuse:16,oven:2500,iron:2e3,kettle:1800,shortCircuit:1},verify(e,a){if(!e||Number(e.shortCircuit)!==0)return!1;let r=(Number(e.oven||0)+Number(e.iron||0)+Number(e.kettle||0))/220,n=Number(e.I_fuse||16);if(r<=0||r>n)return!1;let o=String(y(a,"Sigorta")||"");return!(o&&o.toLocaleLowerCase("tr").includes("attı"))}},{id:"repair-banked-curve",grade:11,code:"FİZ.11.1.10",points:120,title:"Eğimli Virajda Savrulan Araç",symptom:"Araç eğimli viraja kritik hızın üzerinde girdiği için dışa doğru savruluyor.",hint:"Hızı düşürün veya viraj eğim açısını / yarıçapını artırarak aracı güvenli hız aralığına getirin.",brokenValues:{theta:15,r:30,v:32,muS:.2},verify(e,a){if(!e)return!1;let t=String(y(a,"Durum")||"");if(t)return t.toLocaleLowerCase("tr").includes("güvenli");let r=10,n=Number(e.theta)*Math.PI/180,o=Number(e.muS||0),c=Number(e.r||30),g=Number(e.v||0),u=Math.max(.01,1-o*Math.tan(n)),h=Math.sqrt(r*c*(Math.tan(n)+o)/u),A=Math.tan(n)-o,$=A>0?Math.sqrt(r*c*A/(1+o*Math.tan(n))):0;return g>=$&&g<=h}},{id:"repair-myopia-eye",grade:11,code:"FİZ.11.3.10-goz",points:120,title:"Bulanık Gören Miyop Göz",symptom:"Işınlar retinanın önünde odaklanıyor; gözlüksüz miyop göz uzağı net göremiyor.",hint:'Göz tipini "Miyop" tutun ve negatif diyoptrili (kalın kenarlı, ≈ -2.75 D) mercekle odak sapmasını sıfıra yaklaştırın.',brokenValues:{eyeType:"myopia",objDist:4,diopter:0},verify(e,a){if(!e||e.eyeType!=="myopia"||Number(e.diopter)>=-.5)return!1;if(String(y(a,"Odak Konumu")||"").toLocaleLowerCase("tr").includes("net"))return!0;let r=k(y(a,"Odak Sapması"));return Number.isFinite(r)?Math.abs(r)<=.15:Math.abs(Number(e.diopter)+2.75)<=.5}},{id:"repair-earthquake-resonance",grade:10,code:"FİZ.10.4.6",points:130,title:"Depremde Rezonansa Giren Bina",symptom:"Zemin frekansı (1.80 Hz) 5 katlı binanın doğal frekansıyla eşleşti; bina rezonansla yıkılma sınırında!",hint:"Sismik taban izolatörünü açın veya zemin frekansını rezonans bandından uzaklaştırıp en büyük büyütmeyi ≤ 2.2× düzeyine indirin.",brokenValues:{fGround:1.8,A0:.15,isolator:0},verify(e,a){if(!e)return!1;if(Number(e.isolator)===1)return!0;let t=k(y(a,"En Çok Büyütme"));if(Number.isFinite(t))return t<=2.2;let r=k(y(a,"Orta Bina"));return Number.isFinite(r)?r<=.3:!1}},{id:"repair-transmission-loss",grade:11,code:"FİZ.11.2.13-iletim",points:130,title:"İletim Hattında Aşırı Isı Kaybı",symptom:"İletim gerilimi çok düşük olduğu için hat akımı devasa boyutlarda; gücün çoğu ısıya dönüşüyor!",hint:"Yükseltici transformatör oranını artırarak iletim gerilimini yükseltin ve iletim verimini %90 veya üzerine çıkarın.",brokenValues:{P_plant:60,ratio:3,R_line:20},verify(e,a){if(!e)return!1;let t=k(y(a,"İletim Verimi"));if(Number.isFinite(t))return t>=90;let r=1e4*Number(e.ratio||1),n=Number(e.P_plant||60)*1e6,o=n/Math.max(1,r),c=o*o*Number(e.R_line||20);return Math.max(0,(1-c/Math.max(1,n))*100)>=90}},{id:"repair-torque-beam",grade:12,code:"FİZ.12.1.1",points:130,title:"Devrilen Tork Kirişi",symptom:"Kuvvet torku ile karşı ağırlığın torku eşleşmediği için kiriş hızla dönerek devriliyor.",hint:"Kuvvet (F), kuvvet kolu (r₁), açı (θ) veya karşı kütle/kol değerlerini ayarlayarak net torku |Στ| ≤ 1.0 N·m yapın.",brokenValues:{r1:2.4,F:55,theta:90,m2:2,r2:1.5},verify(e,a){if(!e)return!1;let t=k(y(a,"Net Tork"));if(Number.isFinite(t))return Math.abs(t)<=1;let r=-Number(e.r1)*Number(e.F)*Math.sin(Number(e.theta)*Math.PI/180),n=Number(e.m2)*10*Number(e.r2);return Math.abs(r+n)<=1}},{id:"repair-sinking-cargo",grade:9,code:"FİZ.9.3.5-tasirma",points:100,title:"Sıvıda Batan Yük",symptom:"Yükün özkütlesi sıvı özkütlesinden büyük olduğu için taşırma kabının dibine batıyor.",hint:"Cisim özkütlesini (ρ_cisim) sıvı özkütlesinden (ρ_sıvı) küçük hâle getirin ki yük güvenle yüzsün.",brokenValues:{mode:"free",rhoObj:1800,rhoFluid:1e3,volL:1.5},verify(e,a){if(!e||Number(e.rhoObj)>=Number(e.rhoFluid))return!1;let t=String(y(a,"Denge Durumu")||"").toLocaleLowerCase("tr");return t?t.includes("yüz"):!0}},{id:"repair-solar-panel",grade:9,code:"FİZ.9.1.1",points:100,title:"Göz Merceği Görüntüyü Bulanık Odaklıyor",symptom:"Biyoloji sahnesinde göz merceği odak ayarı çok düşük kaldığı için ışınlar retinanın arkasında odaklanıyor ve görüntü bulanık.",hint:'Göz merceğinin ışığı tam retinaya odaklaması için "Göz Merceği Odak Ayarı" sürgüsünü artırıp Retina Netliğini ≥ %90 seviyesine getirin.',brokenValues:{worldIdx:1,objDist:2,lensFocus:30},verify(e,a){if(!e||Math.round(Number(e.worldIdx??0))!==1)return!1;let t=k(y(a,"Retina Netliği"));if(Number.isFinite(t))return t>=90;let r=Number(e.objDist||2),n=Math.max(30,Math.min(90,82-(r-1)*14));return Math.abs(Number(e.lensFocus||30)-n)<=4}},{id:"repair-photo-threshold",grade:12,code:"FİZ.12.4.2",points:130,title:"Akım Vermeyen Fotosel",symptom:"Çinko katoda kırmızı ışık düşürülüyor; ışık şiddeti tam olsa da hiç fotoakım oluşmuyor.",hint:"Foton enerjisi (E = hc/λ) eşik enerjisini aşmalı. Dalga boyunu eşik dalga boyunun altına indirin veya iş fonksiyonu düşük bir metal seçin; fotoakım I > 0 olsun.",brokenValues:{metal:"Zn",lambda:620,intensity:100,voltage:0},verify(e,a){if(!e)return!1;let t=k(y(a,"Fotoakım I"));if(Number.isFinite(t))return t>0;let r={Cs:2.14,Na:2.28,Zn:4.3,Pt:5.65}[e.metal]??4.3;return 1239.84/Math.max(1,Number(e.lambda)||620)>r&&Number(e.intensity)>0}},{id:"repair-fringe-spacing",grade:12,code:"FİZ.12.3.3",points:130,title:"Sıkışmış Girişim Saçakları",symptom:"Çift yarık ekranındaki aydınlık saçaklar birbirine çok yakın; dedektör ancak 4,0–5,0 mm aralıklı saçakları ayırt edebiliyor.",hint:"Saçak aralığı Δy = λ·L / d. Dalga boyunu ve ekran uzaklığını artırmayı, yarık aralığını azaltmayı deneyin.",brokenValues:{lambda:400,d:.6,L:1},verify(e,a){if(!e)return!1;let t=k(y(a,"Saçak Aralığı")),r=Number.isFinite(t)?t:Number(e.lambda)*1e-9*Number(e.L)/Math.max(1e-6,Number(e.d)*.001)*1e3;return r>=4&&r<=5}},{id:"repair-reactor-critical",grade:12,code:"FİZ.12.4.8",points:140,title:"Kontrolden Çıkan Reaktör",symptom:"Kontrol çubukları fazla çekilmiş; çoğalma faktörü k > 1 olduğu için zincirleme tepkime hızla büyüyor.",hint:"Kontrol çubuğunu içeri sürerek reaktörü kritik duruma getirin: |k − 1| ≤ 0,01.",brokenValues:{reaction:"fission",controlRod:20},verify(e,a){if(!e||e.reaction!=="fission")return!1;let t=k(y(a,"Çoğalma Faktörü k")),r=Number.isFinite(t)?t:2*(1-.72*(Number(e.controlRod)/100));return Math.abs(r-1)<=.01}}],pe=[{id:"daily-pascal-lift",grade:9,code:"FİZ.9.3.3",points:110,title:"Ağır Aracı Kaldıran Hidrolik Lift",symptom:"Hidrolik liftin çıkış kuvveti 20.000 N ağırlığındaki aracı kaldırmaya yetmiyor.",hint:"Pascal ilkesine göre (F₂ = F₁ · A₂/A₁) giriş kuvvetini veya büyük piston alanını artırın, küçük piston alanını azaltın.",brokenValues:{f1:200,a1:.04,a2:.2,h1:.25},verify(e,a){if(!e)return!1;let t=k(y(a,"Çıkış Kuvveti"));return Number.isFinite(t)?t>=2e4:Number(e.f1||0)*(Number(e.a2||0)/Math.max(.001,Number(e.a1||.01)))>=2e4}},{id:"daily-crane-speed",grade:10,code:"FİZ.10.2.2",points:110,title:"Kule Vinç Zaman Yarışı",symptom:"1000 kg yük 20 m yüksekliğe çok yavaş çıkıyor; teslimat için çıkış süresi ≤ 8.0 s olmalı.",hint:"Yükü en az 1000 kg ve yüksekliği en az 20 m tutarak motor gücünü artırın (P = m·g·h / t).",brokenValues:{m:1e3,h:20,P:8e3},verify(e,a){if(!e||Number(e.m)<1e3||Number(e.h)<20)return!1;let t=k(y(a,"Çıkış Süresi"));return Number.isFinite(t)?t>0&&t<=8:Number(e.m)*10*Number(e.h)/Math.max(1,Number(e.P))<=8}},{id:"daily-ohm-target",grade:10,code:"FİZ.10.3.1",points:100,title:"Hassas Akım Kalibrasyonu",symptom:"Devre akımı 0.50 A düzeyinde; hassas sensörün çalışması için akım 2.50 A – 3.50 A aralığında olmalı.",hint:"Bir ayarı sabit tutup diğerini değiştir. Hangi denemede hedef akım aralığına yaklaştın?",brokenValues:{drive:4,resistance:8},verify(e,a){if(!e)return!1;let t=k(y(a,"Akım")),r=Number.isFinite(t)?t:Number(e.drive||0)/Math.max(.1,Number(e.resistance||1));return r>=2.5&&r<=3.5}},{id:"daily-bridge-balance",grade:12,code:"FİZ.12.1.2",points:130,title:"Köprü Desteklerini Eşit Yükle",symptom:"Yükler asimetrik yerleştiği için sağ destek sol destekten çok daha fazla yük taşıyor.",hint:"Kütleleri veya konumlarını ayarlayarak kütle merkezini ortaya (3.00 m) yaklaştırın: |N₁ − N₂| ≤ 10 N.",brokenValues:{m1:4,x1:1,m2:16,x2:5,mBeam:8},verify(e,a){if(!e)return!1;let t=k(y(a,"Sol Destek")),r=k(y(a,"Sağ Destek"));if(Number.isFinite(t)&&Number.isFinite(r))return Math.abs(t-r)<=10;let n=Number(e.m1||0),o=Number(e.m2||0),c=Number(e.mBeam||0),g=(n*Number(e.x1||0)+o*Number(e.x2||0)+c*3)/Math.max(.1,n+o+c);return Math.abs(g-3)<=.12}}],I=[...E,...pe];function T(e=new Date){let a=z(e),t=ee(`tymm-daily-${a}`)%I.length;return{dateKey:a,challenge:I[t]}}function te(){let e=K(W,{solved:{}});return!e.solved||typeof e.solved!="object"?{}:e.solved}function fe(e,a){let t=te(),r=!t[e];return t[e]={solvedAt:new Date().toISOString(),points:Number(a||100)},G(W,{solved:t}),{solved:t,isNew:r}}function ae(){let e=K(X,{count:0,best:0,lastSolvedDate:null,history:[]}),a=z(),t=Q(a),r=Array.isArray(e.history)?e.history:[],n=Number(e.count||0);return e.lastSolvedDate&&e.lastSolvedDate!==a&&e.lastSolvedDate!==t&&(n=0),{count:n,best:Math.max(Number(e.best||0),n),lastSolvedDate:e.lastSolvedDate||null,history:r}}function me(e=z()){let a=ae();if(a.lastSolvedDate===e)return{streak:a,incremented:!1};let t=Q(e),r=a.lastSolvedDate===t?a.count+1:1,n=Math.max(a.best,r),o=Array.from(new Set([...a.history,e])).slice(-30),c={count:r,best:n,lastSolvedDate:e,history:o};return G(X,c),{streak:c,incremented:!0}}function ue(e,a,t){let r=e*15+a*10+Math.min(t,40)*2;return e>=10||r>=180?{title:"Baş Laboratuvar Uzmanı",badge:"TIER-IV"}:e>=6||r>=110?{title:"Kıdemli Fizik Mühendisi",badge:"TIER-III"}:e>=3||r>=50?{title:"Laboratuvar Teknisyeni",badge:"TIER-II"}:{title:"Çırak Araştırmacı",badge:"TIER-I"}}function U(){if(typeof document>"u"||document.getElementById("tf7-repair-challenges-styles"))return;let e=document.createElement("style");e.id="tf7-repair-challenges-styles",e.textContent=`
    .tf7-ch-dialog {
      width: min(1040px, 96vw) !important;
      max-height: min(88vh, 840px) !important;
      background: var(--tf7-panel, #F3F1EB) !important;
      color: var(--tf7-ink, #15171A) !important;
      border: 1.5px solid var(--tf7-seam-strong, #A8A295) !important;
      border-radius: var(--tf7-r, 4px) !important;
      box-shadow: var(--tf7-elev-lg, 0 12px 32px rgba(0,0,0,0.35)) !important;
      font-family: var(--tf7-sans, 'Outfit', system-ui, sans-serif);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .tf7-ch-signal {
      height: 4px;
      width: 100%;
      background: var(--tf7-signal, linear-gradient(90deg, #0F6B63 0%, #14B8A6 55%, #F59E0B 100%));
      flex-shrink: 0;
    }
    .tf7-ch-tabs {
      display: flex;
      gap: 6px;
      padding: 10px 18px;
      background: var(--tf7-panel2, #E9E6DD);
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
      flex-wrap: wrap;
    }
    .tf7-ch-tab {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      padding: 7px 13px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink2, #32373D);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
    }
    .tf7-ch-tab:hover {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-ch-tab.active {
      background: var(--tf7-orange-bg, #0F6B63);
      color: #FFFFFF;
      border-color: var(--tf7-orange, #0F6B63);
    }
    .tf7-ch-tab-badge {
      font-size: 10px;
      padding: 1px 6px;
      border-radius: 3px;
      background: rgba(0, 0, 0, 0.14);
    }
    .tf7-ch-body {
      padding: 16px 18px 20px;
      overflow-y: auto;
      flex: 1 1 auto;
    }
    .tf7-ch-summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 11px 14px;
      margin-bottom: 14px;
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
    }
    .tf7-ch-kpis {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
      align-items: center;
    }
    .tf7-ch-kpi {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .tf7-ch-kpi-lbl {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ch-kpi-val {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 15px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
    }
    .tf7-ch-filters {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .tf7-ch-filter {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 11px;
      font-weight: 700;
      padding: 4px 9px;
      border-radius: 3px;
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink2, #32373D);
      cursor: pointer;
    }
    .tf7-ch-filter.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ch-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 12px;
    }
    .tf7-ch-card {
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-left: 4px solid var(--tf7-orange, #0F6B63);
      border-radius: var(--tf7-r, 4px);
      padding: 12px 13px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .tf7-ch-card.is-solved {
      border-left-color: #16A34A;
    }
    .tf7-ch-card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ch-pill-ok {
      background: #16A34A;
      color: #FFFFFF;
      padding: 2px 6px;
      border-radius: 3px;
      font-weight: 700;
    }
    .tf7-ch-pill-pts {
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      color: var(--tf7-ink2, #32373D);
      padding: 2px 6px;
      border-radius: 3px;
      font-weight: 700;
    }
    .tf7-ch-card-title {
      font-size: 14px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      line-height: 1.3;
    }
    .tf7-ch-card-desc {
      font-size: 12px;
      color: var(--tf7-ink2, #32373D);
      line-height: 1.45;
      flex: 1 1 auto;
    }
    .tf7-ch-btn {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 8px 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-orange, #0F6B63);
      background: var(--tf7-orange-bg, #0F6B63);
      color: #FFFFFF;
      cursor: pointer;
      transition: background 140ms ease, transform 100ms ease;
    }
    .tf7-ch-btn:hover {
      background: var(--tf7-orange-hover, #DF4200);
    }
    .tf7-ch-btn.secondary {
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      border-color: var(--tf7-seam-strong, #A8A295);
    }
    .tf7-ch-btn.secondary:hover {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-ch-btn.success {
      background: #16A34A;
      border-color: #16A34A;
      color: #FFFFFF;
    }
    .tf7-ch-daily-wrap {
      display: grid;
      grid-template-columns: 1.45fr 1fr;
      gap: 14px;
    }
    @media (max-width: 760px) {
      .tf7-ch-daily-wrap, .tf7-ch-cert-wrap {
        grid-template-columns: 1fr !important;
      }
    }
    .tf7-ch-box {
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .tf7-ch-week {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 6px;
      margin-top: 4px;
    }
    .tf7-ch-day {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      text-align: center;
      padding: 7px 4px;
      border-radius: 3px;
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ch-day.done {
      background: #16A34A;
      border-color: #16A34A;
      color: #FFFFFF;
      font-weight: 700;
    }
    .tf7-ch-day.today {
      outline: 2px solid var(--tf7-orange, #0F6B63);
      outline-offset: -1px;
    }
    .tf7-ch-cert-wrap {
      display: grid;
      grid-template-columns: 1fr 1.25fr;
      gap: 14px;
      align-items: start;
    }
    .tf7-ch-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .tf7-ch-field label {
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ch-field input {
      font-family: var(--tf7-sans, 'Outfit', system-ui, sans-serif);
      font-size: 13px;
      padding: 9px 11px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
    }
    .tf7-ch-cert-preview {
      background: #FAF8F2;
      color: #15171A;
      border: 2px solid #15171A;
      border-radius: 4px;
      padding: 16px;
      position: relative;
      overflow: hidden;
      box-shadow: inset 0 0 0 4px #FAF8F2, inset 0 0 0 5px #CFCAC0;
    }
    .tf7-ch-cert-preview-bar {
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 5px;
      background: linear-gradient(90deg, #0F6B63 0%, #14B8A6 55%, #F59E0B 100%);
    }
    /* Sahne Üstü Kompakt Görev Çubuğu (#activeChallengeBar) */
    #activeChallengeBar {
      position: fixed;
      left: calc((100vw - var(--inspector-w, 340px)) * 0.5);
      bottom: 62px;
      transform: translateX(-50%);
      z-index: 1120;
      width: min(720px, calc(100vw - var(--inspector-w, 340px) - 80px));
      max-width: min(720px, calc(100vw - var(--inspector-w, 340px) - 80px));
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      border: 1.5px solid var(--tf7-orange, #0F6B63);
      border-radius: var(--tf7-r, 4px);
      box-shadow: var(--tf7-elev-lg, 0 10px 28px rgba(0,0,0,0.38));
      font-family: var(--tf7-sans, 'Outfit', system-ui, sans-serif);
      overflow: hidden;
      display: none;
    }
    body.inspector-closed #activeChallengeBar {
      left: 50%;
      width: min(720px, calc(100vw - 24px));
      max-width: calc(100vw - 24px);
    }
    @media (max-width: 900px) {
      #activeChallengeBar {
        left: 50%;
        width: min(720px, calc(100vw - 24px));
        max-width: calc(100vw - 24px);
      }
    }
    #activeChallengeBar.is-solved {
      border-color: #16A34A;
    }
    .tf7-cbar-main {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 9px 13px;
      flex-wrap: wrap;
    }
    .tf7-cbar-info {
      flex: 1 1 280px;
      min-width: 0;
    }
    .tf7-cbar-head {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--tf7-orange, #0F6B63);
    }
    #activeChallengeBar.is-solved .tf7-cbar-head {
      color: #16A34A;
    }
    .tf7-cbar-title {
      font-size: 13px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      margin-top: 2px;
    }
    .tf7-cbar-symptom {
      font-size: 11.5px;
      color: var(--tf7-ink2, #32373D);
      margin-top: 2px;
      line-height: 1.35;
    }
    .tf7-cbar-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .tf7-cbar-hint {
      padding: 7px 13px;
      background: var(--tf7-panel2, #E9E6DD);
      border-top: 1px dashed var(--tf7-seam-strong, #A8A295);
      font-size: 11.5px;
      color: var(--tf7-ink2, #32373D);
    }
    .tf7-cbar-feedback {
      padding: 7px 13px;
      font-family: var(--tf7-mono, 'JetBrains Mono', monospace);
      font-size: 11px;
      font-weight: 700;
      border-top: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-cbar-feedback.ok {
      background: #132C1E;
      color: #C2FFD6;
    }
    .tf7-cbar-feedback.fail {
      background: #3A1616;
      color: #FECACA;
    }
  `,document.head.appendChild(e)}function ve({studentName:e,schoolClass:a,stats:t}){let r=b((e||"").trim()||"TYMM Fizik Araştırmacısı"),n=b((a||"").trim()||"TYMM Sanal Fizik Laboratuvarı"),o=b(R(new Date)),c=`TYMM-${ee(`${r}|${o}|${t.solvedRepairCount}|${t.streak.count}`).toString(36).toUpperCase().slice(0,8)}`,g=`<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>TYMM Sanal Fizik Laboratuvarı — Laboratuvar Sertifikası</title>
  <style>
    @page { size: A4 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: #1B1F25;
      font-family: 'Outfit', system-ui, -apple-system, 'Segoe UI', sans-serif;
      color: #15171A;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 18px;
    }
    .toolbar {
      margin-bottom: 14px;
      display: flex;
      gap: 10px;
    }
    .toolbar button {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 9px 16px;
      border-radius: 4px;
      border: 1px solid #0F6B63;
      background: #0F6B63;
      color: #fff;
      cursor: pointer;
    }
    .toolbar button.sec {
      background: #242A32;
      border-color: #525C6B;
    }
    .sheet {
      width: 297mm;
      height: 210mm;
      max-width: 100%;
      background: #F6F4EE;
      border: 3px solid #15171A;
      position: relative;
      padding: 14mm 16mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 20px 50px rgba(0,0,0,0.45);
      overflow: hidden;
    }
    .signal-bar {
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 7px;
      background: linear-gradient(90deg, #0F6B63 0%, #14B8A6 55%, #F59E0B 100%);
    }
    .inner-frame {
      position: absolute;
      inset: 8mm;
      border: 1.2px solid #A8A295;
      pointer-events: none;
    }
    .corner {
      position: absolute;
      width: 14px;
      height: 14px;
      border-color: #0F6B63;
      border-style: solid;
      pointer-events: none;
    }
    .c-tl { top: 6mm; left: 6mm; border-width: 3px 0 0 3px; }
    .c-tr { top: 6mm; right: 6mm; border-width: 3px 3px 0 0; }
    .c-bl { bottom: 6mm; left: 6mm; border-width: 0 0 3px 3px; }
    .c-br { bottom: 6mm; right: 6mm; border-width: 0 3px 3px 0; }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1.5px solid #CFCAC0;
      padding-bottom: 12px;
      position: relative;
      z-index: 2;
    }
    .brand {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #0F6B63;
      text-transform: uppercase;
    }
    .cert-h1 {
      font-size: 29px;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin: 4px 0 0;
    }
    .badge-box {
      font-family: 'JetBrains Mono', monospace;
      text-align: right;
      background: #0F1F23;
      color: #5EEAD4;
      padding: 8px 14px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
    }
    .center {
      text-align: center;
      padding: 10px 24px;
      position: relative;
      z-index: 2;
    }
    .lead {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #50565E;
    }
    .student {
      font-size: 40px;
      font-weight: 800;
      margin: 10px 0 4px;
      color: #15171A;
      border-bottom: 2px solid #0F6B63;
      display: inline-block;
      padding: 0 24px 4px;
    }
    .school {
      font-size: 16px;
      font-weight: 600;
      color: #32373D;
      margin-top: 6px;
    }
    .statement {
      font-size: 14px;
      line-height: 1.6;
      color: #32373D;
      max-width: 720px;
      margin: 14px auto 0;
    }
    .metrics {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin: 16px 0 6px;
      position: relative;
      z-index: 2;
    }
    .metric {
      background: #ECE9E0;
      border: 1px solid #CFCAC0;
      border-top: 3px solid #15171A;
      padding: 10px 12px;
      text-align: center;
    }
    .metric-val {
      font-family: 'JetBrains Mono', monospace;
      font-size: 20px;
      font-weight: 700;
      color: #15171A;
    }
    .metric-lbl {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      text-transform: uppercase;
      color: #50565E;
      margin-top: 3px;
    }
    .foot {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-top: 1.5px solid #CFCAC0;
      padding-top: 12px;
      position: relative;
      z-index: 2;
    }
    .sig {
      text-align: center;
      min-width: 190px;
    }
    .sig-line {
      border-bottom: 1.5px solid #15171A;
      height: 26px;
      margin-bottom: 5px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      color: #50565E;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding-bottom: 3px;
    }
    .sig-lbl {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      text-transform: uppercase;
      color: #50565E;
    }
    .meta {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: #50565E;
      text-align: center;
      line-height: 1.55;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { box-shadow: none; width: 297mm; height: 210mm; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" id="printCertificate">Yazdır / PDF Kaydet</button>
    <button type="button" class="sec" id="closeCertificate">Pencereyi Kapat</button>
  </div>
  <div class="sheet">
    <div class="signal-bar"></div>
    <div class="inner-frame"></div>
    <div class="corner c-tl"></div>
    <div class="corner c-tr"></div>
    <div class="corner c-bl"></div>
    <div class="corner c-br"></div>

    <div class="head">
      <div>
        <div class="brand">TYMM SANAL FİZİK LABORATUARI · BAŞARI BELGESİ</div>
        <h1 class="cert-h1">MÜHENDİSLİK &amp; DENEY SERTİFİKASI</h1>
      </div>
      <div class="badge-box">
        <div>${b(t.rank.badge)}</div>
        <div style="color:#fff;margin-top:2px;">${b(t.rank.title)}</div>
      </div>
    </div>

    <div class="center">
      <div class="lead">Bu belge aşağıda adı geçen öğrenciye takdim edilmiştir</div>
      <div class="student">${r}</div>
      <div class="school">${n}</div>
      <p class="statement">
        Türkiye Yüzyılı Maarif Modeli (9–12. Sınıf Fizik) dijital laboratuvar ortamında deneysel gözlem,
        arıza teşhisi ve mühendislik optimizasyonu görevlerindeki üstün katılım ve başarısı nedeniyle
        bu sertifikayı almaya hak kazanmıştır.
      </p>
    </div>

    <div class="metrics">
      <div class="metric">
        <div class="metric-val">${t.solvedRepairCount} / ${E.length}</div>
        <div class="metric-lbl">Tamir Edilen Düzenek</div>
      </div>
      <div class="metric">
        <div class="metric-val">${t.streak.count} GÜN</div>
        <div class="metric-lbl">Günlük Bulmaca Serisi</div>
      </div>
      <div class="metric">
        <div class="metric-val">${t.visitedCount}</div>
        <div class="metric-lbl">Ziyaret Edilen Deney</div>
      </div>
      <div class="metric">
        <div class="metric-val">${t.totalPoints} PUAN</div>
        <div class="metric-lbl">Toplam Mühendislik Puanı</div>
      </div>
    </div>

    <div class="foot">
      <div class="sig">
        <div class="sig-line">${o}</div>
        <div class="sig-lbl">Düzenlenme Tarihi</div>
      </div>
      <div class="meta">
        <div>DOĞRULAMA KODU: <strong>${c}</strong></div>
        <div>TYMM Sanal Fizik Laboratuarı · 9–12. Sınıf Etkileşimli Fizik Laboratuvarı</div>
      </div>
      <div class="sig">
        <div class="sig-line">TYMM Sanal Fizik Laboratuarı</div>
        <div class="sig-lbl">Laboratuvar Koordinatörlüğü</div>
      </div>
    </div>
  </div>
</body>
</html>`,u=window.open("","_blank","width=1120,height=790");if(!u)return!1;if(u.opener=null,typeof DOMParser<"u"){let h=new DOMParser().parseFromString(g,"text/html"),A=u.document.importNode(h.documentElement,!0);u.document.documentElement?u.document.replaceChild(A,u.document.documentElement):u.document.appendChild(A)}return u.document.getElementById("printCertificate")?.addEventListener("click",()=>u.print()),u.document.getElementById("closeCertificate").addEventListener("click",()=>u.close()),u.setTimeout(()=>u.print(),350),!0}function ge({sims:e=[],getActiveSim:a,getSimState:t,onLoadChallenge:r,onAnnounce:n}={}){let o=null,c=null,g="repair",u="ALL",h=null;function A(){let i=te(),l=E.filter(f=>!!i[f.id]).length,p=Object.values(i).reduce((f,x)=>f+Number(x?.points||0),0),d=ae(),v=ce(),s=ue(l,d.count,v);return{solvedMap:i,solvedRepairCount:l,totalPoints:p,streak:d,visitedCount:v,rank:s}}function $(){return U(),o||(o=document.createElement("div"),o.id="challengeHubModal",o.className="tf7-cm-backdrop",o.setAttribute("role","dialog"),o.setAttribute("aria-modal","true"),o.setAttribute("aria-label","Tamir Görevleri, Günlük Bulmaca ve Laboratuvar Sertifikası"),o.style.cssText=["position:fixed","inset:0","z-index:1210","display:none","align-items:center","justify-content:center","padding:18px","background:rgba(2,6,23,0.68)","backdrop-filter:blur(8px)"].join(";"),o.addEventListener("click",i=>{i.target===o&&D()}),document.body.appendChild(o),o)}function ie(){return U(),c||(c=document.createElement("div"),c.id="activeChallengeBar",c.setAttribute("role","region"),c.setAttribute("aria-label","Aktif Mühendislik Tamir Görevi"),document.body.appendChild(c),c)}function C(){let i=ie();if(!h){i.style.display="none",i.innerHTML="";return}let{challenge:l,isDaily:p,hintOpen:d,feedback:v,solvedNow:s}=h;i.style.display="block",i.classList.toggle("is-solved",!!s),i.innerHTML=`
      <div class="tf7-ch-signal"></div>
      <div class="tf7-cbar-main">
        <div class="tf7-cbar-info">
          <div class="tf7-cbar-head">
            <span>${p?"GÜNLÜK FİZİK BULMACASI":"ARIZA TAMİR GÖREVİ"}</span>
            <span>·</span>
            <span>${b(l.code)} (${l.grade}. SINIF)</span>
            ${s?"<span>· TAMİR EDİLDİ ✓</span>":""}
          </div>
          <div class="tf7-cbar-title">${w(l.title)}</div>
          <div class="tf7-cbar-symptom">${w(l.symptom)}</div>
        </div>
        <div class="tf7-cbar-actions">
          <button type="button" class="tf7-ch-btn secondary" data-cbar-hint="1">
            ${d?"İpucunu Gizle":"İpucu"}
          </button>
          <button type="button" class="tf7-ch-btn ${s?"success":""}" data-cbar-verify="1">
            ${s?"Tekrar Doğrula":"Tamiri Kontrol Et"}
          </button>
          <button type="button" class="tf7-ch-btn secondary" data-cbar-hub="1" title="Görev Merkezine Dön">
            Görevler
          </button>
          <button type="button" class="tf7-ch-btn secondary" data-cbar-close="1" title="Görev Çubuğunu Kapat">
            ×
          </button>
        </div>
      </div>
      ${d?`<div class="tf7-cbar-hint"><strong>İpucu:</strong> ${w(l.hint)}</div>`:""}
      ${v?`<div class="tf7-cbar-feedback ${v.ok?"ok":"fail"}">${w(v.text)}</div>`:""}
    `,i.querySelector("[data-cbar-hint]")?.addEventListener("click",()=>{h.hintOpen=!h.hintOpen,C()}),i.querySelector("[data-cbar-verify]")?.addEventListener("click",re),i.querySelector("[data-cbar-hub]")?.addEventListener("click",()=>Y(p?"daily":"repair")),i.querySelector("[data-cbar-close]")?.addEventListener("click",O)}function P(i,{isDaily:l=!1,dateKey:p=null}={}){let d=e.find(v=>v.code===i.code);return d?(h={challenge:i,isDaily:l,dateKey:p||z(),hintOpen:!1,feedback:null,solvedNow:!1},D(),r?.(d,{...i.brokenValues}),C(),n?.(`Görev yüklendi: ${i.title} (${i.code})`),!0):(n?.(`Simülasyon bulunamadı: ${i.code}`),!1)}function re(){if(!h)return!1;let{challenge:i,isDaily:l,dateKey:p}=h,d=a?.();if(!d||d.code!==i.code)return h.feedback={ok:!1,text:`Bu görevi doğrulamak için "${i.code}" deneyinde olmalısınız.`},C(),!1;let v=t?.(),s=null;try{s=typeof d.measure=="function"?d.measure(v):null}catch{s=null}let f=!1;try{f=!!i.verify(v,s)}catch{f=!1}if(f){let{isNew:x}=fe(i.id,i.points),F=x?`+${i.points} puan kazanıldı!`:"Görev tekrar doğrulandı!";if(l){let{streak:m,incremented:N}=me(p);N&&(F+=` Günlük Seri: ${m.count} gün!`)}let S=A();h.solvedNow=!0,h.feedback={ok:!0,text:`TAMİR BAŞARILI ✓ — ${F} (${S.solvedRepairCount}/${E.length} düzenek · ${S.rank.title})`},n?.(`Tebrikler! "${i.title}" tamir edildi. ${F}`)}else h.feedback={ok:!1,text:'HENÜZ TAMİR EDİLMEDİ — Parametreleri ayarlayıp tekrar "Tamiri Kontrol Et" düğmesine basın.'},n?.("Düzenek henüz hedef koşulu sağlamıyor. İpucunu kontrol edebilirsiniz.");return C(),f}function O(){h=null,C()}function ne(i){let l=["ALL",9,10,11,12],p=E.filter(s=>u==="ALL"||s.grade===Number(u)),d=l.map(s=>`
      <button type="button" class="tf7-ch-filter${String(u)===String(s)?" active":""}" data-ch-grade="${s}">
        ${s==="ALL"?"Tümü (10)":`${s}. Sınıf`}
      </button>
    `).join(""),v=p.map(s=>{let f=!!i.solvedMap[s.id];return`
        <div class="tf7-ch-card${f?" is-solved":""}">
          <div class="tf7-ch-card-top">
            <span>${s.grade}. SINIF · ${b(s.code)}</span>
            ${f?'<span class="tf7-ch-pill-ok">TAMİR EDİLDİ ✓</span>':`<span class="tf7-ch-pill-pts">+${s.points} PUAN</span>`}
          </div>
          <div class="tf7-ch-card-title">${w(s.title)}</div>
          <div class="tf7-ch-card-desc">${w(s.symptom)}</div>
          <button type="button" class="tf7-ch-btn${f?" secondary":""}" data-load-repair="${b(s.id)}">
            ${f?"Tekrar Düzeneği Yükle":"Düzeneği Yükle"}
          </button>
        </div>
      `}).join("");return`
      <div class="tf7-ch-summary">
        <div class="tf7-ch-kpis">
          <div class="tf7-ch-kpi">
            <span class="tf7-ch-kpi-lbl">Tamir İlerlemesi</span>
            <span class="tf7-ch-kpi-val">${i.solvedRepairCount} / ${E.length}</span>
          </div>
          <div class="tf7-ch-kpi">
            <span class="tf7-ch-kpi-lbl">Mühendislik Puanı</span>
            <span class="tf7-ch-kpi-val">${i.totalPoints}</span>
          </div>
          <div class="tf7-ch-kpi">
            <span class="tf7-ch-kpi-lbl">Unvan / Rozet</span>
            <span class="tf7-ch-kpi-val">${b(i.rank.badge)} · ${b(i.rank.title)}</span>
          </div>
        </div>
        <div class="tf7-ch-filters">${d}</div>
      </div>
      <div class="tf7-ch-grid">${v}</div>
    `}function oe(i){let{dateKey:l,challenge:p}=T(new Date),d=i.streak.lastSolvedDate===l,v=new Set(i.streak.history||[]),s=[];for(let f=6;f>=0;f--){let x=new Date;x.setDate(x.getDate()-f);let F=z(x),S=x.toLocaleDateString("tr-TR",{weekday:"short"}),m=v.has(F);s.push(`
        <div class="tf7-ch-day${m?" done":""}${F===l?" today":""}" title="${F}">
          <div>${b(S)}</div>
          <div style="margin-top:2px;">${m?"✓":x.getDate()}</div>
        </div>
      `)}return`
      <div class="tf7-ch-daily-wrap">
        <div class="tf7-ch-box" style="border-left:4px solid ${d?"#16A34A":"var(--tf7-orange, #0F6B63)"};">
          <div class="tf7-ch-card-top">
            <span>GÜNÜN BULMACASI · ${b(R(new Date))}</span>
            ${d?'<span class="tf7-ch-pill-ok">BUGÜN TAMAMLANDI ✓</span>':`<span class="tf7-ch-pill-pts">+${p.points} PUAN</span>`}
          </div>
          <div style="font-size:18px;font-weight:800;color:var(--tf7-ink,#15171A);">${w(p.title)}</div>
          <div style="font-family:var(--tf7-mono,monospace);font-size:11px;color:var(--tf7-mut,#50565E);">
            ${p.grade}. Sınıf · ${b(p.code)}
          </div>
          <div style="font-size:13px;line-height:1.5;color:var(--tf7-ink2,#32373D);">
            ${w(p.symptom)}
          </div>
          <div style="margin-top:6px;">
            <button type="button" class="tf7-ch-btn${d?" success":""}" data-load-daily="1">
              ${d?"Günün Bulmacasını Tekrar Aç":"Günün Bulmacasını Yükle"}
            </button>
          </div>
        </div>

        <div class="tf7-ch-box">
          <div class="tf7-ch-card-top">
            <span>GÜNLÜK SERİ (STREAK)</span>
            <span>HAVUZ: ${I.length} GÖREV</span>
          </div>
          <div class="tf7-ch-kpis" style="margin:4px 0;">
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">Güncel Seri</span>
              <span class="tf7-ch-kpi-val" style="font-size:22px;color:var(--tf7-orange,#0F6B63);">${i.streak.count} Gün</span>
            </div>
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">En İyi Seri</span>
              <span class="tf7-ch-kpi-val" style="font-size:22px;">${i.streak.best} Gün</span>
            </div>
          </div>
          <div style="font-family:var(--tf7-mono,monospace);font-size:10px;text-transform:uppercase;color:var(--tf7-mut,#50565E);">
            Son 7 Günlük Aktivite
          </div>
          <div class="tf7-ch-week">${s.join("")}</div>
          <div style="font-size:11.5px;color:var(--tf7-mut,#50565E);line-height:1.45;margin-top:4px;">
            Her takvim gününde 14 görevlik havuzdan deterministik yeni bir bulmaca seçilir. Arka arkaya günlerde çözerek serinizi büyütün.
          </div>
        </div>
      </div>
    `}function se(i){let l=K(q,{studentName:"",schoolClass:""}),p=l.studentName||"",d=l.schoolClass||"";return`
      <div class="tf7-ch-cert-wrap">
        <div class="tf7-ch-box">
          <div class="tf7-ch-card-top">
            <span>SERTİFİKA BİLGİLERİ</span>
            <span>A4 YATAY · PDF</span>
          </div>
          <div class="tf7-ch-field">
            <label for="tf7CertName">Öğrenci Ad Soyad</label>
            <input id="tf7CertName" type="text" placeholder="Örn. Zeynep Kaya" value="${b(p)}" maxlength="64" />
          </div>
          <div class="tf7-ch-field">
            <label for="tf7CertSchool">Okul / Sınıf</label>
            <input id="tf7CertSchool" type="text" placeholder="Örn. Atatürk Anadolu Lisesi · 10-A" value="${b(d)}" maxlength="80" />
          </div>
          <div class="tf7-ch-kpis" style="padding:8px 0 4px;">
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">Tamir</span>
              <span class="tf7-ch-kpi-val">${i.solvedRepairCount}/${E.length}</span>
            </div>
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">Seri</span>
              <span class="tf7-ch-kpi-val">${i.streak.count} Gün</span>
            </div>
            <div class="tf7-ch-kpi">
              <span class="tf7-ch-kpi-lbl">Ziyaret</span>
              <span class="tf7-ch-kpi-val">${i.visitedCount} Deney</span>
            </div>
          </div>
          <button type="button" class="tf7-ch-btn" id="btnPrintCertPdf">
            Sertifikayı Yazdır / PDF Kaydet
          </button>
        </div>

        <div class="tf7-ch-cert-preview">
          <div class="tf7-ch-cert-preview-bar"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-family:'JetBrains Mono',monospace;font-size:10px;color:#0F6B63;font-weight:700;margin-top:4px;">
            <span>TYMM SANAL FİZİK LABORATUARI</span>
            <span style="background:#0F1F23;color:#5EEAD4;padding:2px 7px;border-radius:3px;">${b(i.rank.badge)}</span>
          </div>
          <div style="text-align:center;margin:14px 0 10px;">
            <div style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:0.08em;color:#50565E;">
              LABORATUVAR BAŞARI SERTİFİKASI
            </div>
            <div id="tf7CertPreviewName" style="font-size:22px;font-weight:800;margin:6px 0 2px;border-bottom:2px solid #0F6B63;display:inline-block;padding:0 14px 2px;">
              ${b(p.trim()||"TYMM Fizik Araştırmacısı")}
            </div>
            <div id="tf7CertPreviewSchool" style="font-size:12px;color:#32373D;margin-top:4px;">
              ${b(d.trim()||"TYMM Sanal Fizik Laboratuarı")}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;text-align:center;font-family:'JetBrains Mono',monospace;">
            <div style="background:#ECE9E0;padding:8px 6px;border-top:2px solid #15171A;">
              <div style="font-size:14px;font-weight:700;">${i.solvedRepairCount}/${E.length}</div>
              <div style="font-size:9px;color:#50565E;">TAMİR</div>
            </div>
            <div style="background:#ECE9E0;padding:8px 6px;border-top:2px solid #15171A;">
              <div style="font-size:14px;font-weight:700;">${i.streak.count} GÜN</div>
              <div style="font-size:9px;color:#50565E;">SERİ</div>
            </div>
            <div style="background:#ECE9E0;padding:8px 6px;border-top:2px solid #15171A;">
              <div style="font-size:14px;font-weight:700;">${i.visitedCount}</div>
              <div style="font-size:9px;color:#50565E;">DENEY</div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;font-family:'JetBrains Mono',monospace;font-size:9.5px;color:#50565E;margin-top:12px;padding-top:8px;border-top:1px solid #CFCAC0;">
            <span>${b(R(new Date))}</span>
            <span>${b(i.rank.title)}</span>
          </div>
        </div>
      </div>
    `}function B(){let i=$(),l=A(),{dateKey:p}=T(new Date),d=l.streak.lastSolvedDate===p,v="";g==="repair"?v=ne(l):g==="daily"?v=oe(l):v=se(l),i.innerHTML=`
      <div class="tf7-cm-dialog tf7-ch-dialog">
        <div class="tf7-ch-signal"></div>
        <div class="tf7-cm-header">
          <div>
            <div class="tf7-cm-title">Görevler &amp; Sertifika Merkezi</div>
          </div>
          <button type="button" id="btnCloseChallengeHub" class="tf7-cm-close">Kapat</button>
        </div>
        <div class="tf7-ch-tabs" role="tablist">
          <button type="button" role="tab" aria-selected="${g==="repair"}" class="tf7-ch-tab${g==="repair"?" active":""}" data-ch-tab="repair">
            <span>Bozuk Düzeneği Tamir Et</span>
            <span class="tf7-ch-tab-badge">${l.solvedRepairCount}/10</span>
          </button>
          <button type="button" role="tab" aria-selected="${g==="daily"}" class="tf7-ch-tab${g==="daily"?" active":""}" data-ch-tab="daily">
            <span>Günlük Fizik Bulmacası</span>
            <span class="tf7-ch-tab-badge">${d?"✓":"YENİ"} · ${l.streak.count}G</span>
          </button>
          <button type="button" role="tab" aria-selected="${g==="cert"}" class="tf7-ch-tab${g==="cert"?" active":""}" data-ch-tab="cert">
            <span>Laboratuvar Sertifikası</span>
            <span class="tf7-ch-tab-badge">PDF</span>
          </button>
        </div>
        <div class="tf7-ch-body">${v}</div>
      </div>
    `,i.querySelector("#btnCloseChallengeHub")?.addEventListener("click",D),i.querySelectorAll("[data-ch-tab]").forEach(m=>{m.addEventListener("click",()=>{g=m.getAttribute("data-ch-tab")||"repair",B()})}),i.querySelectorAll("[data-ch-grade]").forEach(m=>{m.addEventListener("click",()=>{u=m.getAttribute("data-ch-grade")||"ALL",B()})}),i.querySelectorAll("[data-load-repair]").forEach(m=>{m.addEventListener("click",()=>{let N=m.getAttribute("data-load-repair"),V=E.find(le=>le.id===N);V&&P(V,{isDaily:!1})})}),i.querySelector("[data-load-daily]")?.addEventListener("click",()=>{let m=T(new Date);P(m.challenge,{isDaily:!0,dateKey:m.dateKey})});let s=i.querySelector("#tf7CertName"),f=i.querySelector("#tf7CertSchool"),x=i.querySelector("#tf7CertPreviewName"),F=i.querySelector("#tf7CertPreviewSchool"),S=()=>{let m=s?.value||"",N=f?.value||"";G(q,{studentName:m,schoolClass:N}),x&&(x.textContent=m.trim()||"TYMM Fizik Araştırmacısı"),F&&(F.textContent=N.trim()||"TYMM Sanal Fizik Laboratuarı")};s?.addEventListener("input",S),f?.addEventListener("input",S),i.querySelector("#btnPrintCertPdf")?.addEventListener("click",()=>{S();let m=ve({studentName:s?.value||"",schoolClass:f?.value||"",stats:A()});n?.(m?"A4 yatay laboratuvar sertifikası yazdırma penceresi açıldı.":"Sertifika penceresi açılamadı. Lütfen tarayıcı açılır pencere (popup) iznini kontrol edin.")})}let M=!1,L=null;function _(i){if(M){if(i.key==="Escape"){i.preventDefault(),i.stopPropagation(),D();return}H(i,o)}}function Y(i){(i==="repair"||i==="daily"||i==="cert")&&(g=i);let l=$();M||(L=j()),M=!0,l.style.display="flex",typeof window<"u"&&window.addEventListener("keydown",_,!0),B(),Z(l,l.querySelector("#btnCloseChallengeHub"))}function D(){let i=M;M=!1,typeof window<"u"&&window.removeEventListener("keydown",_,!0),o&&(o.style.display="none"),i&&J(L),L=null}return{open:Y,close:D,getStats:A,getActiveChallenge:()=>h,clearActiveChallenge:O}}export{I as DAILY_CHALLENGE_POOL,pe as EXTRA_DAILY_CHALLENGES,E as REPAIR_CHALLENGES,ge as createChallengeHubModal,T as getDailyChallenge};
