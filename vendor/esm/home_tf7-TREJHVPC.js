import"./chunk-M6JRQJG2.js";import{b as ot,d as Wt,e as Ce,f as lt,g as Jt,h as Xt,k as ut}from"./chunk-XV5UY3AM.js";import"./chunk-TE7HUFCV.js";import{l as ct,m as dt}from"./chunk-YDTVXCX7.js";import{p as fe,v as Qt}from"./chunk-MWT3ROR5.js";import"./chunk-DRRXYZ42.js";import{c as Ne}from"./chunk-SBYY6KLU.js";import{a as Y,b as ea,f as ta}from"./chunk-WEMGVXSJ.js";var aa={9:{image:"assets/home/stage-cezeri.jpg",alt:"Sıvı mekaniği ve kaldırma kuvveti stüdyo düzeneği",setup:"Tahta blok · 600 kg/m³",before:"Su (1000 kg/m³) → Daha yoğun sıvı",after:"✓ 1200 kg/m³ · Bloğun %50’si batar"},10:{image:"assets/home/bento-daily.jpg",alt:"Hassas ölçüm ve elektrik laboratuvarı stüdyo düzeneği",setup:"Sabit direnç · R = 4 Ω",before:"Gerilim: 6 V → 12 V · Akım: ?",after:"✓ Akım 2× · 1,5 A → 3,0 A"},11:{image:"assets/home/bento-resume.jpg",alt:"Cam prizma ve lazer ışını stüdyo optik fotoğrafı",setup:"Cam (1,5) → Hava (1,0)",before:"Gelme açısı: 45° · Dışarı çıkar mı?",after:"✓ Tam yansıma · Sınır açısı 41,8°"},12:{image:"assets/home/stage-prism.jpg",alt:"Optik prizmada ışık tayfı ve foton enerjisi stüdyo fotoğrafı",setup:"Sodyum (Na) · λ = 620 nm",before:"Foton: 2,00 eV · Şiddet artarsa?",after:"✓ Akım: 0 mA · Eşik: 2,28 eV"}};function ra(S,k=null){let E=k?.figure||aa[S]||aa[11];return`
    <div class="study-figure-stage">
      <img class="study-figure-photo" src="${E.image}" alt="${E.alt}" loading="eager" decoding="async" />
      <div class="study-figure-scrim" aria-hidden="true"></div>
      <div class="study-figure-hud">
        <span class="study-figure-pill is-setup">${E.setup}</span>
        <span class="study-figure-pill is-measure before-answer">${E.before}</span>
        <span class="study-figure-pill is-reveal after-answer">${E.after}</span>
      </div>
    </div>`}var sa=`
  <svg class="guide-mouth" viewBox="0 0 512 1024" aria-hidden="true">
    <defs>
      <radialGradient id="guideCheek">
        <stop stop-color="white" offset=".69"/><stop stop-color="white" stop-opacity="0" offset="1"/>
      </radialGradient>
      <mask id="guideFeather">
        <ellipse cy="7" rx="37" ry="17" fill="url(#guideCheek)"/>
      </mask>
      <linearGradient id="guideSkin">
        <stop stop-color="#894931"/><stop offset=".54" stop-color="#e6a079"/>
        <stop offset=".8" stop-color="#f4b487"/><stop offset="1" stop-color="#c4835d"/>
      </linearGradient>
      <linearGradient id="guideSmile" x2="0" y2="1">
        <stop stop-color="#3b1616"/><stop offset="1" stop-color="#8f3732"/>
      </linearGradient>
      <linearGradient id="guideEnamel">
        <stop stop-color="#a87159"/><stop offset=".24" stop-color="#fff4e3"/>
        <stop offset=".76" stop-color="#fff9ed"/><stop offset="1" stop-color="#ad725a"/>
      </linearGradient>
    </defs>
    <g transform="translate(197 198) rotate(-7)">
      <rect x="-37" y="-10" width="74" height="34" fill="url(#guideSkin)" mask="url(#guideFeather)"/>
      <g class="guide-lips" style="filter:blur(.65px)">
        <clipPath id="guideOralClip"><path id="guideOralShape" class="guide-opening"/></clipPath>
        <path class="guide-lower" fill="none" stroke="#b55542" stroke-width="3" opacity=".72"/>
        <use href="#guideOralShape" fill="url(#guideSmile)" stroke="#723625" stroke-width="2.3"/>
        <g clip-path="url(#guideOralClip)">
          <ellipse class="guide-tongue" rx="11" ry="6" fill="#ce7269"/>
          <rect class="guide-bottom-teeth" x="-16" width="32" height="6" fill="#dfbfa4"/>
          <path class="guide-teeth" fill="url(#guideEnamel)"/>
        </g>
      </g>
    </g>
  </svg>`,mt=`
  <svg class="guide-eyes" viewBox="0 0 512 660" aria-hidden="true">
    <defs>
      <radialGradient id="guideVisor">
        <stop stop-color="#0c222b" offset=".73"/><stop stop-color="#0c222b" stop-opacity="0" offset="1"/>
      </radialGradient>
    </defs>
    <ellipse cx="191" cy="283" rx="42" ry="33" fill="url(#guideVisor)"/>
    <ellipse cx="302" cy="271" rx="34" ry="32" fill="url(#guideVisor)"/>
    <g class="guide-leds" fill="#bcffff" stroke="#52faff" stroke-width="3">
      <path d="M163 296 C165 257 214 256 219 291 Q219 297 213 294 Q191 281 170 300 Q163 303 163 296Z"/>
      <path d="M280 282 C281 250 316 245 324 279 Q325 285 319 281 Q302 270 286 286 Q280 290 280 282Z"/>
    </g>
  </svg>`,Le=[22,0,0,0,0,0],pt=[20,0,.08,0,0,0],ia={_:Le,a:[22,16,.18,4,0,0],e:[24,11,.06,4,0,0],ı:[18,6,.14,2,0,0],i:[25,6,0,3,0,1],o:[14,13,.94,.5,0,0],ö:[16,10,.83,1.5,0,0],u:[10,7,1,0,0,0],ü:[12,6,.94,.8,0,0]};for(let[S,k]of[["mbp",pt],["fv",[20,4,.07,4,0,0]],["sz",[23,5,.08,2.5,0,1.5]],["şçcj",[15,6,.65,3,0,1]],["tdn",[20,5,.1,2.5,.65,0]],["lr",[20,8,.12,2.5,1,0]],["kghy",[20,8,.1,2,0,0]]])for(let E of S)ia[E]=k;var ht=(S,k,E)=>S.map((M,x)=>M+(k[x]-M)*E);function Ra(S){let k=[{time:0,shape:Le}];for(let E=0;E<S.length;E++){let M=S[E];if(M===".")continue;let x=k.at(-1),H=M==="ğ"?x.shape:ia[M],D=E*20;x.time>D-40&&k.length>1&&(x.time=Math.max(k.at(-2).time+35,D-30)),k.push({time:Math.max(D,x.time+35),letter:M,shape:H})}for(let E=1;E<k.length-1;E++){let M=k[E];if("kghyrlntd".includes(M.letter)){let x=ht(k[E-1].shape,k[E+1].shape,.65),H="kghy".includes(M.letter)?.58:.25;M.shape=ht(M.shape,x,H)}}return k.push({time:Math.max(k.at(-1).time+40,S.length*20),shape:Le}),k}function Ba(S,k){let E=k+15,M=S.findIndex(ae=>ae.time>E);if(M<0)return Le;let x=S[M-1],H=S[M],D=H.time-x.time,B=Math.min(92,D),A=x.time+(D-B)*(H.shape===Le?0:x.shape===Le?1:.5),F=Math.min(1,Math.max(0,(E-A)/B));return x.shape===pt&&(F=Math.max(0,(F-.22)/.78)),H.shape===pt&&(F=Math.min(1,F/.78)),ht(x.shape,H.shape,F*F*(3-2*F))}function Fa(S){let k=S.querySelector(".guide-opening"),E=S.querySelector(".guide-lower"),M=S.querySelector(".guide-teeth"),x=S.querySelector(".guide-bottom-teeth"),H=S.querySelector(".guide-tongue");return([D,B,A,F,ae,ye])=>{let K=7-B*.39-F*.36,I=K+B,z=K-3.6*(1-A)+B*A*.47,J=D*(.48+.07*A),j=D*(.75+.25*A),X=N=>z+(N-z)*(.78-.23*A),U=N=>`M${-D} ${z} C${-j} ${X(N)} ${-J} ${N} 0 ${N}
      C${J} ${N} ${j} ${X(N)} ${D} ${z}`;k.setAttribute("d",U(K)+` C${j} ${X(I)} ${J} ${I} 0 ${I}
      C${-J} ${I} ${-j} ${X(I)} ${-D} ${z}Z`),E.setAttribute("d",U(I+1.6+A)),M.setAttribute("d",`M-20 -5 H20 V${K-2} Q0 ${K+F*2+2} -20 ${K-2}Z`),M.style.opacity=Math.min(1,F),x.setAttribute("y",I-ye),H.setAttribute("cy",I+2+A*3-ae*B*.56)}}function na(S,k,E){let M=ea[E];if(!M||!k?.src.split("?")[0].endsWith("/ekin/"+E+".mp3"))return;let x=S.querySelector(".campus-ekin-stage"),H=Ra(M.cues||""),D=Fa(x.querySelector(".guide-lips")),B=x.querySelector(".guide-leds"),A=S.querySelectorAll("#efHeroMessage [data-turn]"),F=Y[E].dialogue,ae=matchMedia("(prefers-reduced-motion: reduce)"),{step:ye,starts:K,levels:I}=M,z=U=>parseInt(I[U]||"0",16)/15,J,j=-1;function X(){let U=k.currentTime*1e3,N=K.findLastIndex(oe=>oe<=U);if(N!==j&&(A[j]?.classList.remove("is-speaking"),j=N,A[j]?.classList.add("is-speaking"),x.dataset.speaker=F?.[j]?.speaker??"Ekin"),!ae.matches)if(x.dataset.speaker==="FİZ"){let oe=Math.max(0,U/ye-.5),Q=Math.floor(oe),Me=z(Q)+(z(Q+1)-z(Q))*(oe-Q),re=Math.min(1,(z(Q-2)+z(Q-1)+2*Me+z(Q+1)+z(Q+2))/4);B.style.opacity=.32+.68*re,B.style.transform=`scaleY(${.13+re})`}else D(Ba(H,U));J=requestAnimationFrame(X)}return X(),()=>{cancelAnimationFrame(J),delete x.dataset.speaker,A[j]?.classList.remove("is-speaking")}}var ft="tymm_home_design_v1",Ve="tymm_home_tone_v1",Ke="iki-kanatli-ansiklopedi",oa=Ke,la=Object.freeze({signature:"Merak Akışı"}),ca=Object.freeze({id:Ke,name:"Merak Akışı",shortName:"Merak Akışı",archetype:"signature",category:"signature",surface:"light",defaultSurface:"light",tone:"light",layout:"signature",heroMode:"signature",showBench:!1,showDiscovery:!1,tagline:"Öğrenci odaklı merak soruları, Ekin & FİZ sesli rehberi, Keşif Mekânları ve canlı 2B Deney Dolabı",fontPair:"Plus Jakarta Sans + JetBrains Mono",palette:["#f2f7f4","#ffffff","#11332b","#f95738","#f4d35e"]});function da(){return ca}function gt(){return ca}var yt='<svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 2.25 L20.03 6.28 L25.72 6.28 L25.72 11.97 L29.75 16 L25.72 20.03 L25.72 25.72 L20.03 25.72 L16 29.75 L11.97 25.72 L6.28 25.72 L6.28 20.03 L2.25 16 L6.28 11.97 L6.28 6.28 L11.97 6.28 Z"/><ellipse cx="16" cy="16" rx="9" ry="3.85" transform="rotate(45 16 16)"/><ellipse cx="16" cy="16" rx="9" ry="3.85" transform="rotate(-45 16 16)"/><circle cx="16" cy="16" r="1.75" fill="var(--rs-accent, #D8AD55)" stroke="none"/></svg>';var ge=Object.freeze({backArrow:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8 H3.25 M7.25 4 L3.25 8 L7.25 12"/></svg>',arrowRight:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8 H12.75 M8.75 4 L12.75 8 L8.75 12"/></svg>',arrowUpRight:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 11.5 L11.5 4.5 M6 4.5 H11.5 V10"/></svg>',panelToggle:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2.75" width="12" height="10.5" rx="1.75"/><path d="M9.75 2.75 V13.25"/></svg>',expand:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5 H13.5 V6.5 M13.25 2.75 L9.25 6.75 M6.5 13.5 H2.5 V9.5 M2.75 13.25 L6.75 9.25"/></svg>',shrink:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.75 V6.5 H13.25 M13.5 2.5 L9.5 6.5 M6.5 13.25 V9.5 H2.75 M2.5 13.5 L6.5 9.5"/></svg>',sun:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="2.45"/><path d="M12.75 8 L13.85 8 M11.36 11.36 L12.14 12.14 M8 12.75 L8 13.85 M4.64 11.36 L3.86 12.14 M3.25 8 L2.15 8 M4.64 4.64 L3.86 3.86 M8 3.25 L8 2.15 M11.36 4.64 L12.14 3.86"/></svg>',moon:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.41 9.56 A5.45 5.45 0 1 1 6.74 2.89 A4.95 4.95 0 0 0 13.41 9.56 Z"/></svg>'}),ua=Object.freeze([Object.freeze({action:"city",title:"Lise Kampüsü",caption:"Bilim Lisesi, Teknoloji Vadisi ve Fizik Parkı",image:"assets/home/turkiye-relief-stage.jpg",alt:"Lise Kampüsü görünümü"}),Object.freeze({action:"museum",title:"Bilim İnsanları Müzesi",caption:"50 bilim insanının hayatı ve portre galerisi",image:"assets/home/cezeri-book-stage.jpg",alt:"Bilim İnsanları Müzesi görünümü"}),Object.freeze({action:"tua",title:"Uzay Ajansı",caption:"Görev merkezi, uydu yörüngeleri ve uzay fiziği",image:"assets/home/tua-space-stage.jpg",alt:"Uzay Ajansı görünümü"}),Object.freeze({action:"ty100",title:"Teknoloji Müzesi",caption:"Mühendislik, havacılık ve modern teknoloji galerisi",image:"assets/home/tech-museum-stage.jpg",alt:"Teknoloji Müzesi görünümü"})]),pa=Object.freeze([Object.freeze({id:"ibnul-heysem",name:"İbnü'l-Heysem",years:"965–1040",field:"Optik",portrait:"assets/scientists/portraits/ibnul-heysem.jpg",simCode:"FİZ.11.3.5",simTitle:"Snell Yasası ve Tam Yansıma",grade:"11",summary:"Işığın kırılmasını ve gözün görme mekanizmasını deneyle kanıtladı."}),Object.freeze({id:"el-cezeri",name:"El-Cezeri",years:"1136–1206",field:"Mekanik",portrait:"assets/scientists/portraits/el-cezeri.jpg",simCode:"FİZ.12.1.1",simTitle:"Tork ve Dönme Dengesi",grade:"12",summary:"Krank, dişli ve su gücüyle çalışan dengeli mekanizmalar tasarladı."}),Object.freeze({id:"arsimet",name:"Arşimet",years:"MÖ 287–212",field:"Akışkanlar",portrait:"assets/scientists/portraits/arsimet.jpg",simCode:"FİZ.9.3.5",simTitle:"Kaldırma Kuvvetini Etkileyen Değişkenler (Arşimet İlkesi)",grade:"9",summary:"Sıvı içindeki cismin taşırdığı ağırlıkla kaldırma kuvvetini ilişkilendirdi."}),Object.freeze({id:"ali-kuscu",name:"Ali Kuşçu",years:"1403–1474",field:"Gök mekaniği",portrait:"assets/scientists/portraits/ali-kuscu.jpg",simCode:"FİZ.11.1.9",simTitle:"Düzgün Çembersel Hareket: Yörünge ve Hız Vektörü",grade:"11",summary:"Gök cisimlerinin dönme hareketlerini gözlem ve matematikle inceledi."}),Object.freeze({id:"galileo",name:"Galileo Galilei",years:"1564–1642",field:"Hareket",portrait:"assets/scientists/portraits/galileo.jpg",simCode:"FİZ.11.1.3-egik",simTitle:"İki Boyutta Hareket: Eğik (Serbest Düşme)",grade:"11",summary:"Yatay ve düşey hareketin birbirinden bağımsız parabol çizdiğini gösterdi."}),Object.freeze({id:"newton",name:"Isaac Newton",years:"1643–1727",field:"Optik ve mekanik",portrait:"assets/scientists/portraits/newton.jpg",simCode:"FİZ.11.3.8",simTitle:"Prizmalar ve Birleşik Sistemlerde Işın Yolu",grade:"11",summary:"Beyaz ışığın cam prizmada farklı kırılan renklerden oluştuğunu gösterdi."}),Object.freeze({id:"faraday",name:"Michael Faraday",years:"1791–1867",field:"Elektromanyetizma",portrait:"assets/scientists/portraits/faraday.jpg",simCode:"FİZ.11.2.11",simTitle:"İndüksiyon Akımı ve İndüksiyon Gerilimi (Faraday–Lenz Yasaları)",grade:"11",summary:"Değişen manyetik akının iletken telde elektrik akımı ürettiğini keşfetti."}),Object.freeze({id:"marie-curie",name:"Marie Curie",years:"1867–1934",field:"Çekirdek fiziği",portrait:"assets/scientists/portraits/marie-curie.jpg",simCode:"FİZ.12.4.8-radyoaktivite",simTitle:"Nükleer Enerji ve Radyasyon (Radyoaktif Bozunma ve Yarı Ömür)",grade:"12",summary:"Kendiliğinden ışıma süreçlerini ölçerek radyoaktivite kavramını tanımladı."}),Object.freeze({id:"einstein",name:"Albert Einstein",years:"1879–1955",field:"Kuantum fiziği",portrait:"assets/scientists/portraits/einstein.jpg",simCode:"FİZ.12.4.2",simTitle:"Fotoelektrik Etki ve Foton (Fotoelektrik Olayı)",grade:"12",summary:"Fotoelektrik etkiyi ışığın enerji paketleriyle açıkladı."}),Object.freeze({id:"feza-gursey",name:"Feza Gürsey",years:"1921–1992",field:"Parçacık fiziği",portrait:"assets/scientists/portraits/feza-gursey.jpg",simCode:"FİZ.12.4.6",simTitle:"Standart Model ve Parçacıklar",grade:"12",summary:"Parçacık fiziğinde simetri gruplarının matematiksel yapısına öncülük etti."})]),kt=Object.freeze({grid:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.25" y="2.25" width="4.5" height="4.5" rx="1"/><rect x="9.25" y="2.25" width="4.5" height="4.5" rx="1"/><rect x="2.25" y="9.25" width="4.5" height="4.5" rx="1"/><rect x="9.25" y="9.25" width="4.5" height="4.5" rx="1"/></svg>',list:'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="2.75" cy="4.25" r="0.85" fill="currentColor" stroke="none"/><circle cx="2.75" cy="8" r="0.85" fill="currentColor" stroke="none"/><circle cx="2.75" cy="11.75" r="0.85" fill="currentColor" stroke="none"/><path d="M5.75 4.25 H13.5 M5.75 8 H13.5 M5.75 11.75 H13.5"/></svg>'});var Ze="FİZ.10.2.4",Ia="FİZ.12.1.4",fa="tymm_home_catalog_view_v1",vt=[{key:"all",label:"Tümü"},{key:"9",label:"9. Sınıf"},{key:"10",label:"10. Sınıf"},{key:"11",label:"11. Sınıf"},{key:"12",label:"12. Sınıf"},{key:"deepening",label:"Derinleşme"},{key:"enrichment",label:"Zenginleştirme"},{key:"support",label:"Destekleme"},{key:"plan",label:"★ Ders Planım"},{key:"recent",label:"Son İncelenenler"}],Ye={9:"var(--g9)",10:"var(--g10)",11:"var(--g11)",12:"var(--g12)",deepening:"#70C9FF",enrichment:"#F59E0B",support:"#0EA5E9"},ja=ut("hero-default",{mood:"idle",width:128,height:165,decorative:!1,animated:!1}),Pa='<svg class="search-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.8"/><path d="M13.4 13.4L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',Na='<svg class="icon-arrow" viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true"><path d="M3.5 8H12.5M9 4.5L12.5 8L9 11.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',bt='<svg class="icon-play" viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M4.5 3.2L12.6 8L4.5 12.8V3.2Z"/></svg>',ha='<svg class="theme-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="3.6" stroke="currentColor" stroke-width="1.7"/><path d="M10 2.5V4.3M10 15.7V17.5M2.5 10H4.3M15.7 10H17.5M4.7 4.7L6 6M14 14L15.3 15.3M15.3 4.7L14 6M6 14L4.7 15.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',ma='<svg class="theme-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><path d="M16.2 12.6A6.5 6.5 0 0 1 7.4 3.8a6.8 6.8 0 1 0 8.8 8.8Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',Va='<svg viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><path d="M7.5 3.2H12.5M8.5 3.2V7.8L4.7 14.3A1.7 1.7 0 0 0 6.2 16.8H13.8A1.7 1.7 0 0 0 15.3 14.3L11.5 7.8V3.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.4 12.6H13.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',Ka='<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M5.5 3.8A1.3 1.3 0 0 1 6.8 2.5H13.2A1.3 1.3 0 0 1 14.5 3.8V17L10 13.7L5.5 17V3.8Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';var Za='<img class="bento-art-img" src="assets/home/bento-daily.jpg" alt="" loading="lazy" decoding="async" />',Ya='<img class="bento-art-img" src="assets/home/bento-resume.jpg" alt="" loading="lazy" decoding="async" />',Ua='<img class="bento-art-img" src="assets/home/bento-city.jpg" alt="" loading="lazy" decoding="async" />';function Qa(){try{let S=window.localStorage?.getItem(ft),k=da(S);if(k)return k.id}catch{}return oa}function Wa(S){try{window.localStorage?.setItem(ft,S)}catch{}}function Ja(){try{return window.localStorage?.getItem(Ve)==="inverted"?"inverted":""}catch{}return""}function St(S){try{S==="inverted"?window.localStorage?.setItem(Ve,"inverted"):window.localStorage?.removeItem(Ve)}catch{}}function g(S){return String(S??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}function Xa(){try{let S=window.localStorage?.getItem(fa);if(S==="list"||S==="grid")return S}catch{}return"grid"}function er(S){try{(S==="list"||S==="grid")&&window.localStorage?.setItem(fa,S)}catch{}}function Ue(){return typeof window<"u"&&typeof window.matchMedia=="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches}function qr({rootEl:S,getSims:k,getAppState:E,getCatalogueMetadata:M,getCurriculumLabel:x,getVisitedSims:H,getVisitedCodes:D,getLastVisitedSim:B,onSelectSim:A,onOpenFair:F,onTogglePlan:ae,onOpenSandbox:ye,onOpenMissions:K,onResumeLastSim:I,onOpenCity:z,onOpenCampus:J,onOpenMuseum:j,onOpenTua:X,onOpenTy100:U,onPreloadCity:N,onPreloadMuseum:oe,onToggleTheme:Q}){let Me=!1,re=null,le="idle",W="efHero",ke,ve="all",Ae=!1,a=null,G=gt(Qa()),wt=G.legacyLayout,Z=Ja(),ce=Xa(),Qe=0,se=-1,O=-1,Et="tymm_home_grade_v1",We="tymm_home_guide_collapsed_v1",Je=new Set(["all","9","10","11","12"]),He={9:0,10:0,11:0,12:0},$=!1,ee=!0,de=[],V=!1,qt=!1,be=null;try{$=window.localStorage?.getItem("tymm_home_class_mode_v1")==="1",V=window.localStorage?.getItem(We)==="1"}catch{$=!1,V=!1}function xt(){try{let e=window.localStorage?.getItem(Et);return e&&Je.has(e)?e:"all"}catch{return"all"}}function ga(e){if(Je.has(e))try{window.localStorage?.setItem(Et,e)}catch{}}function ya(){return!!(G?.isSignature||G?.id===Ke)}function ka(){}let ue=null,Xe=null;function Ge({restoreFocus:e=!1}={}){if(!a){ue=null;return}let t=ue;a.querySelectorAll(".tf7-theme-dd.is-open").forEach(r=>{r.classList.remove("is-open","align-left"),r.querySelector(".tf7-dd-btn")?.setAttribute("aria-expanded","false");let s=r.querySelector(".tf7-dd-menu");s&&(s.hidden=!0)}),ue=null,e&&t&&t.querySelector(".tf7-dd-btn")?.focus()}function tr(e,{focusActive:t=!1}={}){if(!e)return;Ge();let r=e.querySelector(".tf7-dd-btn"),s=e.querySelector(".tf7-dd-menu");if(!r||!s)return;s.hidden=!1,e.classList.add("is-open"),r.setAttribute("aria-expanded","true"),ue=e;let i=s.getBoundingClientRect();i.left<8?e.classList.add("align-left"):i.right>window.innerWidth-8&&e.classList.remove("align-left");let o=s.querySelector(".tf7-dd-opt.is-active")||s.querySelector(".tf7-dd-opt");o?.scrollIntoView({block:"nearest"}),t&&o?.focus()}function Ct(e){ue&&(ue.contains(e.target)||Ge())}let et=null;function va(){et||(et=window.setTimeout(()=>{et=null,tt()},60))}function tt(){if(!a)return;let e=a.querySelector("#homeGrid");if(!e)return;let t=e.querySelectorAll(".home-card"),r=typeof window<"u"?window.innerHeight:1e3;t.forEach(s=>{let i=s.getBoundingClientRect();if(i.bottom<-160||i.top>r+240)return;let o=s.querySelector(".unit-canvas-slot"),u=at.get(o);if(!o||!u)return;let d=ze(o);d&&Re(d,u)})}function ba(e,{persist:t=!0}={}){let r=e==="list"?"list":"grid";if(ce=r,t&&er(r),!a)return;let s=a.querySelector("#homeGrid");s&&(s.dataset.view=r),a.querySelectorAll("[data-catalog-view]").forEach(i=>{let o=i.dataset.catalogView===r;i.classList.toggle("active",o),i.setAttribute("aria-pressed",String(o))}),typeof window<"u"&&window.requestAnimationFrame(()=>tt())}let pe=null,at=new WeakMap,ie=new Map,Oe=null,_e="";function Se(){let e=G.defaultSurface==="light"?"light":"dark";return Z==="inverted"?e==="dark"?"light":"dark":e}function rt(){return Se()==="dark"?"midnight":"okul-lab"}function st(){return typeof window>"u"?2:Math.min(2,Math.max(1.5,Number(window.devicePixelRatio)||1.5))}function Sa(){if(Oe)return Oe;if(typeof document>"u")return null;let e=st(),t=768,r=432,s=document.createElement("canvas");s.width=Math.round(t*e),s.height=Math.round(r*e);let i=new Qt(s);return i.dpr=e,i.width=t,i.height=r,i.insets={top:8,right:8,bottom:8,left:8},i.theme=rt(),i.showGrid=!0,i.showVectors=!0,i.showLabels=!0,i.reducedMotion=!0,i.onMaterialReady=()=>{_e?ie.delete(_e):ie.clear(),typeof window<"u"&&va()},Oe=i,Oe}function ze(e){if(!e)return null;let t=st(),r=e.getBoundingClientRect?.(),s=Math.round(r?.width||e.clientWidth||360),i=Math.round(r?.height||e.clientHeight||202),o=Math.max(320,s),u=Math.max(180,i),d=Math.round(o*t),h=Math.round(u*t),m=e.querySelector("canvas.unit-canvas");return m?(Math.abs(m.width-d)>8||Math.abs(m.height-h)>8)&&(m.width=d,m.height=h):(m=document.createElement("canvas"),m.className="unit-canvas",m.width=d,m.height=h,m.setAttribute("aria-hidden","true"),e.appendChild(m)),m}function Re(e,t){if(!e||!t)return;let r=t.sim,s=e.getContext("2d");if(!s)return;s.imageSmoothingEnabled=!0,s.imageSmoothingQuality="high";let i=rt(),o=r?.code?`${i}|${r.code}|${e.width}x${e.height}`:"";if(o&&ie.has(o)){let d=ie.get(o);s.clearRect(0,0,e.width,e.height),s.drawImage(d,0,0,e.width,e.height),t.drawnOnce=!0,t.theme=i;return}if(r&&typeof r.render2D=="function"){let d=Sa();if(d)try{let h={t:0,finished:!1};if(Array.isArray(r.screens)&&r.screens.length>0&&(h.activeScreen=r.screens[0].id),(r.controls||[]).forEach(L=>{h[L.id]=L.default}),typeof r.init=="function"&&r.init(h),typeof r.update=="function")for(let L=0;L<15&&(h.t+=.03,r.update(h,.03),!h.finished);L++);let m=st(),b=768,p=432;d.dpr=m,d.width=b,d.height=p,d.theme=i,d.canvas.width=Math.round(b*m),d.canvas.height=Math.round(p*m),d.insets={top:10,right:10,bottom:10,left:10},d.zoom=1,d.panX=0,d.panY=0,d.frameOffsetWorld={x:0,y:0},d.showVectors=!0,d.showFBD=!1,d.showRayDecomp=!1,d.showRuler=!1,d.showProtractor=!1,_e=o,d.beginFrame(),r.render2D(d,h),d.endFrame(),_e="";let q=document.createElement("canvas");q.width=e.width,q.height=e.height;let _=q.getContext("2d");if(_){_.imageSmoothingEnabled=!0,_.imageSmoothingQuality="high";let L=d.canvas.width,n=d.canvas.height,l=L/Math.max(1,n),v=q.width/Math.max(1,q.height),w=0,c=0,f=L,y=n;l>v?(f=n*v,w=(L-f)*.5):(y=L/v,c=(n-y)*.5),_.drawImage(d.canvas,w,c,f,y,0,0,q.width,q.height),o&&(ie.set(o,q),ie.size>96&&ie.delete(ie.keys().next().value)),s.clearRect(0,0,e.width,e.height),s.drawImage(q,0,0,e.width,e.height),t.drawnOnce=!0,t.theme=i;return}}catch{}}let u=i==="dark"||i==="midnight"||i==="chalkboard"||i==="blueprint"||i==="monochrome-pure";s.fillStyle=u?"#0B1220":"#F4F8F7",s.fillRect(0,0,e.width,e.height),t.drawnOnce=!0,t.theme=i}function Be(){let e=k?.()||[];return e.length?e.find(t=>t.code===Ze)||e[0]:null}function Lt(){let e=B?.();if(e)return{sim:e,isResume:!0};let t=k?.()||[];return t.length?{sim:t.find(s=>s.code===Ia)||t.find(s=>s.code!==Ze)||t[0],isResume:!1}:{sim:null,isResume:!1}}function Mt(){let e=Be();e&&A?.(e)}function At(e,t){return`
      <div class="ef-audio-controls">
        <button type="button" id="${e}Audio" data-state="idle" aria-describedby="${t}">
          <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path class="ef-play" d="M3 2v12l11-6z"/>
            <path class="ef-pause" d="M3 2h4v12H3zm6 0h4v12H9z"/>
          </svg>
          <span>Ekin’den dinle</span>
        </button>
        <button type="button" id="${e}Stop" class="ef-audio-stop" hidden aria-label="Anlatımı durdur" title="Anlatımı durdur">
          <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2"/></svg>
        </button>
      </div>`}let Tt;function Dt(e,t){if(Tt?.(),W==="efHero"){let i=e==="playing"||e==="paused";Y[ve]?.dialogue?.forEach((o,u)=>{if(!o.displayText)return;let d=a.querySelector(`#efHeroMessage [data-turn="${u}"] [data-phrase]`);d&&(d.textContent=i?o.text:o.displayText)})}Tt=e==="playing"&&W==="efHero"?na(a,t,ve):void 0,le=e;let r=a.querySelector("#"+W+"Audio");r.dataset.state=e;let s={idle:"Ekin’den dinle",loading:"İptal et",playing:"Duraklat",paused:"Devam et",ended:"Tekrar dinle",error:"Tekrar dene"};r.querySelector("span").textContent=s[e],a.querySelector("#"+W+"Stop").hidden=e!=="playing"&&e!=="paused",a.querySelector("#"+W+"AudioStatus").textContent=e==="error"?"Ses başlatılamadı. Cihazındaki Türkçe ses ayarlarını kontrol et.":e==="loading"?"Ses hazırlanıyor…":""}function P(){le!=="idle"&&(le==="ended"||le==="error"?Dt("idle"):re.stop(!0))}function wa(e){if(e!==W&&(P(),W=e),le==="loading")return P();if(le==="playing"||le==="paused")return re.togglePause();if(re??=ta({onPlaybackChange:Dt}),e==="dossier"){let t=a.querySelector("#btnDossierLaunch").dataset.dossierCode,r=k?.()?.find(s=>s.code===t);r&&re.narratePreview(r)}else{let t=Y[ve]||Y.all;re.narrateGuide(t.text,ve)}}function $t(e,t){return e.dialogue?e.dialogue.map((r,s)=>{let i=r.speaker===e.dialogue[s-1]?.speaker?" ":`${s?"<br>":""}<strong>${g(r.speaker)}</strong> · `;return`<span data-turn="${s}">${i}<span data-phrase>${g(r.displayText??r.text)}</span></span>`}).join(""):g(e.text.replace("{COUNT}",String(t)))}let Te={all:[{code:"FİZ.11.3.8",topic:"11. Sınıf · Optik",title:"Beyaz ışık prizmada neden renklere ayrılır?",desc:"Camdan çıkan renkleri incele ve ikinci prizmayla yeniden birleştir.",values:{screen:"dispersion"},image:"assets/home/stage-prism.jpg"},{code:"FİZ.11.1.10-kepler",topic:"11. Sınıf · Yörünge Hareketi",title:"Gezegen Güneş’e yaklaştıkça sürati nasıl değişir?",desc:"Eliptik yörüngede en yakın ve en uzak noktalardaki hızları karşılaştır.",image:"assets/home/tua-space-stage.jpg"},{code:"FİZ.12.3.2",topic:"12. Sınıf · Dalgalar",title:"İki dalga karşılaşınca neden desen oluşturur?",desc:"İki kaynağın arasını açıp düğüm çizgilerini izle.",image:"assets/home/stage-wave.jpg"}],9:[{code:"FİZ.9.3.3",topic:"9. Sınıf · Sıvı Basıncı",title:"Sıvı basıncıyla çalışan düzenek nasıl denge kurar?",desc:"Pascal ilkesiyle küçük kuvvetten büyük kaldırma gücü elde et.",image:"assets/home/stage-pendulum.jpg"},{code:"FİZ.9.2.1-kumpas",topic:"9. Sınıf · Ölçme",title:"Kumpas ve mikrometreyle aynı boyutu nasıl ölçersin?",desc:"Hassas ölçüm araçlarıyla milimetrenin altındaki farkı test et.",image:"assets/home/bento-daily.jpg"}],10:[{code:"FİZ.10.4.5",topic:"10. Sınıf · Su Dalgaları",title:"Dalgalar sığlaşan kıyıda neden yavaşlar?",desc:"Derinlik farkında dalga boyu ve kırılma açısının değişimini gözlemle.",image:"assets/home/stage-wave.jpg"},{code:"FİZ.10.2.4",topic:"10. Sınıf · Mekanik Enerji",title:"Araç rayda hızlanırken enerjisi nasıl değişir?",desc:"Kinetik ve potansiyel enerji dönüşümünü canlı enerji çubuklarıyla izle.",preview:!0}],11:[{code:"FİZ.11.1.1-vakum",topic:"11. Sınıf · Serbest Düşme",title:"Havasız ortamda tüy ile taş aynı anda mı düşer?",desc:"Hava direncini kapatıp farklı gezegenlerde düşme süresini karşılaştır.",image:"assets/home/stage-pendulum.jpg"},{code:"FİZ.11.1.10-kepler",topic:"11. Sınıf · Yörünge hareketi",title:"Gezegen Güneş’e yaklaştıkça sürati nasıl değişir?",desc:"Eliptik yörüngede en yakın ve en uzak noktalardaki hızları karşılaştır.",image:"assets/home/tua-space-stage.jpg"}],12:[{code:"FİZ.12.3.2",topic:"12. Sınıf · Dalga Mekaniği",title:"İki kaynaktan gelen dalgalar birbirini nasıl söndürür?",desc:"Düğüm ve karın çizgilerini canlı dalga leğeninde ölç.",image:"assets/home/stage-wave.jpg"},{code:"FİZ.12.2.2",topic:"12. Sınıf · Yay kuvveti",title:"Yayı iki kat uzatırsan kuvvet nasıl değişir?",desc:"Yay sabitini değiştirmeden uzamayı ve geri çağırıcı kuvveti karşılaştır.",preview:!0}]},Ht={all:[{query:"Kaldırma Kuvveti",label:"Kaldırma Kuvveti"},{query:"Ohm",label:"Ohm Yasası"},{query:"Serbest Düşme",label:"Serbest Düşme"},{query:"Dalga",label:"Dalgalar"},{query:"Optik",label:"Optik"}],9:[{query:"Kaldırma Kuvveti",label:"Kaldırma Kuvveti"},{query:"Basınç",label:"Sıvı Basıncı"},{query:"Isı",label:"Isı ve Sıcaklık"},{query:"Vektör",label:"Vektörler"},{query:"Ölçme",label:"Ölçme"}],10:[{query:"Ohm",label:"Ohm Yasası"},{query:"Enerji",label:"Mekanik Enerji"},{query:"Dalga",label:"Su Dalgaları"},{query:"İvme",label:"İvmeli Hareket"},{query:"İş",label:"İş ve Güç"}],11:[{query:"Serbest Düşme",label:"Serbest Düşme"},{query:"Optik",label:"Optik"},{query:"Manyetizma",label:"Manyetizma"},{query:"Çembersel",label:"Çembersel Hareket"},{query:"Transformatör",label:"Transformatör"}],12:[{query:"Fotoelektrik",label:"Fotoelektrik"},{query:"Dalga",label:"Dalga Mekaniği"},{query:"Harmonik",label:"Basit Harmonik"},{query:"Tork",label:"Tork ve Denge"},{query:"Momentum",label:"Momentum"}]};function Ea(e){let t=a?.querySelector(".merak-topic-chips");if(!t)return;let r=Object.hasOwn(Ht,e)?e:"all";if(t.dataset.gradeKey===r)return;t.dataset.gradeKey=r;let s=Ht[r];t.innerHTML=s.map(i=>`
      <button type="button" class="merak-chip" data-merak-topic="${g(i.query)}">
        <span>${g(i.label)}</span>
      </button>
    `).join("")}function qa(e){let t=a?.querySelector("#merakExtraCards");if(!t)return;let r=Te[e]||Te.all;t.innerHTML=r.map(s=>`
      <article class="merak-card">
        <div class="merak-card-media">
          ${s.preview?'<canvas class="merak-card-img unit-canvas" aria-hidden="true"></canvas>':`<img class="merak-card-img" src="${g(s.image)}" alt="" loading="eager" decoding="async" />`}
          <span class="merak-card-topic">${g(s.topic)}</span>
        </div>
        <div class="merak-card-body">
          <h3 class="merak-card-title">${g(s.title)}</h3>
          <p class="merak-card-desc">${g(s.desc)}</p>
          <button type="button" class="merak-card-cta" data-merak-code="${g(s.code)}">
            <span>İncele</span> ${ge.arrowRight}
          </button>
        </div>
      </article>
    `).join("");for(let s of t.querySelectorAll("canvas.merak-card-img")){let o=s.closest(".merak-card")?.querySelector("[data-merak-code]")?.dataset.merakCode,u=k?.().find(d=>d.code===o);u&&Re(ze(s.parentElement),{sim:u})}}function Fe(){let e=a?.querySelector(".study-question");if(!e)return;let t=e.querySelector("#classVoteSummary"),r=e.querySelector("#btnClassRevealLock"),s=de.reduce((i,o)=>i+o,0);t&&(ee?t.textContent=s>0?`Toplam ${s} oy · Cevap kilitli`:"Seçeneklere dokunarak oy topla":t.textContent=s>0?`Cevap açık · Toplam ${s} oy`:"Cevap açık"),r&&(r.textContent=ee?"Cevabı Göster":"Cevabı Kilitle",r.setAttribute("aria-pressed",String(!ee)))}function it(e,{force:t=!1}={}){let r=Object.hasOwn(Ce,e)?e:"11",s=Ce[r]||[lt[r]],i=(He[r]||0)%s.length,o=s[i],u=a.querySelector(".study-question"),d=Object.hasOwn(Te,e)?e:"all";if(qa(d),Ea(d),!t&&u.dataset.filter===e&&Number(u.dataset.qIdx)===i)return;u.dataset.filter=e,u.dataset.grade=r,u.dataset.qIdx=String(i),u.classList.remove("answered"),ee=!0,de=o.choices.map(()=>0),u.querySelector("#questionTopic").textContent=r+". sınıf · "+o.topic;let h=u.querySelector("#questionCode");h&&(h.textContent=o.code);let m=u.querySelector("#questionDuration");m&&(m.textContent=o.duration||"10 dk");let b=u.querySelector("#questionMode");b&&(b.textContent=o.mode||"Tahmin · Gözlem");let p=u.querySelector("#btnNextQuestion");if(p){let c=p.querySelector(".study-q-count");c&&(c.textContent=`${i+1}/${s.length}`),p.hidden=s.length<2}u.querySelector("#questionTitle").textContent=o.title,u.querySelector("#questionContext").textContent=o.context,u.querySelector(".study-figure").innerHTML=ra(r,o);let q=u.querySelector("#questionResult");q.textContent="";let _=u.querySelector(".study-choices"),L=(c,f,{prefix:y="",showVotes:C=!1}={})=>{if(c.textContent=y+o.choices[f],C&&$){let T=document.createElement("span");T.className="choice-vote-count",T.textContent=String(de[f]||0),c.appendChild(T)}},n=(c=-1)=>{u.classList.add("answered");for(let[f,y]of Array.from(_.children).entries()){let C=c>=0&&f===c,T=f===o.correct;y.setAttribute("aria-pressed",String(C||c<0&&T)),y.classList.toggle("is-correct",T),L(y,f,{prefix:T?"✓ ":C?"× ":"",showVotes:$&&de.some(xe=>xe>0)})}if(c>=0){let y=c===o.correct?"Doğru tahmin! ":"Doğru yanıt “"+o.choices[o.correct]+"”. ";q.textContent=y+o.reason}else q.textContent="Doğru yanıt “"+o.choices[o.correct]+"”. "+o.reason;Fe()},l=()=>{u.classList.remove("answered"),q.textContent="";for(let[c,f]of Array.from(_.children).entries())f.setAttribute("aria-pressed","false"),f.classList.remove("is-correct"),L(f,c,{showVotes:$});Fe()};_.replaceChildren(...o.choices.map((c,f)=>{let y=document.createElement("button");return y.type="button",y.setAttribute("aria-pressed","false"),L(y,f,{showVotes:$}),y.onclick=()=>{if($&&ee){de[f]=(de[f]||0)+1,L(y,f,{showVotes:!0}),Fe();return}n(f)},y}));let v=u.querySelector("#btnClassRevealLock");v&&(v.onclick=()=>{ee?(ee=!1,n(-1)):(ee=!0,l())});let w=u.querySelector("#btnClassResetVotes");w&&(w.onclick=()=>{de=o.choices.map(()=>0),ee=!0,l()}),Fe(),u.querySelector("#startQuestion").onclick=()=>{let c=k().find(f=>f.code===o.code);c&&A(c,o)}}function xa(e){if(!a)return;let t=String(e),r=Y[t]||Y.all,s=a.querySelector("#efHeroSpeaker");t!==ve&&P(),ve=t;let i=a.querySelector("#efHeroMessage"),o=a.querySelector("#efHeroTopics"),u=k?.()||[];if(s&&(s.textContent=r.speaker),i&&(!r.dialogue||!i.querySelector("[data-turn]"))&&(i.innerHTML=$t(r,u.length)),o){let h=r.topics??[...new Set(u.filter(m=>String(m.grade)===t).map(m=>m.theme))];o.innerHTML=h.map(m=>`<button type="button" class="ef-topic-chip" data-ef-topic="${g(m)}"><span>${g(m)}</span></button>`).join("")}a.querySelectorAll("[data-ef-grade]").forEach(h=>{let m=h.dataset.efGrade===t;h.classList.toggle("active",m),h.setAttribute("aria-pressed",String(m))});let d=a.querySelector("#efHeroFiz");if(d){let h=t==="all"?"idle":t==="plan"?"guiding":"active";d.dataset.mood!==h&&(d.dataset.mood=h,d.innerHTML=ut("hero-stage",{mood:h,width:128,height:165,decorative:!1,animated:!1})+mt)}}function De(e,t=null){let r=String(e??""),s=E?.();s&&(s.homeSearch=r);let i=a?.querySelector("#homeSearch"),o=a?.querySelector("#bentoHeroSearch");i&&i!==t&&i.value!==r&&(i.value=r),o&&o!==t&&o.value!==r&&(o.value=r),te()}function we(e){let t=String(e||"all"),r=E?.();r&&(r.homeGrade=t,r.homeTheme="all"),ga(t),It(),je(),te()}function $e(e){let t=a?.querySelector("#tf7DesignLive");t&&(t.textContent="",window.requestAnimationFrame(()=>{t&&(t.textContent=e)}))}function Ee(){if(!a)return;let e=Se(),t=e==="dark",r=Z==="inverted";wt="optik",a.dataset.layout="optik",a.dataset.design=G.id,a.dataset.surface=e,$?a.dataset.classMode="on":delete a.dataset.classMode;let s=a.querySelector("#btnHomeClassMode");s&&(s.classList.toggle("is-active",$),s.setAttribute("aria-pressed",String($))),r?a.dataset.toneOverride="inverted":delete a.dataset.toneOverride;let i=a.querySelector("#homeGrid");i&&(i.dataset.view=ce);let o=a.querySelector("#btnHomeThemeToggle");if(o){o.classList.toggle("is-dark",t),o.setAttribute("aria-pressed",String(t));let u=t?"Aydınlık moda geç":"Karanlık moda geç";o.title=u,o.setAttribute("aria-label",u);let d=o.querySelector(".tf7-theme-ico"),h=o.querySelector(".tf7-theme-lbl");d&&(d.innerHTML=t?ha:ma),h&&(h.textContent=t?"Aydınlık":"Karanlık")}typeof window<"u"&&window.requestAnimationFrame(()=>tt())}function Gt(e,t={}){let{announce:r=!0}=t,s=gt(e);if(!s)return G;let i=s.id!==G.id||Z!=="";if(G=s,wt=s.legacyLayout,Z="",Wa(G.id),St(""),a&&(Ee(),te(),r&&i)){let o=la[G.archetype]?.label||"";$e(`Tasarım seçildi: ${G.num} ${G.name}, ${o}`)}return G}function Ca(){Z=Z==="inverted"?"":"inverted",St(Z),Ee(),te();let e=Se()==="dark",t=ya()?e?"Derin Rasathane":"Müze Taşı":e?"koyu":"açık";$e(`${G.name} için ${t} yüzey etkinleştirildi.`)}function La(e){let t=G.defaultSurface!=="light",r=!!e===t?"":"inverted";r!==Z&&(Z=r,St(Z),a&&(Ee(),te()))}function Ma(e){typeof e=="string"&&Gt(e,{showToast:!1,announce:!1})}function Ot(){if(Me||!S)return;let e=k?.()||[],t=e.length,r={all:t,9:0,10:0,11:0,12:0,deepening:0,enrichment:0,support:0};for(let p of e)r[p.grade]!==void 0&&r[p.grade]++,p.deepening&&r.deepening++,p.enrichment&&r.enrichment++,p.support&&r.support++;let s=vt.map(p=>{let q=p.key==="plan"?'<span class="fchip-count" id="homePlanCount">0</span>':p.key==="recent"?'<span class="fchip-count" id="homeRecentCount">0</span>':`<span class="fchip-count">${r[p.key]??0}</span>`;return`<button type="button" class="fchip home-grade-btn" data-home-grade="${p.key}" aria-pressed="${p.key==="all"}"><span>${p.label}</span>${q}</button>`}).join(""),i=vt.map(p=>{let q=Ye[p.key]?`<span class="grade-dot" style="--dot: ${Ye[p.key]}" aria-hidden="true"></span>`:"",_=p.key==="plan"?'<span class="rail-count" data-rail-plan-count>0</span>':p.key==="recent"?'<span class="rail-count" data-rail-recent-count>0</span>':`<span class="rail-count">${r[p.key]??0}</span>`;return`<button type="button" class="rail-grade-btn" data-rail-grade="${p.key}" aria-pressed="${p.key==="all"}"><span class="rail-grade-left">${q}<span>${p.label}</span></span>${_}</button>`}).join(""),o=Se(),u=Z==="inverted",d=["all","9","10","11","12"].map(p=>`
      <button type="button" data-ef-grade="${p}" aria-pressed="${p==="all"}">
        ${p==="all"?"Tümü":p+". Sınıf"}
      </button>
    `).join(""),h=ua.map(p=>`
      <button type="button" data-portal-action="${g(p.action)}">
        <img src="${g(p.image)}" alt="" decoding="async"/>
        <span>${g(p.title)} ${ge.arrowUpRight}</span>
      </button>
    `).join(""),m=pa.map(p=>`
      <button type="button" class="hall-plaque" data-scholar-code="${g(p.simCode)}" title="${g(p.summary)}">
        <span class="hall-plaque-media">
          <img src="${g(p.portrait)}" alt="${g(p.name)}" loading="lazy" decoding="async" />
        </span>
        <span class="hall-plaque-body">
          <span class="hall-plaque-meta">
            <span class="hall-plaque-years">${g(p.years)}</span>
            <span class="hall-plaque-field">${g(p.field)}</span>
          </span>
          <span class="sig-scholar-name hall-plaque-name">${g(p.name)}</span>
          <span class="hall-plaque-sim">${g(p.simTitle)}</span>
        </span>
      </button>
    `).join(""),b=Be()||e[0]||null;S.innerHTML=`
      <div id="tf7Home" class="tf7-home campus-hybrid-home" data-design="${g(G.id)}" data-layout="optik" data-surface="${o}"${u?' data-tone-override="inverted"':""}>
        <section id="tf7Hero" class="study-home merak-home" aria-labelledby="homeTitle">
          <header id="tf7Nav" class="study-header">
            <h1 id="homeTitle">${yt} Fizik Laboratuvarı</h1>
            <button type="button" class="study-menu" aria-expanded="false" aria-controls="studyNavigation">
              <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg> Menü
            </button>
            <div id="studyNavigation">
              <nav aria-label="Laboratuvar bölümleri">
                <a href="#tf7Rack" data-nav-experiments>Deneyler</a>
                <button type="button" id="btnHeroSandbox">Deneyap Atölyesi</button>
                <button type="button" id="btnHomeMissions">Görevler</button>
                <button type="button" id="btnHomeOpenCity">Lise Kampüsü</button>
                <button type="button" id="btnHomeOpenMuseum">Bilim İnsanları Müzesi</button>
                <button type="button" id="btnHomePlanQuick">Ders Planım</button>
              </nav>
              <div class="study-settings">
                <div class="hud-font-ctrl" role="group" aria-label="Yazı boyutu ayarı">
                  <button type="button" id="btnHomeFontDec" class="hud-font-btn" data-font-step="-1" title="Yazıyı küçült" aria-label="Yazıyı küçült">A−</button>
                  <button type="button" id="btnHomeFontReset" class="hud-font-val" data-font-reset="1" title="Varsayılan yazı boyutuna dön (100%)" aria-label="Yazı boyutunu sıfırla">100%</button>
                  <button type="button" id="btnHomeFontInc" class="hud-font-btn" data-font-step="1" title="Yazıyı büyüt" aria-label="Yazıyı büyüt">A+</button>
                </div>

                <button type="button" id="btnHomeThemeToggle" class="study-theme${o==="dark"?" is-dark":""}" aria-pressed="${o==="dark"}" title="${o==="dark"?"Aydınlık moda geç":"Karanlık moda geç"}" aria-label="${o==="dark"?"Aydınlık moda geç":"Karanlık moda geç"}">
                  <span class="tf7-theme-ico" aria-hidden="true">${o==="dark"?ha:ma}</span>
                  <span class="tf7-theme-lbl">${o==="dark"?"Aydınlık":"Karanlık"}</span>
                </button>

                <button type="button" id="btnHomeClassMode" class="study-class${$?" is-active":""}" aria-pressed="${$}" title="Akıllı tahta ve ders sunumu için Sınıf Modu" aria-label="Sınıf Modunu aç veya kapat">
                  <svg viewBox="0 0 20 20" width="14" height="14" fill="none" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="10" rx="1.8" stroke="currentColor" stroke-width="1.6"/><path d="M7 16.5h6M10 13.5v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
                  <span>Sınıf Modu</span>
                </button>
              </div>
            </div>
          </header>

          <div class="study-tools merak-tools">
            <div class="merak-top-row">
              <div class="merak-lead-block">
                <h2 class="merak-headline">Bugün neyi <span class="merak-hl">merak ediyorsun?</span></h2>
                <p class="merak-sub">Evreni formüllerle değil, deneylerle keşfet. Merak ettiğin bir konuyu yaz veya aşağıdaki sorularla başla.</p>
              </div>
              <div class="study-grades" role="group" aria-label="Sınıf seçimi">${d}</div>
            </div>
            <div class="merak-search-bar-row">
              <div class="merak-search-row">
                <div class="study-search">
                  <div class="study-input">
                    ${Pa}
                    <input
                      id="homeSearch"
                      type="search" role="combobox"
                      placeholder="Yer çekimi, sürtünme, dalgalar… Merak ettiğin bir kelime yaz"
                      autocomplete="off"
                      aria-label="Fizik deneyi ara"
                      aria-autocomplete="list"
                      aria-controls="homeSearchSuggest"
                      aria-expanded="false"
                    >
                    <button type="button" id="btnMerakSearchGo" class="merak-search-btn">Keşfet ${ge.arrowRight}</button>
                  </div>
                  <div id="homeSearchSuggest" class="campus-search-suggest glass-panel" role="listbox" aria-label="Anlık arama önerileri" hidden></div>
                </div>
              </div>
              <div class="merak-topic-chips" role="group" aria-label="Hızlı merak konuları">
                <button type="button" class="merak-chip" data-merak-topic="Kaldırma Kuvveti"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 11c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5"/><path d="M5 8V4h6v4"/></svg><span>Kaldırma Kuvveti</span></button>
                <button type="button" class="merak-chip" data-merak-topic="Ohm"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M9 2L4.5 8.5H8L7 14l4.5-6.5H8L9 2z"/></svg><span>Ohm Yasası</span></button>
                <button type="button" class="merak-chip" data-merak-topic="Serbest Düşme"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 13Q8 2 14 13"/><circle cx="8" cy="7.5" r="1.5" fill="currentColor"/></svg><span>Serbest Düşme</span></button>
                <button type="button" class="merak-chip" data-merak-topic="Dalga"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1.5 8q2-5 4 0t4 0 4 0"/></svg><span>Dalgalar</span></button>
                <button type="button" class="merak-chip" data-merak-topic="Optik"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><polygon points="8,2.5 13.5,12.5 2.5,12.5"/><path d="M1 9l4-1M11 8l4 1.5"/></svg><span>Optik</span></button>
              </div>
            </div>
            <div class="study-history" hidden>
              <button type="button" id="btnHomeResumeSim"></button>
              <span id="homeProgressText"></span>
            </div>
          </div>

          <div class="merak-hero-grid"${V?' data-guide-collapsed="on"':""}>
            <div class="merak-cards-grid">
              <div id="tf7HeroInner" class="study-question">
                <div class="study-prompt" aria-live="polite" aria-atomic="true">
                  <div class="study-prompt-top">
                    <div id="questionTopic"></div>
                    <div class="study-prompt-controls">
                      <button type="button" id="btnShareQuestion" class="study-share-q" title="Bu sorunun doğrudan bağlantısını kopyala">
                        <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 9.5l3-3"/><path d="M8.5 4.5l1.2-1.2a2.5 2.5 0 0 1 3.5 3.5L12 8"/><path d="M7.5 11.5l-1.2 1.2a2.5 2.5 0 0 1-3.5-3.5L4 8"/></svg>
                        <span>Paylaş</span>
                      </button>
                      <button type="button" id="btnNextQuestion" class="study-next-q" title="Bu sınıf için başka bir tahmin sorusu getir">
                        <span>Başka soru</span>
                        <span class="study-q-count" aria-hidden="true">1/3</span>
                      </button>
                    </div>
                  </div>
                  <div class="study-meta-strip" aria-label="Ders ve kazanım bilgisi">
                    <span id="questionCode" class="study-meta-chip is-code"></span>
                    <span id="questionDuration" class="study-meta-chip"></span>
                    <span id="questionMode" class="study-meta-chip"></span>
                  </div>
                  <h2 id="questionTitle"></h2>
                  <p id="questionContext"></p>
                </div>
                <div class="study-figure"></div>
                <div class="study-answer">
                  <div class="merak-class-bar" role="region" aria-label="Öğretmen sınıf kontrolleri">
                    <div class="merak-class-bar-left">
                      <span class="merak-class-tag">Sınıf Oylaması</span>
                      <span id="classVoteSummary" class="merak-class-summary" role="status">Seçeneklere dokunarak oy topla</span>
                      <span class="merak-class-keys" aria-hidden="true">1–3 Oy · C Cevap · N Sonraki · S Çık</span>
                    </div>
                    <div class="merak-class-bar-actions">
                      <button type="button" id="btnClassResetVotes" class="merak-class-btn">Oylamayı Sıfırla</button>
                      <button type="button" id="btnClassRevealLock" class="merak-class-btn is-reveal" aria-pressed="false">Cevabı Göster</button>
                    </div>
                  </div>
                  <div class="study-choices" role="group" aria-labelledby="questionTitle" aria-describedby="questionContext"></div>
                  <p id="questionResult" role="status"></p>
                  <div class="study-actions">
                    <button type="button" id="startQuestion">${bt} Deneyle gör</button>
                    <a href="#tf7Rack" id="btnHeroExplore"><span id="btnHeroExploreLabel"></span> ${ge.arrowRight}</a>
                  </div>
                </div>
              </div>
              <div id="merakExtraCards" class="merak-extra-cards" aria-label="Diğer merak soruları"></div>
            </div>

            <aside id="tf7EkinFiz" class="study-guide" aria-label="Ekin ve FİZ Kampüs Rehberi">
              <div class="merak-guide-head">
                <strong id="efHeroSpeaker" class="spine-speaker">${g(Y.all.speaker)}</strong>
                <div class="merak-guide-head-right">
                  <span class="merak-guide-badge">Rehberin &amp; Dostun</span>
                  <button type="button" id="btnMerakGuideCollapse" class="merak-guide-collapse" aria-expanded="${String(!V)}" title="Rehber kartını daralt veya genişlet">${V?"Genişlet":"Daralt"}</button>
                </div>
              </div>
              <div class="campus-ekin-stage">
                <svg class="spine-reticle" viewBox="0 0 240 240" fill="none" aria-hidden="true">
                  <circle cx="120" cy="120" r="102" stroke="currentColor" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="3 6"/>
                  <circle cx="120" cy="120" r="70" stroke="currentColor" stroke-opacity="0.2" stroke-width="1"/>
                </svg>
                <div class="spine-ekin-img">
                  <div class="guide-portrait">
                    <img src="${Ne().startsWith("data:")?Ne():`${Ne()}?v=9.46.98`}" alt="Ekin — Lise Fizik Laboratuvar Rehberi"
                      width="512" height="1024" fetchpriority="high" decoding="sync"/>
                    ${sa}
                  </div>
                </div>
                <div class="spine-fiz-figure" id="efHeroFiz" data-mood="idle" title="FİZ — Deney Robotu">
                  ${ja}${mt}
                </div>
                <div class="spine-floor-shadow" aria-hidden="true"></div>
              </div>

              <div class="study-transcript">
                <p id="efHeroMessage" class="spine-msg" aria-live="polite">
                  ${$t(Y.all,t)}
                </p>
                <div class="merak-guide-actions">
                  ${At("efHero","efHeroMessage")}
                  <button type="button" id="btnMerakGuideStart" class="merak-guide-launch">Deneyi Başlat ${ge.arrowRight}</button>
                </div>
                <div id="efHeroAudioStatus" class="ef-audio-status" role="status"></div>
                <div id="efHeroTopics" class="spine-topics" aria-label="Öne çıkan üniteler">
                  ${Y.all.topics.map(p=>`<button type="button" class="ef-topic-chip" data-ef-topic="${g(p)}"><span>${g(p)}</span></button>`).join("")}
                </div>
              </div>
            </aside>
          </div>

          <div class="study-places">
            <div class="study-section-title">
              <h2>Keşif Mekânları</h2>
              <button type="button" id="btnHeroDailySim">${Va} Günün deneyi <span id="btnHeroDailyMeta"></span> ${ge.arrowRight}</button>
            </div>
            <div class="study-gallery">${h}</div>
          </div>

          <div class="tf7-bento-row campus-quick-trio" aria-label="Hızlı erişim modülleri">
            <button type="button" class="bento-tile campus-trio-card is-daily" data-bento-daily="true">
              <span class="bento-tile-copy">
                <span class="bento-tile-kicker">Günün Deneyi</span>
                <strong class="bento-tile-title" id="bentoDailyTitle"></strong>
              </span>
              <span class="bento-tile-art" aria-hidden="true">${Za}</span>
            </button>

            <button type="button" class="bento-tile campus-trio-card is-resume" data-bento-resume="true">
              <span class="bento-tile-copy">
                <span class="bento-tile-kicker" id="bentoResumeKicker">Önerilen Deney</span>
                <strong class="bento-tile-title" id="bentoResumeTitle"></strong>
              </span>
              <span class="bento-tile-art" aria-hidden="true">${Ya}</span>
            </button>

            <button type="button" class="bento-tile campus-trio-card is-city" data-portal-action="city">
              <span class="bento-tile-copy">
                <span class="bento-tile-kicker">Lise Kampüsü</span>
                <strong class="bento-tile-title">Kampüs, Vadi ve Park</strong>
              </span>
              <span class="bento-tile-art" aria-hidden="true">${Ua}</span>
            </button>
          </div>
        </section>

        <!-- B. LOWER SEAMLESS DECK (DENEYLER + LIVE DOSSIER + 5x2 BİLİME YÖN VERENLER) -->
        <main id="studioWorkspace" class="campus-lower-deck">
          <div class="campus-lower-inner">
            <!-- 1. MASTER-DETAIL SPECIMEN WORKBENCH (DENEYLER + CANLI DOSYA İNCELEYİCİ) -->
            <section id="tf7Rack" class="ws-specimen-bench" aria-labelledby="homeCatalogTitle">
              <div class="ws-bench-header" id="tf7RackHead">
                <div class="ws-bench-title-row">
                  <h2 id="homeCatalogTitle" class="study-catalog-title" tabindex="-1">Deneyler</h2>
                  <div id="tf7Count" class="ws-count-pill" aria-live="polite" hidden></div>
                </div>
                <button id="toggleStudyFilters" type="button" aria-expanded="true" aria-controls="studyFilters homeUnitPills">Filtreleri kapat</button>
                <span id="studyFilterSummary"></span>
              </div>

              <!-- UNIFIED FILTER + VIEW ROW (VİTRİN / DİZİN ALWAYS MERGED WITH GRADE PILLS!) -->
              <div class="ws-filter-bar" id="studyFilters">
                <div class="ws-grade-rail" role="group" aria-label="Sınıf filtresi">
                  ${s}
                </div>
                <div class="ws-view-toggle" role="group" aria-label="Katalog görünümü">
                  <button type="button" class="ws-view-btn${ce==="grid"?" active":""}" data-catalog-view="grid" aria-pressed="${ce==="grid"}">${kt.grid}<span>Vitrin</span></button>
                  <button type="button" class="ws-view-btn${ce==="list"?" active":""}" data-catalog-view="list" aria-pressed="${ce==="list"}">${kt.list}<span>Dizin</span></button>
                </div>
              </div>

              <div id="homeUnitPills" class="ws-unit-ribbon" role="group" aria-label="Ünite filtresi"></div>

              <details id="homeProjects" class="ws-projects-strip" aria-label="Ünite projeleri ve bilim şenliği">
                <summary class="ws-projects-summary">
                  <span class="ws-projects-kicker">Ünite Projeleri &amp; Bilim Şenliği</span>
                  <span class="ws-projects-badge" id="homeProjectsCount">${ot.length} proje</span>
                  <span class="ws-projects-chevron" aria-hidden="true">▾</span>
                </summary>
                <div class="ws-projects-grid">
                  ${ot.map(p=>`<button type="button" class="fair-launch" id="homeFair${p.id?.replace(".","-")||(p.unit===1?"":p.unit)}" data-project="${p.id||p.unit}">
                    <strong>${p.name}</strong><span>${p.grade||9}. sınıf · ${p.unit}. ünite</span><span>${p.stations.length} istasyon →</span>
                  </button>`).join("")}
                </div>
              </details>
              <div class="ws-master-detail">
                <div id="homeGrid" class="ws-specimen-grid" role="list" data-view="${ce}"></div>

                <div id="studioDossierBackdrop" class="studio-dossier-backdrop" hidden></div>
                <!-- LIVE STICKY LAB DOSSIER INSPECTOR (BOTTOM SHEET ON TABLET/MOBILE) -->
                <aside id="studioDossier" class="studio-dossier" aria-label="Seçili deney dosyası">
                  <div class="dossier-head">
                    <span id="dossierCode" class="dossier-code">${g(b?.code||"FİZ.10.2.4")}</span>
                    <span class="dossier-head-right">
                      <span id="dossierGrade" class="dossier-grade">${b?`${b.grade}. Sınıf`:"10. Sınıf"}</span>
                      <button type="button" id="btnDossierClose" class="dossier-close-btn" aria-label="Önizlemeyi kapat" title="Kapat">✕</button>
                    </span>
                  </div>
                  <h3 id="dossierTitle" class="dossier-title">${g(b?.title||"Mekanik Enerjinin Korunumu")}</h3>
                  <span id="dossierTheme" class="dossier-theme">${g(b?.theme||"Enerji")}</span>

                  ${At("dossier","dossierTitle dossierContext")}
                  <div id="dossierAudioStatus" class="ef-audio-status" role="status"></div>

                  <div class="dossier-block">
                    <span class="dossier-lbl">Kazanım ve Amaç</span>
                    <p id="dossierOutcome" class="dossier-text">${g(b?.outcome||b?.description||"Bir deneyin üzerine gelerek kazanımını ve günlük hayat bağlamını burada hemen incele.")}</p>
                  </div>

                  <div class="dossier-block">
                    <span class="dossier-lbl">Günlük Hayat Bağlamı</span>
                    <p id="dossierContext" class="dossier-text">${g(b?.context||b?.probe?.question||"Deneyi açtığında canlı ölçüm tabloları, adım adım rehber ve etkileşimli görünüm hazır gelir.")}</p>
                  </div>

                  <div class="dossier-actions">
                    <button type="button" id="btnDossierLaunch" class="dossier-launch-btn" data-dossier-code="${g(b?.code||Ze)}">
                      ${bt}
                      <span>Deneyi Başlat</span>
                    </button>
                    <button type="button" id="btnDossierPlan" class="dossier-plan-btn" data-dossier-code="${g(b?.code||Ze)}" aria-pressed="false" title="Ders Planına Ekle / Çıkar">
                      <span class="dossier-plan-star" aria-hidden="true">☆</span>
                      <span class="dossier-plan-lbl">Ders Planım</span>
                    </button>
                  </div>
                  <p class="dossier-kb-hint" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> / <kbd>J</kbd><kbd>K</kbd> gezin · <kbd>Enter</kbd> başlat · <kbd>/</kbd> ara</p>
                </aside>
              </div>
            </section>

            <!-- 2. FULL 5x2 BİLİME YÖN VERENLER MÜZE DUVARI -->
            <section id="wsScholars" class="ws-hall-sec" aria-labelledby="sigLineageTitle">
              <div class="ws-sec-head">
                <div>
                  <h2 id="sigLineageTitle" class="ws-sec-title">Bilime Yön Verenler</h2>
                </div>
              </div>
              <div class="sig-lineage-track hall-grid" role="region" aria-label="Bilim insanları seçkisi">
                ${m}
              </div>
            </section>

            <footer class="ws-footer" aria-label="Uygulama indirme ve telif bilgisi">
              <div class="ws-footer-apps">
                <div class="ws-footer-apps-head">
                  <div class="ws-footer-title-row">
                    <strong>Uygulamayı İndir</strong>
                    <span class="ws-offline-ready" role="status"><span class="ws-offline-dot" aria-hidden="true"></span>Çevrimdışı Çalışmaya Hazır</span>
                    <button type="button" id="btnPwaInstall" class="ws-pwa-install-btn" hidden>Uygulamayı Kur</button>
                  </div>
                  <span>Pardus ETAP akıllı tahta, masaüstü ve mobil platformlar</span>
                </div>
                <div class="ws-store-badges" role="group" aria-label="Platform indirme seçenekleri">
                  <button type="button" class="store-badge" data-store-badge="pardus" aria-label="Pardus ETAP için indir">
                    <svg class="store-badge-ico" viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
                      <rect x="2" y="2" width="24" height="24" rx="6" fill="#F5A623" fill-opacity="0.18" stroke="#F5A623" stroke-width="1.4"/>
                      <circle cx="9.6" cy="10.2" r="2.1" fill="#F5A623"/>
                      <circle cx="14" cy="8.4" r="2.1" fill="#F5A623"/>
                      <circle cx="18.4" cy="10.2" r="2.1" fill="#F5A623"/>
                      <path d="M9.4 17.6c0-2.6 2.1-4.5 4.6-4.5s4.6 1.9 4.6 4.5c0 1.4-1.1 2.4-2.5 2.4h-4.2c-1.4 0-2.5-1-2.5-2.4Z" fill="#F5A623"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Akıllı Tahta · .deb</span>
                      <strong class="store-badge-name">Pardus ETAP</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="windows" aria-label="Windows için indir">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                      <path d="M3 4.8 11.2 3.7v7.6H3V4.8Zm9.4-1.3L21 2.3v9h-8.6v-7.8ZM3 12.6h8.2v7.7L3 19.2v-6.6Zm9.4 0H21v9.1l-8.6-1.2v-7.9Z" fill="#38BDF8"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Masaüstü için</span>
                      <strong class="store-badge-name">Windows</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="google-play" aria-label="Google Play'den edin">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                      <path d="M3.6 2.6c-.4.4-.6 1-.6 1.7v15.4c0 .7.2 1.3.6 1.7l9.2-9.4L3.6 2.6Z" fill="#38BDF8"/>
                      <path d="M16 8.8 5.2 2.5c-.6-.3-1.2-.3-1.6.1l9.2 9.4 3.2-3.2Z" fill="#34D399"/>
                      <path d="m16 15.2-3.2-3.2-9.2 9.4c.4.4 1 .4 1.6.1L16 15.2Z" fill="#F87171"/>
                      <path d="M20.4 10.9 16 8.8l-3.2 3.2 3.2 3.2 4.4-2.1c.9-.5.9-1.7 0-2.2Z" fill="#FBBF24"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Android için</span>
                      <strong class="store-badge-name">Google Play</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="app-store" aria-label="App Store'dan indir">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                      <path d="M16.4 12.7c0-2.1 1.7-3.2 1.8-3.3-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.1.8-.7 0-1.7-.7-2.7-.7-1.4 0-2.7.8-3.4 2.1-1.5 2.5-.4 6.3 1 8.3.7 1 1.5 2.1 2.6 2.1 1 0 1.4-.7 2.7-.7 1.3 0 1.6.7 2.7.7 1.1 0 1.8-1 2.5-2 .8-1.1 1.1-2.2 1.1-2.3 0-.1-2.2-.8-2.2-3.4ZM14.3 6.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2Z"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">iOS ve macOS</span>
                      <strong class="store-badge-name">App Store</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="app-gallery" aria-label="AppGallery ile keşfet">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                      <rect x="3" y="4" width="18" height="17" rx="4.5" fill="#E11D48"/>
                      <path d="M9 9.2c0 1.8 1.3 3.2 3 3.2s3-1.4 3-3.2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
                      <circle cx="9" cy="8.4" r="0.9" fill="#FFFFFF"/>
                      <circle cx="15" cy="8.4" r="0.9" fill="#FFFFFF"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Huawei için</span>
                      <strong class="store-badge-name">AppGallery</strong>
                    </span>
                  </button>
                </div>
                <p id="wsFooterDownloadNote" class="ws-footer-dl-note" role="status" aria-live="polite" hidden></p>
              </div>

              <div class="ws-footer-bar">
                <div class="ws-footer-left">
                  ${yt}
                  <span>Fizik Laboratuvarı · MEB 9–12. Sınıf</span>
                </div>
                <div class="ws-footer-copyright">© 2026 Uzm. Fiz. Öğr. Hasan BOZKURT</div>
                <div class="ws-footer-right">
                  <a href="assets/scientists/licenses.html" class="ws-footer-link">Kaynaklar ve Lisanslar</a>
                  <a href="#tf7Hero" class="ws-footer-link">Başa dön</a>
                </div>
              </div>
            </footer>
          </div>
        </main>
        <div id="tf7DesignLive" class="tf7-sr-only" aria-live="polite"></div>
      </div>
    `,a=S.querySelector("#tf7Home"),Me=!0,Ee(),Aa(),Ta()}function qe(e){if(!e||!a)return;let t=(k?.()||[]).find(p=>p.code===e);if(!t)return;let r=a.querySelector("#dossierCode"),s=a.querySelector("#dossierGrade"),i=a.querySelector("#dossierTitle"),o=a.querySelector("#dossierTheme"),u=a.querySelector("#dossierOutcome"),d=a.querySelector("#dossierContext"),h=a.querySelector("#btnDossierLaunch"),m=a.querySelector("#btnDossierPlan"),b=a.querySelector("#studioDossier");if(e!==h.dataset.dossierCode&&(W==="dossier"&&P(),b.scrollTop=0),r&&(r.textContent=x?x(t):t.code),s&&(s.textContent=`${t.grade}. Sınıf`),i&&(i.innerHTML=fe(t.title)),o&&(o.textContent=t.theme||"Genel Fizik"),u&&(u.innerHTML=fe(t.outcome||t.description||"")),d&&(d.innerHTML=fe(t.context||t.probe?.question||"Deneyi başlattığında canlı grafik, ölçüm defteri ve etkileşimli görünüm hazır açılır.")),h&&(h.dataset.dossierCode=t.code),m){let p=E?.()||{},q=Array.isArray(p.lessonPlan)&&p.lessonPlan.includes(t.code);m.dataset.dossierCode=t.code,m.setAttribute("aria-pressed",String(q)),m.classList.toggle("is-planned",q);let _=m.querySelector(".dossier-plan-star"),L=m.querySelector(".dossier-plan-lbl");_&&(_.textContent=q?"★":"☆"),L&&(L.textContent=q?"Planda":"Planla")}b.dataset.grade=String(t.grade||"")}function Ie({restoreFocus:e=!0}={}){let t=a.querySelector("#studioDossier"),r=a.querySelector("#studioDossierBackdrop");W==="dossier"&&P();let s=!!t?.classList.contains("is-sheet-open");t?.classList.remove("is-sheet-open"),r&&(r.hidden=!0);let i=Xe;Xe=null,e&&s&&i&&document.body.contains(i)&&i.focus?.({preventScroll:!0})}function ne(){let e=a?.querySelector("#homeSearchSuggest"),t=a?.querySelector("#homeSearch");e&&(e.hidden=!0),t?.removeAttribute("aria-activedescendant"),t&&t.setAttribute("aria-expanded","false"),O=-1}function _t(e){if(!a)return;let t=a.querySelector("#homeSearchSuggest"),r=a.querySelector("#homeSearch");if(!t||!r)return;if(r.removeAttribute("aria-activedescendant"),!String(e||"").trim()){ne();return}let i=jt().slice(0,6);if(!i.length){t.innerHTML='<div class="suggest-empty" role="option" aria-disabled="true">Eşleşen deney yok. Aramayı kısalt veya tüm sınıflar için “Tümü”nü seç.</div>',t.hidden=!1,r.setAttribute("aria-expanded","true"),O=-1;return}O=-1,t.innerHTML=i.map((o,u)=>{let d=x?x(o):o.code;return`<button type="button" class="suggest-item" role="option" tabindex="-1" id="study-option-${u}" data-suggest-idx="${u}" data-suggest-code="${g(o.code)}" aria-selected="false">
        <span class="suggest-dot" style="--dot:${Ye[o.grade]||"var(--accent)"}" aria-hidden="true"></span>
        <span class="suggest-body">
          <strong>${fe(o.title)}</strong>
          <span>${g(d)} · ${g(o.grade)}. Sınıf · ${g(o.theme||"Fizik")}</span>
        </span>
      </button>`}).join(""),t.hidden=!1,r.setAttribute("aria-expanded","true")}function zt(e){$=!!e;try{$?window.localStorage?.setItem("tymm_home_class_mode_v1","1"):window.localStorage?.removeItem("tymm_home_class_mode_v1")}catch{}Ee(),$?(P(),document.documentElement?.requestFullscreen?.().catch(()=>{}),$e("Sınıf Modu etkinleştirildi. Cevap kilitli, oylama hazır.")):(document.fullscreenElement&&document.exitFullscreen?.().catch(()=>{}),$e("Sınıf Modu kapatıldı."));let t=String(E?.()?.homeGrade??"all");it(t,{force:!0})}function Rt(e){let t=a.querySelector("#toggleStudyFilters");t.setAttribute("aria-expanded",String(e)),t.textContent=e?"Filtreleri kapat":"Filtreleri değiştir",a.querySelector("#tf7Rack").classList.toggle("compact-filters",!e)}function he(){Rt(!window.matchMedia("(max-width: 760px)").matches);let e=a?.querySelector("#homeCatalogTitle");a?.querySelector("#tf7Rack")?.scrollIntoView?.({behavior:Ue()?"auto":"smooth",block:"start"}),e?.focus?.({preventScroll:!0})}function Bt(e){let t=a?.querySelector("#homeGrid");if(!t)return;let r=[...t.querySelectorAll(".home-card[data-sim-code]")];if(!r.length)return;let s=Math.max(0,Math.min(r.length-1,e));se=s,r.forEach((o,u)=>o.classList.toggle("is-kb-active",u===s));let i=r[s];i.scrollIntoView?.({block:"nearest",behavior:Ue()?"auto":"smooth"}),qe(i.dataset.simCode)}function Aa(){a.querySelector("#btnHomeResumeSim")?.addEventListener("click",()=>{let n=B?.();n&&I?.(n)});let e=a.querySelector("#toggleStudyFilters");e.addEventListener("click",()=>Rt(e.getAttribute("aria-expanded")!=="true"));let t=a.querySelector(".study-menu"),r=a.querySelector("#studyNavigation"),s=n=>t.setAttribute("aria-expanded",String(n));t.addEventListener("click",()=>s(t.getAttribute("aria-expanded")!=="true")),r.querySelector("nav").addEventListener("click",()=>s(!1)),a.querySelector("#tf7Nav").addEventListener("keydown",n=>{n.key==="Escape"&&t.getAttribute("aria-expanded")==="true"&&(s(!1),t.focus())}),a.querySelector("[data-nav-experiments]").addEventListener("click",n=>{n.preventDefault(),he()});let i=(n,l)=>{if(!n||typeof l!="function")return;let v=()=>l();n.addEventListener("pointerenter",v,{once:!0,passive:!0}),n.addEventListener("focus",v,{once:!0,passive:!0})},o=a.querySelector("#btnHomeOpenCity"),u=a.querySelector("#btnHomeOpenMuseum");o?.addEventListener("click",()=>z?.()),u?.addEventListener("click",()=>j?.()),i(u,oe),a.querySelector("#btnHeroSandbox")?.addEventListener("click",()=>ye?.()),a.querySelector("#btnHomeMissions")?.addEventListener("click",()=>K?.()),a.querySelector("#btnHomePlanQuick")?.addEventListener("click",()=>{we("plan"),he()}),a.querySelector("#btnHeroDailySim")?.addEventListener("click",Mt),a.querySelector("#btnHomeThemeToggle")?.addEventListener("click",Ca),a.querySelector("#btnHomeClassMode")?.addEventListener("click",()=>zt(!$)),Wt(a),a.querySelector("#btnMerakSearchGo")?.addEventListener("click",()=>{let n=a.querySelector("#homeSearch"),l=String(n?.value||"").trim();ne(),l?(De(l,n),he()):n?.focus()}),a.querySelector(".merak-topic-chips")?.addEventListener("click",n=>{let l=n.target.closest("[data-merak-topic]");if(!l)return;let v=l.dataset.merakTopic||"";ne(),De(v),he()}),a.querySelector("#merakExtraCards")?.addEventListener("click",n=>{let l=n.target.closest("[data-merak-code]");if(!l)return;let v=l.dataset.merakCode,w=(k?.()||[]).find(y=>y.code===v),f=(Te[a.querySelector(".study-question").dataset.filter]||Te.all).find(y=>y.code===v);w&&A?.(w,f?.values?{step:f.desc,values:f.values}:void 0)}),a.querySelector("#btnShareQuestion")?.addEventListener("click",async()=>{let n=a.querySelector(".study-question"),l=a.querySelector("#btnShareQuestion"),v=n?.dataset.grade||"11",w=Number(n?.dataset.qIdx||0),c=new URL(window.location.href);c.searchParams.set("grade",v),c.searchParams.set("q",String(w));let f=c.toString(),y=!1;try{navigator.clipboard?.writeText&&(await navigator.clipboard.writeText(f),y=!0)}catch{y=!1}if(!y)try{let C=document.createElement("textarea");C.value=f,C.setAttribute("readonly",""),C.style.position="fixed",C.style.opacity="0",document.body.appendChild(C),C.select(),y=document.execCommand("copy"),C.remove()}catch{y=!1}if(l){let C=l.querySelector("span");C&&(C.textContent=y?"Kopyalandı ✓":"Bağlantı hazır"),l.classList.toggle("is-copied",y),clearTimeout(l._copyTimer),l._copyTimer=setTimeout(()=>{C&&(C.textContent="Paylaş"),l.classList.remove("is-copied")},2e3)}$e(y?"Soru bağlantısı panoya kopyalandı.":"Soru bağlantısı oluşturuldu.")}),a.querySelector("#btnNextQuestion")?.addEventListener("click",()=>{let n=a.querySelector(".study-question"),l=n?.dataset.grade||"11",v=n?.dataset.filter||l,w=Ce[l]||[lt[l]];He[l]=((He[l]||0)+1)%w.length,it(v,{force:!0})}),a.querySelector("#btnMerakGuideCollapse")?.addEventListener("click",()=>{V=!V;try{V?window.localStorage?.setItem(We,"1"):window.localStorage?.removeItem(We)}catch{}V&&P();let n=a.querySelector(".merak-hero-grid");n&&(V?n.dataset.guideCollapsed="on":delete n.dataset.guideCollapsed);let l=a.querySelector("#btnMerakGuideCollapse");l&&(l.setAttribute("aria-expanded",String(!V)),l.textContent=V?"Genişlet":"Daralt")}),a.querySelector("#btnMerakGuideStart")?.addEventListener("click",()=>{a.querySelector("#startQuestion")?.click()}),a.querySelector("#btnHeroExplore")?.addEventListener("click",n=>{n.preventDefault(),he()}),a.querySelector("#btnHeroScrollCue")?.addEventListener("click",n=>{n.preventDefault(),he()});let d=a.querySelector("#btnPwaInstall");d?.addEventListener("click",async()=>{if(be){try{be.prompt(),await be.userChoice}catch{}be=null,d.hidden=!0}});let h=a.querySelector("#homeSearchSuggest");h.addEventListener("mousedown",n=>n.preventDefault()),h?.addEventListener("click",n=>{let l=n.target.closest("[data-suggest-code]");if(!l)return;let v=l.dataset.suggestCode,w=(k?.()||[]).find(c=>c.code===v);ne(),w&&A?.(w)});let m={pardus:"Pardus ETAP 19/23 akıllı tahtalar için .deb kurulum paketi ve taşınabilir sürüm dağıtım klasöründe hazırdır.",windows:'Windows masaüstünde tarayıcı adres çubuğundaki "Uygulamayı Yükle" simgesinden tek tıkla kurabilirsiniz.',"google-play":'Android cihazlarda Chrome menüsünden "Ana Ekrana Ekle / Uygulamayı Yükle" ile çevrimdışı uygulama olarak kurabilirsiniz.',"app-store":'iPhone, iPad ve macOS cihazlarda Safari "Paylaş → Ana Ekrana Ekle" seçeneğiyle doğrudan uygulama gibi kullanabilirsiniz.',"app-gallery":'Huawei cihazlarda tarayıcı menüsünden "Ana Ekrana Ekle" seçeneğiyle çevrimdışı uygulama olarak kurabilirsiniz.'},b=a.querySelector("#wsFooterDownloadNote");a.querySelectorAll("[data-store-badge]").forEach(n=>{n.addEventListener("click",()=>{let l=n.dataset.storeBadge;b&&m[l]&&(b.textContent=m[l],b.hidden=!1)})}),a.querySelectorAll("[data-bento-daily]").forEach(n=>{n.addEventListener("click",Mt)}),a.querySelectorAll("[data-bento-resume]").forEach(n=>{n.addEventListener("click",()=>{let{sim:l,isResume:v}=Lt();l&&(v&&I?I(l):A?.(l))})}),a.querySelectorAll("[data-sig-grade-jump]").forEach(n=>{n.addEventListener("click",()=>{let l=n.dataset.sigGradeJump;l&&we(l);let v=a.querySelector("#homeCatalogTitle");v?.scrollIntoView?.({behavior:Ue()?"auto":"smooth",block:"start"}),v?.focus?.({preventScroll:!0})})});let p=a.querySelector(".sig-lineage-track"),q=n=>{if(!p)return;let l=Math.max(220,Math.round(p.clientWidth*.72));p.scrollBy({left:n*l,behavior:Ue()?"auto":"smooth"})};a.querySelector("#btnLineagePrev")?.addEventListener("click",()=>q(-1)),a.querySelector("#btnLineageNext")?.addEventListener("click",()=>q(1)),p?.addEventListener("click",n=>{let l=n.target.closest("button[data-scholar-code]");if(!l)return;let v=l.dataset.scholarCode,c=(k?.()||[]).find(f=>f.code===v);c&&A?.(c)}),a.querySelectorAll("[data-catalog-view]").forEach(n=>{n.addEventListener("click",()=>{ba(n.dataset.catalogView||"grid")})}),a.querySelectorAll("[data-portal-action]").forEach(n=>{let l=n.dataset.portalAction;l==="tua"||l==="ty100"?i(n,N):l==="museum"&&i(n,oe),n.addEventListener("click",()=>{l==="city"?z?.():l==="campus"?J?.():l==="museum"?j?.():l==="tua"?X?.():l==="ty100"?U?.():l==="sandbox"?ye?.():l==="missions"&&K?.()})});for(let n of["efHero","dossier"]){let l=a.querySelector("#"+n+"Audio");l.addEventListener("click",()=>wa(n)),a.querySelector("#"+n+"Stop").addEventListener("click",()=>{P(),l.focus({preventScroll:!0})})}a.querySelectorAll("[data-ef-grade]").forEach(n=>{n.addEventListener("click",()=>{let l=a.querySelector("#homeSearch");ne(),we(n.dataset.efGrade||"all"),l.value.trim()&&l.focus()})}),a.querySelector("#efHeroTopics")?.addEventListener("click",n=>{let l=n.target.closest("[data-ef-topic]");if(!l)return;let v=l.dataset.efTopic||"all",w=E?.();w&&(w.homeTheme=v,w.homeSearch="",a.querySelector("#homeSearch").value=""),je(),te(),he()}),[a.querySelector("#homeSearch"),a.querySelector("#bentoHeroSearch")].filter(Boolean).forEach(n=>{n.addEventListener("input",()=>{De(n.value,n),n.id==="homeSearch"&&_t(n.value)}),n.addEventListener("focus",()=>{n.id==="homeSearch"&&n.value.trim()&&_t(n.value)}),n.addEventListener("blur",()=>{n.id==="homeSearch"&&window.setTimeout(()=>ne(),160)}),n.addEventListener("keydown",l=>{if(n.id==="homeSearch"){let v=a.querySelector("#homeSearchSuggest"),w=v&&!v.hidden?[...v.querySelectorAll("[data-suggest-code]")]:[];if(l.key==="ArrowDown"&&w.length){l.preventDefault(),O=(O+1)%w.length,n.setAttribute("aria-activedescendant",w[O].id),w[O].scrollIntoView({block:"nearest"}),w.forEach((c,f)=>{c.classList.toggle("is-active",f===O),c.setAttribute("aria-selected",String(f===O))});return}if(l.key==="ArrowUp"&&w.length){l.preventDefault(),O=(O-1+w.length)%w.length,n.setAttribute("aria-activedescendant",w[O].id),w[O].scrollIntoView({block:"nearest"}),w.forEach((c,f)=>{c.classList.toggle("is-active",f===O),c.setAttribute("aria-selected",String(f===O))});return}if(l.key==="Enter"&&w.length){l.preventDefault();let c=w[O>=0?O:0],f=(k?.()||[]).find(y=>y.code===c?.dataset.suggestCode);ne(),f&&A?.(f);return}}l.key==="Escape"&&(ne(),n.value?De(""):n.blur())})}),a.querySelectorAll(".home-grade-btn").forEach(n=>{n.addEventListener("click",()=>we(n.dataset.homeGrade||"all"))}),a.querySelectorAll("[data-rail-grade]").forEach(n=>{n.addEventListener("click",()=>we(n.dataset.railGrade||"all"))});let _=(n,l=null)=>{n&&qe(n);let v=a.querySelector("#studioDossier"),w=a.querySelector("#studioDossierBackdrop");v&&(Xe=l||document.activeElement,v.classList.add("is-sheet-open"),w&&(w.hidden=!1),a.querySelector("#btnDossierClose")?.focus?.({preventScroll:!0}))};a.querySelector("#btnDossierClose")?.addEventListener("click",()=>Ie({restoreFocus:!0})),a.querySelector("#studioDossierBackdrop")?.addEventListener("click",()=>Ie({restoreFocus:!0})),a.querySelector("#btnDossierLaunch")?.addEventListener("click",n=>{let l=n.currentTarget.dataset.dossierCode,v=(k?.()||[]).find(w=>w.code===l);Ie({restoreFocus:!1}),v&&A?.(v)}),a.querySelector("#btnDossierPlan")?.addEventListener("click",n=>{let l=n.currentTarget.dataset.dossierCode;l&&(ae?.(l),qe(l))});let L=a.querySelector("#homeGrid");L&&(L.addEventListener("pointerover",n=>{let l=n.target.closest(".home-card[data-sim-code]");!l||l.contains(n.relatedTarget)||n.pointerType==="touch"||(clearTimeout(ke),ke=setTimeout(()=>qe(l.dataset.simCode),160))},{passive:!0}),L.addEventListener("pointerleave",()=>clearTimeout(ke)),L.addEventListener("focusin",n=>{clearTimeout(ke);let l=n.target.closest(".home-card[data-sim-code]");l&&qe(l.dataset.simCode)}),L.addEventListener("click",n=>{let l=n.target.closest(".home-card-star");if(l){n.stopPropagation();let R=l.dataset.planCode;R&&ae?.(R);return}let v=n.target.closest(".home-card-preview");if(v){n.stopPropagation();let R=v.dataset.previewCode||v.closest(".home-card")?.dataset.simCode;R&&_(R,v);return}if(n.target.closest("[data-tf7-reset-filters]")){De(""),we("all");return}let c=n.target.closest(".home-card-launch, .unit-title-btn, .unit-screen");if(!c)return;let f=c.closest(".home-card"),y=c.dataset.launchCode||f?.dataset.simCode;if(!y)return;let T=(k?.()||[]).find(R=>R.code===y);T&&A?.(T)}))}function Ta(){typeof IntersectionObserver>"u"||(pe&&pe.disconnect(),pe=new IntersectionObserver(e=>{let t=rt();for(let r of e){if(!r.isIntersecting)continue;let s=r.target,i=at.get(s);if(i&&(!i.drawnOnce||i.theme!==t)){let o=ze(s);o&&Re(o,i)}}},{rootMargin:"260px 0px",threshold:.01}))}function Ft(){if(!a)return;let e=a.dataset.surface,t=Se();if(Ee(),e&&e!==t&&Me){let r=a.querySelector("#homeGrid");r&&r.children.length>0&&te()}}function Da(){if(!a)return;let e=Be(),t=a.querySelector("#bentoDailyTitle");t&&(t.textContent=e?e.title:"Deneyi Aç");let r=a.querySelector("#btnHeroDailyMeta"),s=a.querySelector("#btnHeroDailySim");e&&(r&&(r.textContent=e.title),s&&(s.title=`Günün Deneyi: ${e.title}`));let i=(k?.()||[]).length,u=(H||D)?.(),d=u instanceof Set?u.size:Array.isArray(u)?u.length:0;a.querySelector(".study-history").hidden=!d;let h=a.querySelector("#homeProgressText");h&&(h.textContent=`${d} / ${i} deney incelendi`);let{sim:m,isResume:b}=Lt(),p=a.querySelector("#bentoResumeKicker"),q=a.querySelector("#bentoResumeTitle");p&&(p.textContent=b?"Kaldığım Yer":"Önerilen Deney"),q&&(q.textContent=m?m.title:"Deney Seç")}function $a(){if(!a)return;let e=a.querySelector("#btnHomeResumeSim");if(e){let t=B?.();e.hidden=!t,t&&(e.title=`Son deney: ${t.title}`,e.textContent="Devam et · "+t.title)}Da(),Ft()}function It(){if(!a)return;let e=E?.()||{},t=String(e.homeGrade??"all");xa(t),it(t);let r=Array.isArray(e.lessonPlan)?e.lessonPlan.length:0,s=H||D,i=Array.isArray(s?.())?s().length:0,o=a.querySelector("#homePlanCount");o&&(o.textContent=String(r)),a.querySelectorAll("[data-rail-plan-count]").forEach(d=>{d.textContent=String(r)});let u=a.querySelector("#homeRecentCount");u&&(u.textContent=String(i)),a.querySelectorAll("[data-rail-recent-count]").forEach(d=>{d.textContent=String(i)}),a.querySelectorAll(".home-grade-btn").forEach(d=>{let h=d.dataset.homeGrade===t;d.classList.toggle("active",h),d.setAttribute("aria-pressed",String(h))}),a.querySelectorAll("[data-rail-grade]").forEach(d=>{let h=d.dataset.railGrade===t;d.classList.toggle("active",h),d.setAttribute("aria-pressed",String(h))})}function je(){if(!a)return;let e=a.querySelector("#homeUnitPills");if(!e)return;let t=k?.()||[],r=E?.()||{},s=String(r.homeGrade??"all"),i=r.homeTheme||"all";if(s==="plan"||s==="recent"){e.innerHTML="";return}let o=s==="all"?t:["deepening","enrichment","support"].includes(s)?t.filter(h=>!!h[s]):t.filter(h=>String(h.grade)===s),u=new Map;for(let h of o){let m=h.theme||"Genel";u.set(m,(u.get(m)||0)+1)}if(u.size<=1){e.innerHTML="";return}let d=[`<button type="button" class="unit-pill${i==="all"?" active":""}" data-unit="all" aria-pressed="${i==="all"}">Tüm Üniteler</button>`];for(let[h,m]of u.entries()){let b=i===h;d.push(`<button type="button" class="unit-pill${b?" active":""}" data-unit="${g(h)}" aria-pressed="${b}">${g(h)} <span class="unit-pill-count">${m}</span></button>`)}e.innerHTML=d.join(""),e.querySelectorAll(".unit-pill").forEach(h=>{h.addEventListener("click",()=>{let m=E?.(),b=h.dataset.unit||"all";m&&(m.homeTheme=b),je(),te();let p=typeof CSS<"u"&&CSS.escape?CSS.escape(b):b.replace(/["\\]/g,"\\$&");e.querySelector(`.unit-pill[data-unit="${p}"]`)?.focus()})})}function jt(){let e=k?.()||[],t=E?.()||{},r=String(t.homeGrade??"all"),s=t.homeTheme||"all",i=new Set(Array.isArray(t.lessonPlan)?t.lessonPlan:[]),o=Xt(t.homeSearch||"");if(r==="recent"){let u=H||D,d=Array.isArray(u?.())?u():[],h=new Map(e.map(b=>[b.code,b])),m=[];for(let b=d.length-1;b>=0;b-=1){let p=h.get(d[b]);p&&o(p)&&m.push(p)}return m}return e.filter(u=>{if(r==="plan"){if(!i.has(u.code))return!1}else{if(["deepening","enrichment","support"].includes(r)){if(!u[r])return!1}else if(r!=="all"&&String(u.grade)!==r)return!1;if(s!=="all"&&(u.theme||"Genel")!==s)return!1}return o(u)})}function te(){if(!a)return;let e=a.querySelector("#homeGrid");if(!e)return;let t=k?.()||[];clearTimeout(ke);let r=jt();a.querySelector("#btnHeroExploreLabel").textContent=r.length?`Deneyleri gör (${r.length})`:"Filtreleri incele";let s=a.querySelector("#btnDossierLaunch").dataset.dossierCode;r.some(c=>c.code===s)||(r.length?qe(r[0].code):W==="dossier"&&P());let i=E?.()||{},o=new Set(Array.isArray(i.lessonPlan)?i.lessonPlan:[]),d=(H||D)?.(),h=d instanceof Set?d:new Set(Array.isArray(d)?d:[]),m=String(i.homeGrade??"all")==="all"&&(i.homeTheme||"all")==="all"&&!String(i.homeSearch||"").trim(),b=a.querySelector("#homeProjects");if(b){let c=new Set(r.filter(T=>T.study).map(T=>T.projectUnit||1)),f=m;b.hidden=!f&&!c.size;let y=0;b.querySelectorAll("[data-project]").forEach(T=>{let R=T.dataset.project.includes(".")?T.dataset.project:Number(T.dataset.project),xe=b.hidden||!f&&!c.has(R);T.hidden=xe,xe||(y+=1),T.onclick=()=>F?.(R)});let C=b.querySelector("#homeProjectsCount");C&&(C.textContent=`${y} proje`),b.open=!f&&y>0&&y<=2&&!window.matchMedia("(max-width: 760px)").matches}se=-1;let p=a.querySelector("#tf7Count"),q=a.querySelector("#tf7RackHead"),_=vt.find(c=>c.key===String(i.homeGrade))?.label||"Tümü";a.querySelector("#studyFilterSummary").textContent=[_,i.homeTheme!=="all"&&i.homeTheme,i.homeSearch&&`“${i.homeSearch}”`].filter(Boolean).join(" · ");let L=r.length!==t.length;if(p&&(p.hidden=!L,p.textContent=L?`${r.length} / ${t.length}`:""),q&&q.classList.toggle("has-count",L),pe&&pe.disconnect(),!r.length){let c=!String(i.homeSearch||"").trim(),f=String(i.homeGrade)==="plan"&&c,y=String(i.homeGrade)==="recent"&&c,C=f?"Ders planında henüz deney yok.":y?"Henüz incelediğin bir deney yok.":"Aramayla eşleşen deney bulunamadı.",T=f?"Herhangi bir deney kartındaki yer imine basarak ders akışını oluşturabilirsin.":y?"Herhangi bir deneyi açtığında en son incelediklerin burada kronolojik olarak listelenir.":"Farklı bir anahtar kelime dene veya sınıf/ünite filtrelerini sıfırla.";e.innerHTML=`
        <div class="rack-empty" role="status">
          <strong>${C}</strong>
          <p>${T}</p>
          <button type="button" class="btn primary small" data-tf7-reset-filters>Filtreleri Sıfırla</button>
        </div>
      `;return}let n=r,l=null,v="";if(G.archetype==="cockpit"&&m){let c=B?.(),f=c||Be()||r[0],y=f?r.findIndex(C=>C.code===f.code):-1;y>=0&&(l=r[y].code,v=c?"Kaldığın Yerden Devam Et":"Öne Çıkan Deney",y>0&&(n=[r[y],...r.slice(0,y),...r.slice(y+1)]))}let w=document.createDocumentFragment();n.forEach(c=>{let f=Ye[c.grade]||"var(--accent)",y=x?x(c):c.code,C=M?M(c):`${c.grade}. sınıf · ${c.theme||""}`,T=Jt(c)||c.outcome||c.context||c.description||C,R=o.has(c.code),xe=h.has(c.code),nt=!!(l&&c.code===l),Kt=ct(c,{compact:!0}),_a=c.enrichmentOnly?c.fenLisesi?"enrich-pill is-fl":"enrich-pill":"enrich-pill is-inline",Zt=dt(c,{compact:!0}),za=c.supportOnly?"support-pill":"support-pill is-inline",me=document.createElement("article");me.className=`unit home-card${nt?" is-featured":""}`,me.setAttribute("role","listitem"),me.dataset.simCode=c.code,me.dataset.grade=String(c.grade||""),me.innerHTML=`
        <div class="unit-screen" title="Deneyi aç: ${g(c.title)}">
          <div class="unit-canvas-slot" aria-hidden="true"></div>
        </div>

        <div class="unit-body">
          <div class="unit-code-row">
            <span class="unit-meta-left">
              ${nt?`<span class="unit-featured-badge">${bt}<span>${v}</span></span>`:`<span class="grade-dot" style="--dot: ${f}" aria-hidden="true"></span>`}
              <span class="unit-code">${g(y)}</span>
              ${Kt?`<span class="${_a}" title="${g(c.deepeningRef||c.enrichmentRef||ct(c))}">${g(Kt)}</span>`:""}
              ${Zt?`<span class="${za}" title="${g(c.supportRef||dt(c))}">${g(Zt)}</span>`:""}
              ${xe&&!nt?'<span class="visited-pill">İncelendi</span>':""}
            </span>
            <button
              type="button"
              class="favsw home-card-star${R?" on":""}"
              data-plan-code="${g(c.code)}"
              aria-pressed="${R}"
              aria-label="${R?"Ders planından çıkar":"Ders planına ekle"}: ${g(c.title)}"
              title="${R?"Ders planından çıkar":"Ders planına ekle"}"
            >${Ka}</button>
          </div>
          <h3 class="unit-title">
            <button type="button" class="unit-title-btn" data-launch-code="${g(c.code)}">${fe(c.title)}</button>
          </h3>
          <p class="unit-desc">${fe(T)}</p>
        </div>

        <div class="unit-foot">
          <span class="tag">${g(c.theme||"")}</span>
          <span class="unit-foot-actions">
            <button
              type="button"
              class="home-card-preview"
              data-preview-code="${g(c.code)}"
              aria-label="Deneyi önizle: ${g(c.title)}"
            >Önizle</button>
            <button
              type="button"
              class="unit-launch-link home-card-launch"
              data-launch-code="${g(c.code)}"
              aria-label="Deneyi aç: ${g(c.title)}"
            ><span>Deneyi aç</span>${Na}</button>
          </span>
        </div>
      `;let Pe=me.querySelector(".unit-canvas-slot");if(Pe){let Yt={sim:c,drawnOnce:!1,theme:null};if(at.set(Pe,Yt),pe)pe.observe(Pe);else{let Ut=ze(Pe);Ut&&Re(Ut,Yt)}}w.appendChild(me)}),e.innerHTML="",e.appendChild(w)}function Pt(e){if(!Ae||!a||!document.body.contains(a))return;if(e.key==="Escape"){if(a.querySelector("#studioDossier.is-sheet-open")){e.preventDefault(),Ie();return}if(ue){e.preventDefault(),Ge({restoreFocus:!0});return}}if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==="k"){let s=a.querySelector("#homeSearch");s&&(e.preventDefault(),s.focus(),s.select());return}if(e.ctrlKey||e.metaKey||e.altKey)return;let t=(document.activeElement?.tagName||"").toLowerCase();if(t==="input"||t==="textarea"||t==="select"||document.activeElement?.isContentEditable)return;if(e.key==="/"){let s=a.querySelector("#homeSearch");s&&(e.preventDefault(),s.focus(),s.select());return}let r=e.key.toLowerCase();if(e.key==="1"||e.key==="2"||e.key==="3"){let i=a.querySelectorAll(".study-choices button")[Number(e.key)-1];i&&(e.preventDefault(),i.click());return}if(r==="c"&&$){let s=a.querySelector("#btnClassRevealLock");s&&(e.preventDefault(),s.click());return}if(r==="n"){let s=a.querySelector("#btnNextQuestion");s&&!s.hidden&&(e.preventDefault(),s.click());return}if(r==="s"){e.preventDefault(),zt(!$);return}if(r==="j"||e.key==="ArrowDown"){let s=a.querySelector("#homeGrid");(s?s.querySelectorAll(".home-card[data-sim-code]"):[]).length&&(e.preventDefault(),Bt(se<0?0:se+1));return}if(r==="k"||e.key==="ArrowUp"){se>=0&&(e.preventDefault(),Bt(se-1));return}if(e.key==="Enter"&&se>=0&&t==="body"){let o=a.querySelectorAll("#homeGrid .home-card[data-sim-code]")[se]?.dataset.simCode,u=(k?.()||[]).find(d=>d.code===o);u&&(e.preventDefault(),A?.(u))}}function Ha(){if(Ot(),!a)return;if(!qt){qt=!0;let i=E?.();try{let o=new URLSearchParams(window.location.search),u=o.get("grade"),d=o.get("q");if(u&&Je.has(u)){if(i&&(i.homeGrade=u),d!==null&&Object.hasOwn(Ce,u)){let h=Number.parseInt(d,10);Number.isInteger(h)&&h>=0&&(He[u]=h%Ce[u].length)}}else if(i&&(!i.homeGrade||i.homeGrade==="all")){let h=xt();h!=="all"&&(i.homeGrade=h)}}catch{if(i&&(!i.homeGrade||i.homeGrade==="all")){let u=xt();u!=="all"&&(i.homeGrade=u)}}}$a(),It();let t=(E?.()||{}).homeSearch||"",r=a.querySelector("#homeSearch"),s=a.querySelector("#bentoHeroSearch");r&&document.activeElement!==r&&r.value!==t&&(r.value=t),s&&document.activeElement!==s&&s.value!==t&&(s.value=t),je(),te()}function Nt(e){e.preventDefault(),be=e;let t=a?.querySelector("#btnPwaInstall");t&&(t.hidden=!1)}function Vt(){be=null;let e=a?.querySelector("#btnPwaInstall");e&&(e.hidden=!0)}function Ga(){Ot(),!Ae&&(Ae=!0,window.addEventListener("pagehide",P),window.addEventListener("keydown",Pt),window.addEventListener("beforeinstallprompt",Nt),window.addEventListener("appinstalled",Vt),document.addEventListener("pointerdown",Ct))}function Oa(){Ae&&(Ae=!1,clearTimeout(ke),window.removeEventListener("pagehide",P),P(),window.removeEventListener("keydown",Pt),window.removeEventListener("beforeinstallprompt",Nt),window.removeEventListener("appinstalled",Vt),document.removeEventListener("pointerdown",Ct),Ge({restoreFocus:!1}),Qe&&(window.cancelAnimationFrame(Qe),Qe=0))}return{render:Ha,start:Ga,stop:Oa,stopGuideAudio:P,syncTheme:Ft,setLayout:Ma,setDesign:Gt,getSurfaceDark:()=>Se()==="dark",setSurfaceDark:La,selectHeroChapter:ka}}export{qr as createHomeTF7};
