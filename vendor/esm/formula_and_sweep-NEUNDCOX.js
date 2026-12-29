import{a as za,b as Sa,c as Ea,d as Ta}from"./chunk-CXSYX6FA.js";import{sb as Ba,wb as Na,xb as Pa,zb as Ia}from"./chunk-BJG6CGMP.js";import{o as ua}from"./chunk-YDTVXCX7.js";import{p as Z,q as ca,t as pa}from"./chunk-MWT3ROR5.js";import{J as Ma,M as Fa,V as la,a as K,b as ba,c as va,da as Aa,f as N,g as J,h as ga,o as $a,p as ya,x as xa,y as _a}from"./chunk-DRRXYZ42.js";import"./chunk-MNWFL3TM.js";var Ca="tf7-formula-sweep-styles",Va=1,Ka=60;function Q(f){return String(f??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function a(f,e=2){if(f==null||Number.isNaN(f))return"—";if(typeof f!="number")return String(f);if(!Number.isFinite(f))return"∞";let y=Math.abs(f);return y>0&&(y>=1e6||y<.001)?f.toExponential(Math.min(2,e)):f.toFixed(e).replace(/(\.\d*?[1-9])0+$/,"$1").replace(/\.0+$/,"")}function Ga(f,e=3){let y=a(Math.abs(f),e);return f<0?`−${y}`:y}function ra(f){if(typeof f=="number")return Number.isFinite(f)?f:NaN;let e=String(f??"").trim();if(!e||e==="—"||e==="-"||/^yok$/i.test(e)||/^nan$/i.test(e))return NaN;if(/[/:–]/.test(e))return NaN;let y=e.replace(/\u2212/g,"-").replace(/^[≈~%+\s]+/,"").replace(/%$/,"").trim();if(y=y.replace(/([+-]?\d+(?:[.,]\d+)?)\s*[×x]\s*10\^?\s*([+-]?\d+)/i,"$1e$2"),y.includes(",")&&!y.includes(".")&&(y=y.replace(",",".")),!/^[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(y))return NaN;let c=Number(y);return Number.isFinite(c)?c:NaN}function Ha(f){return f&&f.type!=="select"&&typeof f.min=="number"&&typeof f.max=="number"&&Number.isFinite(f.min)&&Number.isFinite(f.max)&&f.max>f.min}function Ra(f,e){let y=e?.[f.id]!==void 0?e[f.id]:f.default;if(f.type==="select"&&Array.isArray(f.options)){let x=f.options.find(p=>String(p.value)===String(y));return x?x.label:String(y??"—")}let c=Number(y),z=f.unit?` ${f.unit}`:"";if(Number.isFinite(c)){let x=typeof f.step=="number"&&f.step<1?Math.min(3,Math.max(1,String(f.step).split(".")[1]?.length||2)):2;return`${a(c,x)}${z}`}return`${String(y??"—")}${z}`}function r(f,e,y=0){let c=Number(f?.[e]);return Number.isFinite(c)?c:y}function fa(f,e,y=null,c=void 0){let z={};for(let p of f.controls||[]){let D=e?.[p.id];z[p.id]=D!==void 0?D:p.default}y!==null&&(z[y]=c);let x={t:0,finished:!1,syncUI(){}};e?.activeScreen!==void 0?x.activeScreen=e.activeScreen:Array.isArray(f.screens)&&f.screens.length>0&&(x.activeScreen=f.screens[0].id),Object.assign(x,z);try{if(typeof f.init=="function"){let p=f.init(x);p&&typeof p=="object"&&p!==x&&(x=p),Object.assign(x,z),e?.activeScreen!==void 0&&(x.activeScreen=e.activeScreen)}if(y!==null&&typeof f.onControlChange=="function"&&f.onControlChange(x,y,!1),typeof f.update=="function"){let p=Va/Ka;for(let D=0;D<Ka&&!x.finished;D++)x.t=(D+1)*p,f.update(x,p)}return f.measure?.(x)??null}catch{return null}}function wa(){if(typeof document>"u"||document.getElementById(Ca))return;let f=document.createElement("style");f.id=Ca,f.textContent=`
    /* === #2 Canlı Adım Adım Formül Çözücü (TF-7) === */
    #tf7FormulaSolver {
      position: fixed;
      right: calc(var(--inspector-w, 340px) + 16px);
      bottom: 68px;
      z-index: 920;
      width: min(410px, calc(100vw - var(--inspector-w, 340px) - 32px));
      max-height: min(74vh, 580px);
      display: none;
      flex-direction: column;
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      border-top: 3px solid var(--tf7-orange, #0F6B63);
      border-radius: var(--tf7-r, 4px);
      box-shadow: var(--tf7-elev-lg, 0 8px 24px rgba(21, 23, 26, 0.16));
      font-family: var(--tf7-sans, 'Archivo', system-ui, sans-serif);
      overflow: hidden;
    }
    body.inspector-closed #tf7FormulaSolver {
      right: 16px;
      width: min(410px, calc(100vw - 28px));
    }
    @media (max-width: 900px) {
      #tf7FormulaSolver {
        right: 16px;
        width: min(410px, calc(100vw - 28px));
      }
    }
    #tf7FormulaSolver.is-open {
      display: flex;
    }
    .tf7-fs-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      background: var(--tf7-panel2, #E9E6DD);
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-fs-head-left {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .tf7-fs-kicker {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-fs-code {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 10.5px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 3px;
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      color: var(--tf7-orange, #0F6B63);
    }
    .tf7-fs-title {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tf7-fs-close {
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      color: var(--tf7-ink, #15171A);
      border-radius: var(--tf7-r, 4px);
      padding: 4px 9px;
      font: 700 12px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
      flex-shrink: 0;
    }
    .tf7-fs-close:hover {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-fs-body {
      padding: 11px 12px 13px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .tf7-fs-sec {
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
      padding: 8px 10px;
    }
    .tf7-fs-sec-head {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-fs-step-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 17px;
      height: 17px;
      border-radius: 3px;
      background: var(--tf7-orange-bg, #0F6B63);
      color: #FFFFFF;
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 10.5px;
      font-weight: 700;
    }
    .tf7-fs-givens {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .tf7-fs-chip {
      display: inline-flex;
      align-items: baseline;
      gap: 5px;
      padding: 3px 7px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      font-size: 11.5px;
    }
    .tf7-fs-chip-k {
      color: var(--tf7-mut, #50565E);
      font-weight: 600;
    }
    .tf7-fs-chip-v {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 11.5px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
    }
    .tf7-fs-formula-box {
      padding: 8px 10px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border-left: 3px solid var(--tf7-orange, #0F6B63);
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-variant-numeric: tabular-nums;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      margin-bottom: 6px;
      line-height: 1.65;
      word-break: break-word;
    }
    .math-eq-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 10px;
    }
    .math-eq-chip {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 2px;
      padding: 2px 7px;
      border-radius: 4px;
      background: var(--tf7-panel2, rgba(21, 23, 26, 0.05));
      border: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .math-frac {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      vertical-align: middle;
      margin: 0 0.22em;
      line-height: 1.1;
      font-size: 0.9em;
    }
    .math-frac-compact {
      font-size: 0.76em;
      margin: 0 0.14em;
      line-height: 1.02;
    }
    .math-num {
      padding: 0 3px 1px;
      border-bottom: 1.25px solid currentColor;
      text-align: center;
    }
    .math-den {
      padding: 1px 3px 0;
      text-align: center;
    }
    .math-sqrt {
      display: inline-flex;
      align-items: stretch;
      vertical-align: middle;
      margin: 0 0.14em;
    }
    .math-sqrt-sign {
      font-size: 1.15em;
      line-height: 1;
      padding-right: 1px;
      display: inline-flex;
      align-items: flex-end;
    }
    .math-radicand {
      border-top: 1.3px solid currentColor;
      padding: 1px 3px 0 2px;
      line-height: 1.2;
      display: inline-flex;
      align-items: center;
    }
    .math-vec {
      position: relative;
      display: inline-block;
      padding-top: 0.14em;
    }
    .math-vec::before {
      content: '→';
      position: absolute;
      top: -0.52em;
      left: 50%;
      transform: translateX(-50%);
      font-size: 0.62em;
      line-height: 1;
      font-style: normal;
    }
    .tf7-fs-note {
      font-size: 11.5px;
      color: var(--tf7-orange, #0F6B63);
      font-weight: 600;
      margin-bottom: 6px;
      line-height: 1.35;
    }
    .tf7-fs-steps {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .tf7-fs-step-line {
      padding: 6px 8px;
      border-radius: 3px;
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      font-size: 12px;
      line-height: 1.6;
      color: var(--tf7-ink2, #32373D);
    }
    .tf7-fs-step-label {
      display: block;
      font-size: 10.5px;
      font-weight: 700;
      color: var(--tf7-mut, #50565E);
      margin-bottom: 2px;
    }
    .tf7-fs-step-math {
      display: block;
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-variant-numeric: tabular-nums;
      font-size: 11.5px;
      color: var(--tf7-ink, #15171A);
      line-height: 1.65;
      word-break: break-word;
    }
    .tf7-fs-results {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(162px, 1fr));
      gap: 6px;
    }
    .tf7-fs-res-badge {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 6px 8px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
    }
    .tf7-fs-res-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--tf7-mut, #50565E);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tf7-fs-res-val {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 13px;
      font-weight: 700;
      color: var(--tf7-orange, #0F6B63);
    }
    .tf7-fs-empty {
      font-size: 12px;
      color: var(--tf7-mut, #50565E);
      padding: 6px 2px;
    }

    /* === #4 Otomatik Parametre Süpürücü Modalı (TF-7) === */
    #paramSweepModal .tf7-ps-dialog {
      width: min(980px, 96vw);
      max-height: 90vh;
    }
    .tf7-ps-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 10px 14px;
      padding: 12px 18px;
      background: var(--tf7-panel2, #E9E6DD);
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-ps-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 170px;
      flex: 1 1 190px;
    }
    .tf7-ps-field.tf7-ps-steps-field {
      flex: 0 0 auto;
      min-width: auto;
    }
    .tf7-ps-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ps-select {
      height: 34px;
      padding: 0 9px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font: 600 12.5px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
    }
    .tf7-ps-seg {
      display: inline-flex;
      gap: 4px;
    }
    .tf7-ps-seg-btn {
      height: 34px;
      min-width: 40px;
      padding: 0 10px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font: 700 12.5px var(--tf7-mono, 'Space Mono', monospace);
      cursor: pointer;
    }
    .tf7-ps-seg-btn:hover {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-ps-seg-btn.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ps-run-btn {
      height: 34px;
      padding: 0 16px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-orange, #0F6B63);
      background: var(--tf7-orange-bg, #0F6B63);
      color: #FFFFFF;
      font: 700 12.5px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
      white-space: nowrap;
    }
    .tf7-ps-run-btn:hover {
      background: var(--tf7-orange-hover, #DF4200);
    }
    .tf7-ps-run-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .tf7-ps-content {
      display: grid;
      grid-template-columns: minmax(250px, 0.9fr) minmax(320px, 1.35fr);
      gap: 14px;
      padding: 14px 18px;
      overflow-y: auto;
      flex: 1;
      min-height: 290px;
    }
    @media (max-width: 760px) {
      .tf7-ps-content {
        grid-template-columns: 1fr;
      }
    }
    .tf7-ps-card {
      display: flex;
      flex-direction: column;
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
      overflow: hidden;
    }
    .tf7-ps-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 11px;
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ps-table-wrap {
      overflow: auto;
      max-height: 340px;
      flex: 1;
      background: var(--tf7-panel, #F3F1EB);
    }
    .tf7-ps-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    .tf7-ps-table th,
    .tf7-ps-table td {
      padding: 7px 10px;
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
      text-align: left;
    }
    .tf7-ps-table th {
      position: sticky;
      top: 0;
      background: var(--tf7-panel2, #E9E6DD);
      font-size: 11px;
      font-weight: 700;
      color: var(--tf7-ink2, #32373D);
    }
    .tf7-ps-table td.mono {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 12px;
    }
    .tf7-ps-table td.idx {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-mut, #50565E);
      width: 34px;
    }
    .tf7-ps-chart-wrap {
      padding: 10px;
      background: var(--tf7-panel, #F3F1EB);
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex: 1;
    }
    .tf7-ps-canvas {
      width: 100%;
      height: 270px;
      display: block;
      border-radius: 3px;
    }
    .tf7-ps-fit-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 10px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      font-size: 11.5px;
    }
    .tf7-ps-fit-eq {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
    }
    .tf7-ps-fit-r2 {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 3px;
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      color: var(--tf7-orange, #0F6B63);
    }
    .tf7-ps-fit-mode {
      display: inline-flex;
      gap: 4px;
    }
    .tf7-ps-fit-pill {
      padding: 2px 7px;
      border-radius: 3px;
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink2, #32373D);
      font: 600 11px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
    }
    .tf7-ps-fit-pill.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ps-footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 11px 18px;
      background: var(--tf7-panel2, #E9E6DD);
      border-top: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-ps-status {
      font-size: 12px;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ps-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .tf7-ps-btn {
      height: 32px;
      padding: 0 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font: 700 12px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
    }
    .tf7-ps-btn:hover:not(:disabled) {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-ps-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .tf7-ps-btn-accent {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ps-btn-accent:hover:not(:disabled) {
      opacity: 0.92;
    }
    .tf7-ps-empty {
      padding: 26px 14px;
      text-align: center;
      font-size: 12.5px;
      color: var(--tf7-mut, #50565E);
      line-height: 1.5;
    }
  `,document.head.appendChild(f)}var Ya={Cs:2.14,Na:2.28,K:2.3,Ca:2.87,Zn:4.3,Cu:4.7,Pt:5.65},qa={water:1.33,glass:1.5,diamond:2.42,oil:1.47,air:1},Oa={a:20,b:40,c:75},ja={copper:168e-10,aluminum:282e-10,tungsten:56e-9,nichrome:11e-7,iron:971e-10};function Wa(f,e,y){let c=String(f?.code||""),z=t=>{let n=f.controls?.find(s=>s.id===t);return n?.options?.find(s=>s.value===(e?.[t]??n.default))?.label??"—"},x=r(e,"t",0),p=K.g;if(c==="FİZ.11.1.1"||c==="FİZ.11.1.2"){let t=r(e,"H",45),n=r(e,"g",10),s=Math.sqrt(2*Math.max(0,t)/Math.max(.1,n)),l=Math.min(r(e,"simT",x),s),o=.5*n*l*l,i=n*l,m=Math.sqrt(2*n*Math.max(0,t));return{formula:"h = ½·g·t²   |   v = g·t   |   t_uçuş = √(2H / g)",steps:[{label:"Uçuş Süresi",math:`t_uçuş = √(2 × ${a(t)} / ${a(n)}) = √(${a(2*t/n)}) = ${a(s)} s`},{label:"Yere Çarpma Hızı",math:`v_son = √(2 × ${a(n)} × ${a(t)}) = ${a(m)} m/s`},{label:`Anlık Durum (t = ${a(l)} s)`,math:`Δh = ½ × ${a(n)} × (${a(l)})² = ${a(o)} m  ⇒  v = ${a(i)} m/s`}]}}if(c==="FİZ.11.1.1-vakum"){let t=r(e,"H",6),n=(la[e?.planet]||la.earth).g,s=Number(e?.vacuum??1)===1,l=Math.sqrt(2*t/n),o=n*l,i=Math.sqrt(n/2.2),m=s?l:i/n*Math.acosh(Math.exp(n*t/(i*i))),u=[{label:s?"Serbest Düşme Süresi (Bilye ve Tüy)":"Bilye Serbest Düşme Süresi",math:`t_bilye = √(2 × ${a(t)} / ${a(n)}) = ${a(l)} s`},{label:"Bilye Çarpma Sürati",math:`v = √(2 × ${a(n)} × ${a(t)}) ≈ ${a(o)} m/s`}];return s||u.push({label:"Hava Ortamında Tüy Düşüşü (Karesel Direnç)",math:`v_limit,tüy = ${a(i)} m/s  ⇒  t_tüy = ${a(m)} s (Δt = +${a(m-l)} s)`}),{formula:s?"t = √(2H / g)   |   v = √(2gH)":"t_bilye = √(2H / g)   |   F_direnç = k·v² (Havalı ortamda tüy yavaşlar)",note:s?"Vakumda hava direnci yoktur; tüm cisimler kütleden bağımsız aynı g ivmesiyle düşer.":"Hava dolu ortamda tüy üzerindeki hava direnci düşüşü geciktirir; yalnızca bilye vakum serbest düşmesine yakın hareket eder.",steps:u}}if(c==="FİZ.11.1.2-dusey"){let t=r(e,"v0",20),n=r(e,"h0",10),s=r(e,"g",10),l=Math.max(0,t/s),o=n+(t>0?t*t/(2*s):0),i=(t+Math.sqrt(Math.max(0,t*t+2*s*n)))/s;return{formula:"y(t) = h₀ + v₀·t − ½·g·t²   |   v(t) = v₀ − g·t   |   h_max = h₀ + v₀²/(2g)",steps:[{label:"Tepe Noktası Süresi ve Yüksekliği",math:`t_tepe = ${a(t)} / ${a(s)} = ${a(l)} s  ⇒  h_max = ${a(n)} + (${a(t)})²/(2×${a(s)}) = ${a(o)} m`},{label:"Toplam Uçuş Süresi",math:`t_uçuş = (${a(t)} + √(${a(t*t)} + 2×${a(s)}×${a(n)})) / ${a(s)} = ${a(i)} s`}]}}if(c==="FİZ.11.1.3"){let t=r(e,"v0x",18),n=r(e,"H",35),s=r(e,"g",10),l=Math.sqrt(2*Math.max(0,n)/Math.max(.1,s)),o=t*l,i=Math.min(r(e,"simT",x),l),m=-s*i,u=Math.hypot(t,m);return{formula:"t_uçuş = √(2H / g)   |   x_menzil = v₀x·t_uçuş   |   v = √(v₀x² + (g·t)²)",steps:[{label:"Düşey Hareketten Uçuş Süresi",math:`t_uçuş = √(2 × ${a(n)} / ${a(s)}) = ${a(l)} s`},{label:"Yatay Menzil (v_x sabit)",math:`x = ${a(t)} × √(2 × ${a(n)} / ${a(s)}) ≈ ${a(o)} m`},{label:`Bileşke Hız (t = ${a(i)} s)`,math:`v_y = −${a(s)}×${a(i)} = ${a(m)} m/s  ⇒  |v| = √(${a(t)}² + (${a(m)})²) = ${a(u)} m/s`}]}}if(c==="FİZ.11.1.3-egik"){let t=r(e,"v0",18),n=r(e,"theta",45),s=r(e,"h0",0),l=r(e,"g",10),o=t*Math.cos(N(n)),i=t*Math.sin(N(n)),m=s+i*i/(2*l),u=(i+Math.sqrt(Math.max(0,i*i+2*l*s)))/l,d=o*u;return{formula:"v₀x = v₀·cosθ, v₀y = v₀·sinθ   |   h_max = h₀ + v₀y²/(2g)   |   R = v₀x·t_uçuş",steps:[{label:"İlk Hız Bileşenleri",math:`v₀x = ${a(t)}·cos(${a(n)}°) = ${a(o)} m/s  |  v₀y = ${a(t)}·sin(${a(n)}°) = ${a(i)} m/s`},{label:"Maksimum Yükseklik",math:`h_max = ${a(s)} + (${a(i)})² / (2×${a(l)}) = ${a(m)} m`},{label:"Uçuş Süresi ve Menzil",math:`t_uçuş = ${a(u)} s  ⇒  R = ${a(o)} × ${a(u)} = ${a(d)} m`}]}}if(c==="FİZ.11.1.8"){let t=r(e,"m",75),n=r(e,"A",.8),s=r(e,"Cd",1),l=1.225,o=t*p,i=Math.max(1e-6,l*s*n),m=Math.sqrt(2*o/i);return{formula:"F_hava = ½·ρ·C_d·A·v²   |   v_limit = √(2·m·g / (ρ·C_d·A))",steps:[{label:"Ağırlık (Denge Şartı: F_hava = m·g)",math:`G = ${a(t)} × ${a(p)} = ${a(o)} N`},{label:"Limit Hız Hesabı (ρ = 1.225 kg/m³)",math:`v_limit = √(2 × ${a(o)} / (1.225 × ${a(s)} × ${a(n)})) = ${a(m)} m/s`}]}}if(c==="FİZ.11.1.4"){let t=r(e,"m1",4),n=r(e,"m2",2.5);if(e.lawMode==="first"){let _=r(e,"v0",4),M=r(e,"muK",.25),h=r(e,"simT"),v=r(e,"v",Math.max(0,_-M*p*h)),g=r(e,"a",v>1e-6?-M*p:0);return{formula:"ΣF = m·a   |   ΣF = 0 ise hız sabittir",steps:[{label:"Anlık Hız",math:`v = max(0, ${a(_)} − ${a(M)} × ${a(p)} × ${a(h)}) = ${a(v)} m/s`},{label:v>1e-6?"Hareket Sırasında":"Durduktan Sonra",math:`a = ${a(g)} m/s²   |   |ΣF| = m₁·|a| = ${a(t*Math.abs(g))} N`}]}}if(e.lawMode==="third"){let _=r(e,"fPush",25);return{formula:"F₁→₂ = −F₂→₁   |   |a| = |F| / m",steps:[{label:"Birinci Cisim (Sola)",math:`|a₁| = ${a(_)} / ${a(t)} = ${a(_/t)} m/s²`},{label:"İkinci Cisim (Sağa)",math:`|a₂| = ${a(_)} / ${a(n)} = ${a(_/n)} m/s²`}]}}let s=r(e,"muS",.35),l=r(e,"muK",.25),o=Math.min(l,s),i=n*p,m=s*t*p,u=o*t*p,d=i>m,$=d?Math.max(0,(i-u)/(t+n)):0,b=n*(p-$);return{formula:"F_net = m₂·g − f_k = (m₁ + m₂)·a   |   T = m₂·(g − a)",steps:[{label:"Çeken Ağırlık ve Statik Eşik",math:`m₂g = ${a(n)}×${a(p)} = ${a(i)} N  |  f_s,max = ${a(s)}×${a(t)}×${a(p)} = ${a(m)} N`},{label:d?"Sistem İvmesi (m₂g > f_s,max)":"Denge Durumu (m₂g ≤ f_s,max)",math:d?`a = (${a(i)} − ${a(u)}) / (${a(t)} + ${a(n)}) = ${a($)} m/s²`:"Cisim harekete geçmez ⇒ a = 0 m/s²"},{label:"İp Gerilmesi",math:`T = ${a(n)} × (${a(p)} − ${a($)}) = ${a(b)} N`}]}}if(c==="FİZ.11.1.5"){let t=r(e,"alpha",30),n=r(e,"m",4),s=r(e,"muS",.45),l=r(e,"muK",.3),o=Math.min(l,s),i=N(t),m=n*p*Math.sin(i),u=n*p*Math.cos(i),d=s*u,$=o*u,b=m>d,_=b?Math.max(0,(m-$)/n):0;return{formula:"G_∥ = m·g·sinα   |   N = m·g·cosα   |   a = g·(sinα − μ_k·cosα)",steps:[{label:"Ağırlık Bileşenleri",math:`G_∥ = ${a(n)}×${a(p)}×sin(${a(t)}°) = ${a(m)} N  |  N = ${a(u)} N`},{label:"Sürtünme Kontrolü",math:`f_s,max = ${a(s)}×${a(u)} = ${a(d)} N  |  f_k = ${a(o)}×${a(u)} = ${a($)} N`},{label:"Net İvme",math:b?`a = (${a(m)} − ${a($)}) / ${a(n)} = ${a(_)} m/s²`:"G_∥ ≤ f_s,max ⇒ Kayma yok (a = 0 m/s²)"}]}}if(c==="FİZ.11.1.5-asansor"){let t=r(e,"m",60),n=r(e,"a",2.6),s=t*p,l=Math.max(0,t*(p+n));return{formula:"N = m·(g + a)   |   G = m·g   (Yukarı yön +)",steps:[{label:"Gerçek Ağırlık",math:`G = ${a(t)} × ${a(p)} = ${a(s)} N`},{label:"Görünür Ağırlık (Dinamometre)",math:`N = ${a(t)} × (${a(p)} ${n>=0?"+":"−"} ${a(Math.abs(n))}) = ${a(l)} N (${a(l/p)} kg)`}]}}if(c==="FİZ.11.1.6"){let t=r(e,"fApp",20),n=r(e,"m",5),s=r(e,"muS",.6),l=r(e,"muK",.35),o=Math.min(l,s),i=n*p,m=s*i,u=o*i,d=t>m,$=d?Math.max(0,(t-u)/n):0;return{formula:"f_s,max = μ_s·N   |   f_k = μ_k·N   |   a = (F − f_k) / m",note:"Sürtünme kuvveti temas yüzeyinin alanına bağlı değildir; yalnızca N ve sürtünme katsayısına bağlıdır.",steps:[{label:"Normal Kuvvet ve Eşikler",math:`N = ${a(n)}×${a(p)} = ${a(i)} N  ⇒  f_s,max = ${a(m)} N,  f_k = ${a(u)} N`},{label:d?"Hareket Hâli (F > f_s,max)":"Durgun Hâl (F ≤ f_s,max)",math:d?`a = (${a(t)} − ${a(u)}) / ${a(n)} = ${a($)} m/s²`:`f_s = F = ${a(t)} N  ⇒  F_net = 0, a = 0 m/s²`}]}}if(c==="FİZ.11.1.9"){let t=r(e,"r",2.4),n=r(e,"omega",2),s=r(e,"m",1.5),l=e?.activeScreen==="cut"||Number(e?.cut)===1,o=l&&Number(e?.cut)===1,i=n*t,m=o?0:n*n*t,u=o?0:s*m,d=n>0?2*Math.PI/n:1/0;return l?{formula:o?"İp Kesildi: F_net = 0   |   a_m = 0   |   v = ω·r (Teğet sabit hız)":"v = ω·r   |   a_m = ω²·r = v²/r   |   F_m = m·a_m   |   T = 2π/ω",note:o?"İp kesildiğinde merkezcil kuvvet sıfırlanır; cisim eylemsizlik gereği koptuğu noktadan teğet doğrultuda sabit hızla düz gider.":void 0,steps:o?[{label:"Teğetsel Hız (Korunur)",math:`v = ${a(n)} × ${a(t)} = ${a(i)} m/s`},{label:"Merkezcil İvme ve Kuvvet (İp Koptu)",math:"F_m = 0 N  ⇒  a_m = 0 m/s² (Doğrusal sabit hızlı hareket)"}]:[{label:"Çizgisel Hız ve Periyot",math:`v = ${a(n)} × ${a(t)} = ${a(i)} m/s  |  T = 2π / ${a(n)} = ${a(d)} s`},{label:"Merkezcil İvme ve Kuvvet",math:`a_m = (${a(n)})² × ${a(t)} = ${a(m)} m/s²  ⇒  F_m = ${a(s)} × ${a(m)} = ${a(u)} N`}]}:{formula:"v = ω·r = 2π·r / T   |   r ⊥ v (90°)   |   |v| = sabit",note:"Düzgün çembersel hareket yapan tüm cisimlerde yörünge yarıçapı sabit, çizgisel hız vektörü her noktada yörüngeye teğet ve yarıçapa diktir.",steps:[{label:"Yörünge Çevresi ve Periyot",math:`2π·r = 2π × ${a(t)} = ${a(2*Math.PI*t)} m  |  T = 2π / ${a(n)} = ${a(d)} s`},{label:"Çizgisel Sürat (Sabit Büyüklük, Değişen Yön)",math:`v = ω·r = ${a(n)} × ${a(t)} = ${a(i)} m/s`}]}}if(c==="FİZ.11.1.10"){if(e?.activeScreen!=="banked"){let d=r(e,"rModel",1.5),$=r(e,"period",2),b=r(e,"mass",2),_=1/Math.max(.1,$),M=2*Math.PI/Math.max(.1,$),h=M*d,v=M*M*d,g=b*v;return{formula:"f = 1/T  |  ω = 2π/T  |  v = ω·r = 2πr/T  |  a_m = v²/r = ω²·r  |  F_m = m·a_m",steps:[{label:"Frekans ve Açısal Hız",math:`f = 1 / ${a($)} = ${a(_)} Hz  |  ω = 2π / ${a($)} = ${a(M)} rad/s`},{label:"Çizgisel Sürat ve Merkezcil İvme",math:`v = ${a(M)} × ${a(d)} = ${a(h)} m/s  |  a_m = (${a(h)})² / ${a(d)} = ${a(v)} m/s²`},{label:"Merkezcil Kuvvet",math:`F_m = ${a(b)} × ${a(v)} = ${a(g)} N`}]}}let t=r(e,"theta",25),n=r(e,"r",40),s=r(e,"v",13.5),l=r(e,"muS",.25),{idealSpeed:o,centripetal:i,minSpeed:m,maxSpeed:u}=xa({theta:t,r:n,v:s,muS:l});return{formula:"v_ideal = √(r·g·tanθ)   |   a_m = v² / r",steps:[{label:"Sürtünmesiz İdeal Viraj Hızı",math:`v_ideal = √(${a(n)} × ${a(p)} × tan(${a(t)}°)) = ${a(o)} m/s`},{label:"Merkezcil İvme ve Güvenli Sürat Aralığı",math:`a_m = (${a(s)})² / ${a(n)} = ${a(i)} m/s²  |  ${a(m)} ≤ v ≤ ${a(u)} m/s`}]}}if(c==="FİZ.11.1.10-yatay"){let t=r(e,"r",50),n=r(e,"v",16),s=r(e,"mu",.7),l=r(e,"m",1200),o=Math.sqrt(s*p*t),i=l*n*n/t,m=s*l*p;return{formula:"F_m = m·v² / r ≤ f_s,max = μ·m·g   ⇒   v_max = √(μ·g·r)",steps:[{label:"Güvenli Hız Sınırı",math:`v_max = √(${a(s)} × ${a(p)} × ${a(t)}) = ${a(o)} m/s`},{label:"Kuvvet Karşılaştırması",math:`F_m = ${a(l)}×(${a(n)})²/${a(t)} = ${a(i/1e3)} kN  vs  f_s,max = ${a(m/1e3)} kN`}]}}if(c==="FİZ.11.1.9-konik"){let t=r(e,"L",2.2),n=r(e,"omega",3),s=r(e,"m",1.5),{criticalOmega:l,orbiting:o,theta:i,radius:m,tension:u}=ga({L:t,omega:n,m:s});return o?{formula:"cosθ = g / (ω²·L)   |   r = L·sinθ   |   T = m·ω²·L",steps:[{label:"Koni Açısı ve Yarıçap",math:`cosθ = ${a(p)} / (${a(n)}²×${a(t)}) = ${a(Math.cos(i),3)}  ⇒  θ = ${a(J(i),1)}°, r = ${a(m)} m`},{label:"İp Gerilmesi",math:`T = ${a(s)} × (${a(n)})² × ${a(t)} = ${a(u,1)} N`}]}:{formula:"ω_kritik = √(g/L)   |   θ = 0   |   T = m·g",steps:[{label:"Dikey Denge",math:`ω = ${a(n)} rad/s ≤ ω_kritik = ${a(l)} rad/s ⇒ θ = 0°, r = 0 m`},{label:"İp Gerilmesi",math:`T = ${a(s)} × ${a(p)} = ${a(u,1)} N`}]}}if(c==="FİZ.11.1.9-silindir"){let t=r(e,"r",3.5),n=r(e,"omega",2.8),s=r(e,"mu",.45),l=r(e,"m",60),o=l*n*n*t,i=s*o,m=Math.sqrt(p/Math.max(1e-5,s*t));return{formula:"N = m·ω²·r   |   μ·N ≥ m·g   ⇒   ω_min = √(g / (μ·r))",steps:[{label:"Duvar Normal Kuvveti ve Sürtünme",math:`N = ${a(l)}×(${a(n)})²×${a(t)} = ${a(o,0)} N  ⇒  f_s,max = ${a(i,0)} N`},{label:"Kritik Açısal Hız",math:`ω_min = √(${a(p)} / (${a(s)}×${a(t)})) = ${a(m)} rad/s`}]}}if(c==="FİZ.9.2.2"){let t=r(e,"m1",4),n=r(e,"m2",3),s=r(e,"F1",6),l=r(e,"F2",8),o=r(e,"theta",90),i=Math.sqrt(s*s+l*l+2*s*l*Math.cos(N(o)));return{formula:"m_top = m₁ + m₂ (Skaler)   |   R = √(F₁² + F₂² + 2·F₁·F₂·cosθ) (Vektörel)",steps:[{label:"Skaler Toplam",math:`m_top = ${a(t)} + ${a(n)} = ${a(t+n)} kg`},{label:"Kosinüs Teoremi ile Bileşke",math:`R = √(${a(s)}² + ${a(l)}² + 2×${a(s)}×${a(l)}×cos${a(o)}°) = ${a(i)} N`}]}}if(c==="FİZ.9.2.3"){let t=r(e,"F1",6),n=r(e,"k",1.5),s=r(e,"F2",-4),l=r(e,"mass",2),o=e?.equilibrant==="on",i=n*t,m=i+s,u=o?0:m,d=u/Math.max(.1,l);return{formula:o?"R = k·F₁ + F₂   |   F_dengeleyici = −R   ⇒   F_net = 0":"F_net = k·F₁ + F₂   |   a = F_net / m",note:o?"Dengeleyici kuvvet (−R) etkin: Net kuvvet sıfırlandığından sistem dengededir (a = 0 m/s²).":void 0,steps:[{label:o?"Skaler Çarpım, Bileşke ve Dengeleyici (−R)":"Skaler Çarpım ve Bileşke",math:o?`k·F₁ = ${a(n)}×${a(t)} = ${a(i)} N  |  R = ${a(m)} N  ⇒  −R = ${a(-m)} N,  F_net = 0 N`:`k·F₁ = ${a(n)}×${a(t)} = ${a(i)} N  ⇒  F_net = ${a(i)} + (${a(s)}) = ${a(u)} N`},{label:"İvme",math:`a = ${a(u)} / ${a(l)} = ${a(d)} m/s²`}]}}if(c==="FİZ.9.2.4"){let t=r(e,"magA",6),n=r(e,"angA",25),s=r(e,"magB",5),l=r(e,"angB",115),o=b=>Math.abs(b)<1e-10?0:b,i=o(t*Math.cos(N(n))+s*Math.cos(N(l))),m=o(t*Math.sin(N(n))+s*Math.sin(N(l))),u=Math.hypot(i,m),d=(J(Math.atan2(m,i))+360)%360,$=u<1e-9?"Tanımsız":`${a(Math.round(d*10)%3600/10,1)}°`;return{formula:"R_x = A·cosθ_A + B·cosθ_B   |   R_y = A·sinθ_A + B·sinθ_B   |   |R| = √(R_x² + R_y²)",steps:[{label:"Yatay ve Düşey Bileşenler",math:`R_x = ${a(t)}·cos${a(n)}° + ${a(s)}·cos${a(l)}° = ${a(i)} N  |  R_y = ${a(m)} N`},{label:"Bileşke Büyüklük ve Açı",math:`|R| = √((${a(i)})² + (${a(m)})²) = ${a(u)} N  |  θ_R = ${$}`}]}}if(c==="FİZ.9.2.6"){let t=r(e,"angleDeg",90),n=r(e,"radius",4),s=r(e,"duration",10),l=String(e?.motionMode||"auto")==="auto",o=l?t/360*s:s,i=N(t),m=n*i,u=2*n*Math.abs(Math.sin(i/2));return{formula:"Alınan Yol: s = r·θ   |   |Δx| = 2·r·sin(θ/2)   |   v_sürat = s/t, |v_ort| = |Δx|/t",note:l?`Otomatik tur modunda geçen süre t = (θ / 360°) × T = ${a(o)} s olarak hesaplanır.`:void 0,steps:[{label:"Alınan Yol ve Yer Değiştirme",math:`s = ${a(n)} × ${a(i,3)} = ${a(m)} m  |  |Δx| = 2×${a(n)}×sin(${a(t/2)}°) = ${a(u)} m`},{label:"Ortalama Sürat ve Hız",math:o>0?`v_sürat = ${a(m)}/${a(o,4)} = ${a(m/o)} m/s  |  |v_ort| = ${a(u/o)} m/s`:"Başlangıç anında geçen süre sıfırdır. Ortalama sürat ve hız tanımsızdır."}]}}if(c==="FİZ.10.1.1"){let t=r(e,"vA",12),n=r(e,"vB",6),s=r(e,"xB0",36),l=r(e,"simT",x),o=t-n,i=o>0?s/o:1/0;return{formula:"x_A = v_A·t   |   x_B = x_B0 + v_B·t   |   t_karşılaşma = x_B0 / (v_A − v_B)",steps:[{label:"Bağıl Hız ve Karşılaşma",math:`v_bağıl = ${a(t)} − ${a(n)} = ${a(o)} m/s  ⇒  t_k = ${o>0?`${a(s)}/${a(o)} = ${a(i)} s`:"Yetişemez"}`},{label:`Anlık Konumlar (t = ${a(l)} s)`,math:`x_A = ${a(t*l)} m  |  x_B = ${a(s)} + ${a(n)}×${a(l)} = ${a(s+n*l)} m`}]}}if(c==="FİZ.10.1.2"){let t=r(e,"v0",2),n=r(e,"a",2.5),s=r(e,"simT",x),l=t+n*s,o=t*s+.5*n*s*s,i=(t+l)/2;return{formula:"v = v₀ + a·t   |   Δx = v₀·t + ½·a·t²   |   v_ort = (v₀ + v) / 2",steps:[{label:`Anlık Hız (t = ${a(s)} s)`,math:`v = ${a(t)} + ${a(n)} × ${a(s)} = ${a(l)} m/s`},{label:"Yer Değiştirme ve Ortalama Hız",math:`Δx = ${a(t)}×${a(s)} + ½×${a(n)}×(${a(s)})² = ${a(o)} m  |  v_ort = ${a(i)} m/s`}]}}if(c==="FİZ.10.1.3-fren"){let t=r(e,"v0",20),n=r(e,"tReact",.6),l={dry:7.5,wet:4.2,ice:1.6}[e?.surface]||7.5,o=t*n,i=t*t/(2*l);return{formula:"x_tepki = v₀·t_tepki   |   x_fren = v₀² / (2·a_fren)   |   x_toplam = x_tepki + x_fren",steps:[{label:"Tepki Mesafesi",math:`x_tepki = ${a(t)} × ${a(n)} = ${a(o)} m`},{label:`Fren (a = ${a(l)} m/s²) ve Toplam Durma Mesafesi`,math:`x_fren = (${a(t)})² / (2×${a(l)}) = ${a(i)} m  ⇒  x_top = ${a(o+i)} m`}]}}if(c==="FİZ.9.3.1"){let t=r(e,"mass",8),n=r(e,"area",.2),s=r(e,"inclineDeg",0),l=t*p*Math.cos(N(s)),o=l/Math.max(1e-4,n);return{formula:"F_⊥ = m·g·cosθ   |   P = F_⊥ / A",steps:[{label:"Yüzeye Dik Kuvvet",math:`F_⊥ = ${a(t)} × ${a(p)} × cos(${a(s)}°) = ${a(l)} N`},{label:"Katı Basıncı",math:`P = ${a(l)} / ${a(n)} = ${a(o,1)} Pa`}]}}if(c==="FİZ.9.3.2"){let t=r(e,"depth",1.2),n=r(e,"density",1e3),s=r(e,"gravity",10),l=s<=2?0:s<=5?.61:101.325,o=n*s*t/1e3,i=l+o;return{formula:"P_sıvı = ρ·g·h   |   P_toplam = P₀ + ρ·g·h",steps:[{label:"Sıvı Basıncı",math:`P_sıvı = ${a(n,0)} × ${a(s)} × ${a(t)} = ${a(n*s*t,0)} Pa = ${a(o)} kPa`},{label:`Toplam Basınç (P₀ = ${a(l)} kPa)`,math:`P_toplam = ${a(l)} + ${a(o)} = ${a(i)} kPa`}]}}if(c==="FİZ.9.3.2-uboru"){let t=r(e,"h1",20),n=r(e,"rho1",1e3),s=r(e,"rho2",800),l=r(e,"refY",0),{h2:o,pLeft:i,pRight:m}=ba({h1:t,rho1:n,rho2:s,refY:l}),u=n*p*(t/100)/1e3;return{formula:"ρ₁·g·h₁ = ρ₂·g·h₂   ⇒   h₂ = (ρ₁ / ρ₂)·h₁",steps:[{label:"Basınç Eşitliğinden Sağ Kol",math:`h₂ = (${a(n,0)} / ${a(s,0)}) × ${a(t)} = ${a(o)} cm`},{label:"Sıvıların temas düzeyindeki gösterge basıncı",math:`P = ${a(n,0)} × ${a(p)} × ${a(t/100)} = ${a(1e3*u)} Pa ≈ ${a(u)} kPa`},{label:`Seçilen seviye (y = ${a(l)} cm)`,math:`P_sol = ${a(i,4)} kPa  |  P_sağ = ${a(m,4)} kPa`}]}}if(c==="FİZ.9.3.3"){let t=r(e,"f1",400),n=r(e,"a1",.02),s=r(e,"a2",.4),l=r(e,"h1",.25),o=t/Math.max(1e-4,n),i=o*s,m=l*(n/Math.max(1e-4,s));return{formula:"P = F₁ / A₁ = F₂ / A₂   |   F₂ = F₁·(A₂ / A₁)   |   A₁·h₁ = A₂·h₂",steps:[{label:"Pascal Basıncı ve Çıkış Kuvveti",math:`P = ${a(t)} / ${a(n)} = ${a(o)} Pa ≈ ${a(o/1e3)} kPa  ⇒  F₂ = ${a(t)} × (${a(s)}/${a(n)}) = ${a(i,0)} N`},{label:"Hacim ve İş Korunumu",math:`h₂ = ${a(l)} m × (${a(n,4)}/${a(s,4)}) ≈ ${a(m*100)} cm  |  W = F₁·h₁ = ${a(t*l)} J`}]}}if(c==="FİZ.9.3.4"||c==="FİZ.9.3.4-manometre"){if(c==="FİZ.9.3.4-manometre"){let o=r(e,"pGas",120),i=r(e,"pAtm",101),m=e?.fluid==="water"?1e3:13600,u=e?.mode==="closed"?o:o-i,d=u*1e3/(m*p);return{formula:e?.mode==="closed"?"P_gaz = ρ·g·Δh":"P_gaz − P_0 = ρ·g·Δh   ⇒   Δh = ΔP / (ρ·g)",steps:[{label:"Basınç Farkı",math:e?.mode==="closed"?`ΔP = P_gaz = ${a(o)} kPa`:`ΔP = ${a(o)} − ${a(i)} = ${a(u)} kPa`},{label:"Sıvı Sütunu Farkı",math:`Δh = ${a(u*1e3,0)} / (${a(m,0)}×${a(p)}) = ${a(d*100)} cm`}]}}let t=r(e,"altitude",0),n=r(e,"fluidRho",13600),s=K.P_atm*Math.exp(-t/8400),l=.76*(s/K.P_atm)*(K.rho_hg/n);return{formula:"P_0 = ρ·g·h_dikey   ⇒   h_dikey = P_0 / (ρ·g)   (1 atm = 76 cm Hg)",steps:[{label:"Rakıma Bağlı Açık Hava Basıncı",math:`h_rakım = ${a(t,0)} m  ⇒  P₀ ≈ ${a(s/1e3)} kPa`},{label:"Dikey Sıvı Yüksekliği (Eğimden Bağımsız)",math:`h = 76 cm × (P₀ / P_atm) × (13600 / ${a(n,0)}) = ${a(l*100)} cm`}]}}if(c==="FİZ.9.3.5"||c==="FİZ.9.3.6"){if(c==="FİZ.9.3.6"){let h=r(e,"rhoL",1e3),v=r(e,"depth",.8),g=r(e,"blockH",.8),A=r(e,"area",.5),B=h*p*v*A,E=h*p*(v+g)*A;return{formula:"F_k = F_alt − F_üst = ρ_sıvı·g·(h_alt − h_üst)·A = ρ_sıvı·V_batan·g",steps:[{label:"Üst ve Alt Yüzey Basınç Kuvvetleri",math:`F_üst = ${a(B/1e3)} kN  |  F_alt = ${a(E/1e3)} kN`},{label:"Kaldırma Kuvveti",math:`F_k = ${a(E/1e3)} − ${a(B/1e3)} = ${a((E-B)/1e3)} kN`}]}}let t=r(e,"volL",2),n=r(e,"rhoObj",1600),s=r(e,"rhoFluid",1e3),l=e?.suspendMode==="dynamo",o=Math.max(0,Math.min(100,r(e,"immersion",100)))/100,i=t/1e3,m=n*i*p,u=n<s?n/Math.max(1,s):1,d=l?Math.min(o,u):u,$=i*d,b=s*$*p,_=Math.max(0,m-b),M=[{label:"Cisim Ağırlığı",math:`G = ${a(n,0)} × ${a(i,4)} × ${a(p)} = ${a(m)} N`},{label:"Arşimet Kaldırma Kuvveti",math:`F_k = ${a(s,0)} × ${a($,4)} × ${a(p)} = ${a(b)} N`}];return l?M.push({label:"Dinamometre Okuması",math:`T = G − F_k = ${a(_)} N`}):n>s&&M.push({label:"Taban Tepki Kuvveti",math:`N = G − F_k = ${a(_)} N`}),{formula:l?"G = ρ_cisim·V·g   |   F_k = ρ_sıvı·V_batan·g   |   T = G − F_k":"G = ρ_cisim·V·g   |   F_k = ρ_sıvı·V_batan·g",steps:M}}if(c==="FİZ.9.3.7"||c==="FİZ.9.3.7-kanat"){if(c==="FİZ.9.3.7-kanat"){let u=r(e,"rhoAir",1.2),d=r(e,"vAir",42),{isRoof:$,vTop:b,vBot:_,deltaP:M,fLift:h}=va(e),v=h/1e3,g=$?d:_;return{formula:$?"P_iç − P_üst = ½·ρ·(v_üst² − v_rüzgâr²)   |   F_kaldırma = ΔP·A (A = 10 m²)":"P_alt − P_üst = ½·ρ·(v_üst² − v_alt²)   |   F_kaldırma = ΔP·A (A = 12 m²)",note:$?"Fırtınada evin içindeki durgun hava açık hava basıncına (P_∞) yakındır; çatı üzerindeki basınç farkı ΔP = ½·ρ·(v_üst² − v_rüzgâr²) ile bulunur.":void 0,steps:[{label:"Yüzey Hava Hızları",math:$?`v_üst = ${a(b,1)} m/s  |  v_rüzgâr = ${a(d,1)} m/s`:`v_üst = ${a(b,1)} m/s  |  v_alt = ${a(_,1)} m/s`},{label:"Bernoulli Basınç Farkı ve Kaldırma Kuvveti",math:`ΔP = ½ × ${a(u)} × (${a(b,1)}² − ${a(g,1)}²) = ${a(M,0)} Pa  ⇒  F = ${a(v)} kN`}]}}let t=.2,n=r(e,"d2",.11),s=r(e,"v1",1.5),l=r(e,"p1kPa",165),o=s*Math.pow(t/Math.max(.01,n),2),i=.5*1e3*(o*o-s*s)/1e3,m=l-i;return{formula:"A₁·v₁ = A₂·v₂   |   P₁ + ½·ρ·v₁² = P₂ + ½·ρ·v₂²",steps:[{label:"Süreklilik Denkleminden Darboğaz Hızı",math:`v₂ = ${a(s)} × (${a(t)}/${a(n)})² = ${a(o)} m/s`},{label:"Bernoulli Basınç Düşüşü",math:`ΔP = ½×1000×(${a(o)}² − ${a(s)}²) ≈ ${a(1e3*i)} Pa ≈ ${a(i)} kPa  ⇒  P₂ = ${a(m)} kPa`}]}}if(c==="FİZ.9.4.1"){let t=r(e,"qKJ",80),n=r(e,"mA",1),s=r(e,"mB",2.5),l=r(e,"cB",4184),{heatKJ:o,tA:i,tB:m}=Ma({qKJ:t,mA:n,mB:s,cB:l}),u=o*1e3;return{formula:"Q = m·c·ΔT   ⇒   ΔT = Q / (m·c)",note:o<t?"Örneklerden biri sıvı modelinin sıcaklık sınırına ulaştığında ısı aktarımı durur.":void 0,steps:[{label:"Kap A (Su, c = 4184 J/kg·K)",math:`ΔT_A = ${a(u,0)} / (${a(n)}×4184) = ${a(i-20)} °C`},{label:"Kap B",math:`ΔT_B = ${a(u,0)} / (${a(s)}×${a(l,0)}) = ${a(m-20)} °C`}]}}if(c==="FİZ.9.4.2"){let t=r(e,"power",400),n=r(e,"mass",1),s=r(e,"timeS",60),l=t*s,o=l/(n*4184),i=l/(n*385);return{formula:"Q = P·t   |   ΔT = Q / (m·c)   |   C = m·c",steps:[{label:"Aktarılan Isı Enerjisi",math:`Q = ${a(t,0)} × ${a(s,1)} = ${a(l/1e3)} kJ`},{label:"Öz Isı Karşılaştırması",math:`Su: ΔT = ${a(o)} °C (c=4184)  |  Bakır: ΔT = ${a(i)} °C (c=385)`}]}}if(c==="FİZ.9.4.3"){let t=r(e,"mass",.5),n=r(e,"qKJ",200),s=t*334,l=t*2260;return{formula:"Q_sıcaklık = m·c·ΔT   |   Q_erime = m·L_e   |   Q_buharlaşma = m·L_b",note:"Hâl değişimi sırasında verilen ısı sıcaklığı değil, moleküller arası potansiyel enerjiyi artırır.",steps:[{label:"Buzun Tamamen Erimesi İçin Gerekli Isı",math:`Q_e = ${a(t)} × 334 = ${a(s)} kJ`},{label:"Suyun Tamamen Buharlaşması İçin",math:`Q_b = ${a(t)} × 2260 = ${a(l)} kJ  |  Anlık Q = ${a(n)} kJ`}]}}if(c==="FİZ.9.4.4"||c==="FİZ.9.4.4-buzsu"){if(c==="FİZ.9.4.4-buzsu"){let u=r(e,"mWater",.8),d=r(e,"tWater",40),$=r(e,"mIce",.3),b=r(e,"tIce",-10),_=u*4.184*d,M=$*2.1*Math.abs(b),h=Ba(u,d,$,b),v=h.phaseDir==="melt",g=h.regime.startsWith("full"),A=h.mPhaseChange*334;return{formula:v?"Q_su = Q_buz + m_eriyen·L"+(g?" + (m_su + m_buz)·c_su·T_d":""):"Q_su + m_donan·L"+(g?" + (m_su + m_buz)·c_buz·|T_d|":"")+" = Q_buz",steps:[{label:"Suyun 0 °C’ye soğuması",math:`Q_su = ${a(u)}×4.184×${a(d)} = ${a(_)} kJ`},{label:"Buzun 0 °C’ye ısınması",math:`Q_buz = ${a($)}×2.1×${a(Math.abs(b))} = ${a(M)} kJ`},{label:v?"Eriyen buz":"Donan su",math:`m·L = ${a(h.mPhaseChange,4)}×334 ≈ ${a(A)} kJ`},{label:h.regimeLabel,math:`T_d = ${a(h.tEq)} °C`}]}}let t=r(e,"m1",1),n=r(e,"t1",85),s=r(e,"m2",2),l=r(e,"t2",20),o=r(e,"c1",4184),i=4184,m=(t*o*n+s*i*l)/Math.max(1e-6,t*o+s*i);return{formula:"m₁·c₁·(T₁ − T_d) = m₂·c₂·(T_d − T₂)   ⇒   T_d = (m₁c₁T₁ + m₂c₂T₂)/(m₁c₁ + m₂c₂)",steps:[{label:"Isıl Denge Sıcaklığı",math:`T_d = (${a(t)}×${a(o,0)}×${a(n)} + ${a(s)}×4184×${a(l)}) / (${a(t*o+s*i,0)}) = ${a(m,1)} °C`}]}}if(c==="FİZ.9.4.5"){let t=Math.max(0,Math.min(2,Math.round(r(e,"modeIdx",0)))),n=r(e,"tHot",600),s=300,l=Math.max(0,n-s);if(t===0){let d=r(e,"kMat",401),$=.01,b=Math.max(1e-4,r(e,"length",.5)),_=d*$*l/b,M=b/Math.max(1e-6,d*$);return{formula:"ΔQ / Δt = k·A·ΔT / L   (Fourier Yasası · A = 0.01 m², T₀ = 300 K)",steps:[{label:"İletimle Isı Aktarım Gücü",math:`P = (${a(d,0)} × 0.01 × (${a(n,0)} − 300)) / ${a(b)} = ${a(_,1)} W`},{label:"Isıl Direnç",math:`R_ısıl = ${a(b)} / (${a(d,0)} × 0.01) = ${a(M,3)} K/W`}]}}if(t===1){let b=1.25*l;return{formula:"P = h·A·(T_s − T₀)   (Newton Taşınım Yasası · h = 25 W/m²·K, A = 0.05 m²)",note:"Konveksiyonda ısınan akışkanın özkütlesi azalarak yükselir ve maddenin toplu hareketiyle ısı taşınır.",steps:[{label:"Sıcaklık Farkı",math:`ΔT = ${a(n,0)} − 300 = ${a(l,0)} K`},{label:"Konveksiyonla Net Aktarım Gücü",math:`P = 25 × 0.05 × ${a(l,0)} = ${a(b,1)} W`}]}}let u=.85*5670374419e-17*.05*(Math.pow(n,4)-Math.pow(s,4));return{formula:"P = ε·σ·A·(T_s⁴ − T₀⁴)   (Stefan–Boltzmann · ε = 0.85, A = 0.05 m²)",note:"Işıma (radyasyon) elektromanyetik dalgalarla gerçekleşir; maddesel ortam olmadan boşlukta da yayılır.",steps:[{label:"Dördüncü Kuvvet Farkı",math:`T_s⁴ − T₀⁴ = (${a(n,0)})⁴ − 300⁴`},{label:"Net Işıma Gücü (σ = 5.67×10⁻⁸ W/m²·K⁴)",math:`P = 0.85 × 5.67×10⁻⁸ × 0.05 × (${a(n,0)}⁴ − 300⁴) = ${a(u,1)} W`}]}}if(c==="FİZ.9.4.6"){let t=r(e,"kMat",.72),n=r(e,"area",2),s=r(e,"thickCm",10)/100,l=r(e,"tHot",60),o=r(e,"tCold",0),i=Math.abs(l-o),m=t*n*i/Math.max(1e-4,s);return{formula:"ΔQ / Δt = k·A·ΔT / d   |   R_ısıl = d / (k·A)",steps:[{label:"Isı İletim Hızı (Fourier Yasası)",math:`P = (${a(t)} × ${a(n)} × ${a(i)}) / ${a(s)} = ${a(m,1)} W`},{label:"Isıl Direnç",math:`R_ısıl = ${a(s)} / (${a(t)} × ${a(n)}) = ${a(s/Math.max(1e-6,t*n),3)} K/W`}]}}if(c==="FİZ.10.2.1"){let t=r(e,"F",60),n=r(e,"theta",30),s=r(e,"m",12),l=r(e,"mu",.25),{Fx:o,N:i,friction:m,isSliding:u,fNet:d}=_a({F:t,theta:n,m:s,mu:l,v:r(e,"v")});return{formula:"F_x = F·cosθ   |   N = max(0, m·g − F·sinθ)   |   F_net = F_x + f_sürtünme",steps:[{label:"Yatay Çekme ve Normal Kuvvet",math:`F_x = ${a(t)}·cos${a(n)}° = ${a(o)} N  |  N = ${a(i)} N`},{label:u?"Kinetik Sürtünme ve Net Kuvvet":"Statik Sürtünme ve Net Kuvvet",math:`F_net = ${a(o)} + (${a(m)}) = ${a(d)} N`}]}}if(c==="FİZ.10.2.2"){let t=r(e,"m",500),n=r(e,"h",20),s=r(e,"P",1e4),l=t*p*n,o=l/Math.max(1,s),i=s/Math.max(1,t*p);return{formula:"W = m·g·h   |   P = W / t = F·v",steps:[{label:"Yapılan Toplam İş",math:`W = ${a(t,0)} × ${a(p)} × ${a(n)} = ${a(l/1e3)} kJ`},{label:"Çıkış Süresi ve Kaldırma Hızı",math:`t = ${a(l,0)} / ${a(s,0)} = ${a(o)} s  |  v = ${a(i)} m/s`}]}}if(c==="FİZ.10.2.4"||c==="FİZ.12.2.5"){let t=r(e,"h0",2.4),n=r(e,"m",2),s=n*p*t,l=Math.sqrt(2*p*t);return{formula:"E_p = m·g·h   |   E_k = ½·m·v²   |   E_mek = E_p + E_k (Sürtünmesizde sabit)",steps:[{label:"Başlangıç Potansiyel Enerjisi",math:`E_p0 = ${a(n)} × ${a(p)} × ${a(t)} = ${a(s)} J`},{label:"En Alt Nokta İdeal Sürati (μ = 0)",math:`v_max = √(2 × ${a(p)} × ${a(t)}) = ${a(l)} m/s`}]}}if(c==="FİZ.12.2.1"){let t=Oa[e?.yay]||20,n=r(e,"kutle",1),s=r(e,"cekme",0),l=n*p+s,o=l/t;return{formula:"F = k·x (Hooke Yasası)   |   F_top = m·g + F_çekme   ⇒   x = F_top / k",steps:[{label:"Yaya Etkiyen Toplam Kuvvet",math:`F_top = ${a(n)}×${a(p)} + ${a(s)} = ${a(l)} N`},{label:"Denge Uzanımı",math:`x = ${a(l)} / ${a(t)} = ${a(o,3)} m`}]}}if(c==="FİZ.12.2.3"){let t=r(e,"k",120),n=r(e,"x0",.4),s=r(e,"m",1.5),l=t*n,o=.5*t*n*n,i=Math.sqrt(2*o/Math.max(.05,s));return{formula:"F_max = k·x₀   |   E_es = ½·k·x₀²   |   ½·k·x₀² = ½·m·v² ⇒ v = x₀·√(k/m)",steps:[{label:"Maksimum Yay Kuvveti ve Esneklik Enerjisi",math:`F_max = ${a(t)}×${a(n)} = ${a(l)} N  |  E_es = ½×${a(t)}×(${a(n)})² = ${a(o)} J`},{label:"Ayrılma Hızı (Enerji Dönüşümü)",math:`v = ${a(n)} × √(${a(t)} / ${a(s)}) = ${a(i)} m/s`}]}}if(c==="FİZ.12.2.4"){let t=r(e,"v0",8),n=r(e,"muK",.3),s=r(e,"m",4),l=n*s*p,o=.5*s*t*t,i=o/Math.max(1e-4,l);return{formula:"f_k = μ_k·m·g   |   W_s = −f_k·d = −½·m·v₀²   ⇒   d = v₀² / (2·μ_k·g)",steps:[{label:"Kinetik Sürtünme ve İlk Kinetik Enerji",math:`f_k = ${a(n)}×${a(s)}×${a(p)} = ${a(l)} N  |  E_k0 = ½×${a(s)}×(${a(t)})² = ${a(o)} J`},{label:"Durma Mesafesi",math:`d = (${a(t)})² / (2 × ${a(n)} × ${a(p)}) = ${a(i)} m`}]}}if(c==="FİZ.12.1.1"){let t=r(e,"r1",2),n=r(e,"F",30),s=r(e,"theta",90),l=r(e,"m2",3),o=r(e,"r2",2),i=t*n*Math.sin(N(s)),m=r(e,"phi",0),u=o*Math.cos(m)*l*p;return{formula:"τ = r·F·sinθ   |   Στ = τ₂ − τ₁",steps:[{label:"Uygulanan Kuvvet Torku",math:`τ₁ = ${a(t)} × ${a(n)} × sin(${a(s)}°) = ${a(i)} N·m`},{label:"Ağırlık Torku ve Net Tork",math:`τ₂ = ${a(o)} × cos(${a(J(m))}°) × ${a(l)} × ${a(p)} = ${a(u)} N·m  ⇒  Στ = ${a(u-i)} N·m`}]}}if(c==="FİZ.12.1.3"){let t=Math.max(.1,r(e,"m1",2)),n=r(e,"v1i",4),s=Math.max(.1,r(e,"m2",2)),l=r(e,"v2i",0),o=Math.max(0,Math.min(1,r(e,"e",1))),i=Math.max(.001,r(e,"contactMs",50)*.001),m=t+s,u=t*n+s*l,d=(t*n+s*l-s*o*(n-l))/m,$=(t*n+s*l+t*o*(n-l))/m,b=t*(d-n),_=b/i,M=.5*t*n*n+.5*s*l*l,h=.5*t*d*d+.5*s*$*$,v=h-M;return{formula:"p_top = m₁v₁ + m₂v₂   |   e = (v₂′ − v₁′)/(v₁ − v₂)   |   I = F_ort·Δt = Δp",steps:[{label:"Toplam Momentum (Korunur)",math:`p_top = ${a(t)}×${a(n)} + ${a(s)}×${a(l)} = ${a(u)} kg·m/s`},{label:`Çarpışma Sonrası Hızlar (e = ${a(o)})`,math:`v₁′ = ${a(d)} m/s  |  v₂′ = ${a($)} m/s`},{label:`İtme ve Ortalama Kuvvet (Δt = ${a(i*1e3,0)} ms)`,math:`I₁ = Δp₁ = ${a(b)} N·s  ⇒  F_ort = ${a(_,1)} N`},{label:"Kinetik Enerji Değişimi",math:`Eₖ,ilk = ${a(M)} J  →  Eₖ,son = ${a(h)} J  (ΔEₖ = ${a(v)} J)`}]}}if(c==="FİZ.10.3.1"||c==="FİZ.10.3.2"||c==="FİZ.10.3.3"){let t=c==="FİZ.10.3.1"?r(e,"drive",6):r(e,"V",12),n=c==="FİZ.10.3.1"?r(e,"resistance",4):r(e,"R",10),s=t/Math.max(.01,n),l=t*s;return{formula:"V = I·R   ⇒   I = V / R   |   P = V·I = V² / R",steps:[{label:"Ohm Yasası ile Akım",math:`I = ${a(t)} / ${a(n)} = ${a(s)} A`},{label:"Elektriksel Güç",math:`P = ${a(t)} × ${a(s)} = ${a(l)} W`}]}}if(c==="FİZ.10.3.3-direnc"){let t=ja[e?.material]||56e-9,n=r(e,"length",8),s=r(e,"area",.2),l=r(e,"voltage",12),o=t*n/(s*1e-6),i=2,m=l/(o+i);return{formula:"R = ρ·(L / A)   |   I = V / R_eş",steps:[{label:"Tel Direnci (Pouillet Yasası)",math:`R_tel = (${a(t,2)}) × (${a(n)} / (${a(s)}×10⁻⁶)) = ${a(o,4)} Ω`},{label:"Seri bağlı 2 Ω lambadan geçen akım",math:`I = V / (R_tel + R_lamba) = ${a(l)} / (${a(o,4)} + ${i}) ≈ ${a(m)} A`},{label:"Lamba gücü",math:`P = I²·R_lamba ≈ ${a(m**2*i,1)} W`}]}}if(c==="FİZ.10.3.4"){let t=String(e?.conn||"mixed"),n=r(e,"V",24),s=r(e,"R1",4),l=r(e,"R2",6),o=r(e,"R3",12),i=s+l+o,m=`R_eş = ${a(s)} + ${a(l)} + ${a(o)} = ${a(i)} Ω`;if(t==="parallel"){let $=1/s+1/l+1/o;i=1/$,m=`1/R_eş = 1/${a(s)} + 1/${a(l)} + 1/${a(o)} = ${a($,3)} Ω⁻¹  ⇒  R_eş = ${a(i)} Ω`}else if(t==="mixed"){let $=l*o/(l+o);i=s+$,m=`R_eş = R₁ + (R₂·R₃)/(R₂+R₃) = ${a(s)} + ${a($)} = ${a(i)} Ω`}let u=n/Math.max(.01,i),d=n*u;return{formula:"R_seri = ΣR_i   |   1/R_par = Σ(1/R_i)   |   I_ana = V / R_eş",steps:[{label:"Eşdeğer Direnç",math:m},{label:"Ana Kol Akımı ve Toplam Güç",math:`I_ana = ${a(n)} / ${a(i)} = ${a(u)} A  |  P = ${a(n)}×${a(u)} = ${a(d)} W`}]}}if(c==="FİZ.10.3.6"){let t=r(e,"I_fuse",16),n=r(e,"oven",0)+r(e,"iron",0)+r(e,"kettle",0),s=Number(e?.shortCircuit)===1,l=n/220,o=l+(s?120:0),i=o>t;return{formula:"P_top = ΣP_i   |   I_talep = P_top / V (+ I_kısa devre, V = 220 V)",note:s?"Kısa devre arızası etkin: Sıfıra yakın direnç nedeniyle +120 A kısa devre akımı oluşur ve sigorta hattı anında keser.":void 0,steps:[{label:"Toplam Güç ve Akım Talebi",math:s?`P_top = ${a(n,0)} W  ⇒  I_yük = ${a(l)} A,  I_talep = ${a(l)} + 120 = ${a(o)} A`:`P_top = ${a(n,0)} W  ⇒  I = ${a(n,0)} / 220 = ${a(o)} A`},{label:"Sigorta Kontrolü",math:`I_talep (${a(o)} A) ${i?">":"≤"} I_sigorta (${a(t)} A)  ⇒  ${i?s?"SİGORTA ATAR (Kısa Devre)":"SİGORTA ATAR":"GÜVENLİ"}`}]}}if(c==="FİZ.11.2.1"){let t=r(e,"q1",4),n=r(e,"q2",-6),s=r(e,"d",2.4),o=K.k_e*Math.abs(t*1e-6*n*1e-6)/Math.max(1e-4,s*s);return{formula:"F = k·|q₁·q₂| / d²   (k = 9×10⁹ N·m²/C²)",steps:[{label:"Coulomb Kuvveti",math:`F = 9×10⁹ × |${a(t)}×10⁻⁶ × ${a(n)}×10⁻⁶| / (${a(s)})² = ${a(o*1e3)} mN`},{label:"Etkileşim Yönü",math:t*n===0?"En az bir yük sıfır olduğundan Coulomb kuvveti yoktur.":t*n<0?"Zıt işaretli yükler ⇒ Çekme kuvveti":"Aynı işaretli yükler ⇒ İtme kuvveti"}]}}if(c==="FİZ.11.2.5"){let t=r(e,"I",12),n=r(e,"r",1.8),s=2e-7*Math.abs(t)/Math.max(.05,n)*1e6;return{formula:"B = (μ₀·I) / (2π·r)   (μ₀/2π = 2×10⁻⁷ T·m/A)",steps:[{label:"Düz Telin Manyetik Alanı",math:`B = (2×10⁻⁷ × ${a(Math.abs(t))}) / ${a(n)} = ${a(s)} μT`}]}}if(c==="FİZ.11.2.6"){let t=r(e,"I",4),n=r(e,"N",400),s=r(e,"L",.25),o=4*Math.PI*1e-7*(n/Math.max(.01,s))*t*1e3;return{formula:"B = μ₀·(N / L)·I   (μ₀ = 4π×10⁻⁷ T·m/A)",steps:[{label:"Birim Uzunluk Sarım Sayısı",math:`n = N/L = ${a(n,0)} / ${a(s)} = ${a(n/s,0)} sarım/m`},{label:"Bobin İçi Manyetik Alan",math:`B = 4π×10⁻⁷ × ${a(n/s,0)} × ${a(t)} = ${a(o)} mT`}]}}if(c==="FİZ.11.2.8"){let t=r(e,"B",1),n=r(e,"I",4),s=r(e,"L",.6),l=r(e,"theta",90),o=t*n*s*Math.sin(N(l));return{formula:"F = B·I·L·sinθ",steps:[{label:"Tele Etkiyen Manyetik Kuvvet",math:`F = ${a(t)} × ${a(n)} × ${a(s)} × sin(${a(l)}°) = ${a(o)} N`}]}}if(c==="FİZ.11.2.8-paralel"){let t=r(e,"I1",12),n=r(e,"I2",12),s=r(e,"d",6),l=r(e,"L",2),o=s/100,i=2e-7*Math.abs(t*n)/Math.max(.005,o);return{formula:"|F| / L = μ₀·|I₁·I₂| / (2π·d)",note:t*n===0?"Akımlardan biri sıfırsa teller arasında manyetik kuvvet oluşmaz.":t*n>0?"Aynı yönlü akımlar birbirini çeker.":"Zıt yönlü akımlar birbirini iter.",steps:[{label:"Birim Uzunluk Kuvveti",math:`F/L = (2×10⁻⁷ × ${a(Math.abs(t))} × ${a(Math.abs(n))}) / ${a(o)} = ${a(i*1e3,3)} mN/m`},{label:"Toplam Kuvvet",math:`F = ${a(i*1e3,3)} × ${a(l)} = ${a(i*l*1e3)} mN`}]}}if(c==="FİZ.11.2.10"){let t=r(e,"B",1),n=r(e,"A",.1),s=r(e,"thetaDeg",30),l=t*n*Math.cos(N(s));return{formula:"Φ = B·A·cosθ",steps:[{label:"Manyetik Akı",math:`Φ = ${a(t)} × ${a(n)} × cos(${a(s)}°) = ${a(l,4)} Wb (${a(l*1e3,1)} mWb)`}]}}if(c==="FİZ.11.2.11"||c==="FİZ.11.2.11-ray"){if(c==="FİZ.11.2.11-ray"){let l=r(e,"B",1),o=r(e,"L",.6),i=r(e,"R",2),m=r(e,"v0",6),u=e?.mode==="lenz",d=u&&Number.isFinite(Number(e?.v))?Number(e.v):m,$=l*o*d,b=$/Math.max(.05,i),_=$*b,M=l*b*o;return{formula:u?"ε = B·L·v(t)   |   I = ε / R   |   F_Lenz = B·I·L   |   v(t) = v₀·e^(−B²L²t / mR)":"ε = B·L·v   |   I = ε / R   |   F_Lenz = B·I·L",note:u?"Serbest Bırak (Lenz Freni) modu etkin: Manyetik frenleme kuvveti çubuğu üstel olarak yavaşlatır; hesaplamalar anlık hız v(t) üzerinden yapılır.":void 0,steps:[{label:u?`İndüksiyon EMK ve Akımı (Anlık v = ${a(d)} m/s)`:"İndüksiyon EMK ve Akımı",math:`ε = ${a(l)}×${a(o)}×${a(d)} = ${a($)} V  ⇒  I = ${a($)}/${a(i)} = ${a(b)} A`},{label:"Lamba Gücü ve Lenz Fren Kuvveti",math:`P = ${a(_)} W  |  F_Lenz = ${a(l)}×${a(b)}×${a(o)} = ${a(M)} N`}]}}let t=r(e,"vMag",2),n=r(e,"N",200),s=r(e,"B0",.5);return{formula:"ε = −N · (ΔΦ / Δt)   (Faraday–Lenz Yasası)",note:"Eksi işareti (Lenz Yasası), indüklenen akımın kendisini oluşturan akı değişimine karşı koyduğunu gösterir.",steps:[{label:"Parametre Etkisi",math:`N = ${a(n,0)} sarım, B₀ = ${a(s)} T, v = ${a(t)} m/s ⇒ Hız ve sarım arttıkça |ε| doğrusal artar.`}]}}if(c==="FİZ.11.2.12"){let t=r(e,"freq",1.5),n=r(e,"B",.5),s=r(e,"N",100),l=2*Math.PI*t,i=s*n*.025*l,m=i/Math.SQRT2;return{formula:"ω = 2π·f   |   ε_max = N·B·A·ω   |   ε_etkin = ε_max / √2",steps:[{label:"Açısal Hız",math:`ω = 2π × ${a(t)} = ${a(l)} rad/s`},{label:"Tepe ve Etkin Gerilim",math:`ε_max = ${a(i)} V  ⇒  ε_etkin = ${a(i)} / √2 = ${a(m)} V`}]}}if(c==="FİZ.11.2.13"||c==="FİZ.11.2.13-iletim"){if(c==="FİZ.11.2.13-iletim"){let u=r(e,"P_plant",50),d=r(e,"ratio",15),$=r(e,"R_line",10),b=10*d,_=u*1e6/(b*1e3),M=_*_*$/1e6,h=Math.max(0,(1-M/u)*100);return{formula:"I_hat = P / V_hat   |   P_kayıp = I_hat²·R_hat   |   η = (1 − P_kayıp/P) × 100",steps:[{label:"Yükseltilen Gerilim ve Hat Akımı",math:`V_hat = ${a(b,0)} kV  ⇒  I_hat = ${a(u)} MW / ${a(b,0)} kV = ${a(_,0)} A`},{label:"Isıl Kayıp ve Verim",math:`P_kayıp = (${a(_,0)})² × ${a($)} = ${a(M)} MW  ⇒  η = %${a(h,1)}`}]}}let t=r(e,"Vp",120),n=r(e,"Np",200),s=r(e,"Ns",400),l=e?.lesson==="advanced"?r(e,"RL",60):60,o=t*(s/Math.max(1,n)),i=o/Math.max(.1,l),m=i*(s/Math.max(1,n));return{formula:"V_s / V_p = N_s / N_p = I_p / I_s   |   P_p = P_s (İdeal)",steps:[{label:"İkincil Gerilim",math:`V_s = ${a(t)} × (${a(s,0)} / ${a(n,0)}) = ${a(o)} V`},{label:"İkincil ve Birincil Akımlar",math:`I_s = ${a(o)} / ${a(l)} = ${a(i)} A  ⇒  I_p = ${a(i)} × (${a(s,0)}/${a(n,0)}) = ${a(m)} A`}]}}if(c==="FİZ.10.4.1"){let t=r(e,"L",1.5),n=r(e,"m",1.5),s=r(e,"k",15),l=2*Math.PI*Math.sqrt(t/p),o=2*Math.PI*Math.sqrt(n/Math.max(.1,s));return{formula:"T_sarkaç = 2π·√(L / g)   |   T_yay = 2π·√(m / k)",steps:[{label:"Basit Sarkaç Periyodu (Kütleden Bağımsız)",math:`T_sarkaç = 2π × √(${a(t)} / ${a(p)}) = ${a(l)} s`},{label:"Yay Sarkacı Periyodu (Yer Çekiminden Bağımsız)",math:`T_yay = 2π × √(${a(n)} / ${a(s)}) = ${a(o)} s`}]}}if(c==="FİZ.10.4.2"||c==="FİZ.10.4.3"){if(c==="FİZ.10.4.3"&&e?.medium==="vacuum")return{formula:"Mekanik Dalga (Ses): Boşlukta yayılmaz   |   EM Dalga (Işık): c ≈ 3×10⁸ m/s",note:"Vakum ortamında maddesel ortam bulunmadığından mekanik dalga olan ses alıcıya ulaşamaz; elektromanyetik dalga olan ışık boşlukta yayılır.",steps:[{label:"Ses Dalgası (Mekanik)",math:"Maddesel ortam yok ⇒ Ses yayılmaz (v_ses = 0, alıcıda sinyal yok)"},{label:"Işık Dalgası (Elektromanyetik)",math:"Boşlukta yayılır ⇒ c ≈ 3.00×10⁸ m/s"}]};if(c==="FİZ.10.4.3"&&e?.medium==="air")return{formula:"Havada Ses (Mekanik): v ≈ 343 m/s   |   Havada Işık (EM): c ≈ 3×10⁸ m/s",note:"Hava ortamında hem mekanik (ses) hem elektromanyetik (ışık) dalgalar yayılır; ışık sesten çok daha hızlı ulaşır.",steps:[{label:"Ses ve Işık Süratleri",math:"v_ses ≈ 343 m/s (Boyuna mekanik)  |  c ≈ 3.00×10⁸ m/s (Enine EM)"}]};if(c==="FİZ.10.4.3"&&e?.medium==="waterSurface")return{formula:"Su Yüzeyi Dalgası = Enine (Düşey) + Boyuna (Yatay) Titreşim",note:"Su yüzeyi dalgasındaki tanecikler hem yatay hem düşey doğrultuda salınarak yaklaşık dairesel yörünge çizer.",steps:[{label:"Tanecik Hareketi",math:"Yüzey taneciği enerjiyi iletirken ortalama konumunda kalır."}]};let t=r(e,"f",1.5),n=r(e,"v",6),s=n/Math.max(.05,t),l=1/Math.max(.05,t);return{formula:"v = sabit (ortam değişmedikçe)   |   λ = v / f   |   T = 1 / f",note:"Dalganın hızı (v) yalnızca ortama bağlıdır; frekans (f) artırıldığında hız değişmez, dalga boyu (λ) azalır.",steps:[{label:"Dalga Boyu",math:`λ = v / f = ${a(n)} / ${a(t)} = ${a(s)} m`},{label:"Periyot",math:`T = 1 / f = 1 / ${a(t)} = ${a(l)} s`}]}}if(c==="FİZ.10.4.4"){let t=r(e,"F",36),n=r(e,"mu1",.25),s=Math.sqrt(t/Math.max(.01,n)),l=e?.scenario==="free";return{formula:"v = √(F / μ)   (Gergin telde sürat yalnızca germe kuvvetine ve birim boy kütlesine bağlıdır)",steps:[{label:"Teldeki Yayılma Sürati",math:`v = √(${a(t)} / ${a(n)}) = ${a(s)} m/s`},{label:l?"Serbest Uçta Yansıma":"Sabit Uçta Yansıma",math:l?"r = +1 ⇒ Yansıyan atma baş yukarı (ters dönmeden) geri döner":"r = −1 ⇒ Yansıyan atma baş aşağı (ters dönerek) geri döner"}]}}if(c==="FİZ.10.4.5"){let t=r(e,"h1",.36),n=r(e,"h2",.09),s=r(e,"f",1),l=r(e,"theta1",35),o=Math.sqrt(p*t),i=o/Math.max(.1,s);if(e?.scenario==="reflection")return{formula:"θ_yansıma = θ_gelme   |   v = √(g·h)   |   λ = v / f",note:"Düz engelden yansımada ortam derinliği değişmediğinden dalganın sürati (v), frekansı (f) ve dalga boyu (λ) sabit kalır.",steps:[{label:"Yansıma Yasası",math:`θ_yansıma = θ_gelme = ${a(l,1)}°`},{label:"Ortam Sürati ve Dalga Boyu",math:`v = √(${a(p)}×${a(t)}) = ${a(o)} m/s  |  λ = ${a(o)}/${a(s)} = ${a(i)} m`}]};let m=Math.sqrt(p*n),u=m/Math.max(.1,s),d=m/Math.max(1e-4,o)*Math.sin(N(l)),$=Math.abs(d)<=1?Math.asin(d)*180/Math.PI:NaN;return{formula:"v = √(g·h)   |   λ = v / f (f sabit)   |   sinθ₁ / sinθ₂ = v₁ / v₂ = λ₁ / λ₂",note:"Su dalgası ortam değiştirirken frekans (f) sabit kalır; derinlik değiştikçe v ve λ orantılı değişir.",steps:[{label:"Ortam Hızları ve Dalga Boyları",math:`v₁ = ${a(o)} m/s (λ₁=${a(i)} m)  |  v₂ = ${a(m)} m/s (λ₂=${a(u)} m)`},{label:"Kırılma Açısı",math:Number.isFinite($)?`sinθ₂ = (${a(m)}/${a(o)})·sin(${a(l)}°) ⇒ θ₂ = ${a($,1)}°`:"Tam yansıma oluşur"}]}}if(c==="FİZ.10.4.7"){let t=r(e,"dist",90),n=r(e,"depth",15),s=r(e,"vP",6.5),l=r(e,"vS",3.6),o=Math.hypot(t,n),i=o/Math.max(.1,s),m=o/Math.max(.1,l);return{formula:"d = √(x² + h²)   |   t_P = d / v_P   |   t_S = d / v_S   |   Δt = t_S − t_P",steps:[{label:"Odak Uzaklığı",math:`d = √(${a(t)}² + ${a(n)}²) = ${a(o)} km`},{label:"P ve S Varış Farkı",math:`t_P = ${a(i)} s,  t_S = ${a(m)} s  ⇒  Δt = ${a(m-i)} s`}]}}if(c==="FİZ.12.3.1"){let t=r(e,"w",1.2),n=r(e,"v",2.8),s=r(e,"freq",2),l=r(e,"lambda",n/s),o=l*s,i=l/Math.max(.05,t),m=i>=1?"Çok belirgin kırınım":i>=.5?"Orta düzey kırınım":"Zayıf kırınım";return{formula:"λ = v / f   |   λ / w büyüdükçe kırınım belirginleşir",note:"Su derinliği sabitken dalga sürati (v) sabittir; f azaltılırsa λ = v/f büyür ve kırınım belirginleşir.",steps:[{label:"Dalga Boyu",math:`λ = v / f = ${a(o)} / ${a(s)} = ${a(l)} cm`},{label:"Kırınım Oranı",math:`λ / w = ${a(l)} / ${a(t)} = ${a(i)}  ⇒  ${m}`}]}}if(c==="FİZ.12.3.2"){let t=r(e,"v",2.2),n=r(e,"freq",2.2),s=r(e,"d",3.6),l=r(e,"px",1.2),i=r(e,"py",2)- -1.1,m=t/Math.max(.1,n),u=Math.hypot(l+s/2,i),d=Math.hypot(l-s/2,i),$=Math.abs(u-d),b=$/m;return{formula:"v = sabit   |   λ = v / f   |   Δs = |r₁ − r₂|   (Katar: n·λ, Düğüm: (n−½)·λ)",note:"Derinlik sabit olduğundan v = sabit; kaynak frekansı değiştiğinde λ = v/f değişir ve girişim çizgi sayısı değişir.",steps:[{label:"Dalga Boyu (v sabit)",math:`λ = v / f = ${a(t)} / ${a(n)} = ${a(m)} cm`},{label:"Yol Farkı ve Girişim Katı",math:`Δs = |${a(u)} − ${a(d)}| = ${a($)} cm  ⇒  Δs / λ = ${a(b)} λ`}]}}if(c==="FİZ.12.3.3"){let t=r(e,"lambda",530),n=r(e,"d",.24),s=r(e,"L",1.6),l=t*1e-9*s/Math.max(1e-6,n*.001)*1e3,o=3e8/(t*1e-9)/1e12;return{formula:"Δx = (λ·L) / d   |   c = λ·f (v = c = sabit)",steps:[{label:"Saçak Aralığı (Young)",math:`Δx = (${a(t,0)}×10⁻⁹ × ${a(s)}) / (${a(n)}×10⁻³) = ${a(l)} mm`},{label:"Işık Frekansı",math:`f = c / λ = 3×10⁸ / (${a(t,0)}×10⁻⁹) = ${a(o,0)} THz`}]}}if(c==="FİZ.12.3.4"){let t=r(e,"lambda",530),n=r(e,"w",.14),s=r(e,"L",1.6),l=t*1e-9*s/Math.max(1e-6,n*.001)*1e3;return{formula:"y₁ = (λ·L) / w   |   Δx_merkez = 2·y₁ = 2·λ·L / w",steps:[{label:"1. Karanlık Saçak Uzaklığı",math:`y₁ = (${a(t,0)}×10⁻⁹ × ${a(s)}) / (${a(n)}×10⁻³) = ${a(l)} mm`},{label:"Merkezî Aydınlık Saçak Genişliği",math:`Δx_merkez = 2 × ${a(l)} = ${a(2*l)} mm`}]}}if(c==="FİZ.11.3.1"){let t=r(e,"I",160),n=r(e,"d",1.6),s=r(e,"alpha",0),l=4*Math.PI*t,o=t/Math.max(.01,n*n)*Math.cos(N(s));return{formula:"Φ = 4π·I   |   E = (I / d²)·cosα",steps:[{label:"Toplam Işık Akısı",math:`Φ = 4π × ${a(t,0)} = ${a(l,0)} lm`},{label:"Aydınlanma Şiddeti",math:`E = (${a(t,0)} / (${a(n)})²) × cos(${a(s)}°) = ${a(o)} lx`}]}}if(c==="FİZ.11.3.2"){let t=e?.activeScreen||f.screens[0].id;if(t==="periscope")return{formula:"θ_yansıma = θ_gelme = 45°   |   İki paralel ayna ⇒ ışın doğrultusunu korur",steps:[{label:"Üst ve Alt Ayna Yansımaları",math:"θ₁ = θ₁′ = 45° (90° sapma)  ⇒  θ₂ = θ₂′ = 45° (90° geri dönüş)"},{label:"Periskop Görüntüsü",math:"Görüntü düz, sanal ve cisimle aynı doğrultuda gözlemciye ulaşır."}]};let n=r(e,"thetaI",35),s=r(e,"dObj",2.8),l=r(e,"hObj",1.5),o=[],i="θ_yansıma = θ_gelme",m="d_g = d_c   |   h_g = h_c";return t!=="image"&&o.push({label:"Yansıma Yasası",math:`θ_r = θ_i = ${a(n)}°`}),t!=="reflection"&&o.push({label:"Sanal Görüntü ve Simetri",math:`d_g = d_c = ${a(s)} m  |  h_g = h_c = ${a(l)} m`}),{formula:t==="combined"?`${i}   |   ${m}`:t==="image"?m:i,steps:o}}if(c==="FİZ.11.3.4"||c==="FİZ.11.3.9"){let t=c==="FİZ.11.3.4",n=t?e?.mirrorType==="convex":e?.lensType==="concave",s=r(e,"f",2),l=n?-s:s;if((e?.activeScreen||f.screens[0].id)==="rays")return{formula:t?"|R| = 2·|f|":"F: Odak noktası   |   2F: Odak uzaklığının iki katı",steps:[{label:"Asal Eksene Paralel Işın",math:n?"Çıkan ışının geriye doğru uzantısı sanal odaktan geçer.":"Çıkan ışın gerçek odaktan geçer."},{label:t?"Küre Merkezi":"Optik Merkez",math:t?"Merkez, tepe noktasından odak uzaklığının iki katı uzaktadır.":"Optik merkezden geçen ışın ince mercek modelinde doğrultusunu korur."}]};let i=r(e,"dObj",4.4),m=r(e,"hObj",1.3),{dImg:u,magnification:d,hImg:$}=ya(l,i,m),b=Math.abs($);return{formula:"1 / f = 1 / d_c + 1 / d_g   |   m = −d_g / d_c   |   h_g = |m|·h_c",note:n?`${t?"Tümsek ayna":"Kalın kenarlı mercek"} için odak negatif alınır (f = −${a(s)} m); görüntü daima sanal ve küçüktür.`:`${t?"Çukur ayna":"İnce kenarlı mercek"} için odak pozitiftir (f = +${a(s)} m).`,steps:[{label:"Görüntü Uzaklığı (İnce Mercek / Ayna Denklemi)",math:`1/d_g = 1/(${Ga(l)}) − 1/${a(i)}  ⇒  d_g = ${Number.isFinite(u)?`${a(u)} m (${u>0?"Gerçek":"Sanal"})`:"∞ (Odakta)"}`},{label:"Büyütme ve Görüntü Boyu",math:Number.isFinite(d)?`m = −(${a(u)}) / ${a(i)} = ${a(d)}  ⇒  h_g = ${a(b)} m (${d<0?"Ters":"Düz"})`:"Işınlar paralel çıkar"}]}}if(c==="FİZ.11.3.5"){let t=r(e,"thetaI",35),n=r(e,"n1",1),s=r(e,"n2",1.5),{sinR:l,isTIR:o,thetaRDeg:i,criticalDeg:m}=$a(n,s,t);return{formula:"n₁·sinθ₁ = n₂·sinθ₂   |   sinθ_sınır = n₂ / n₁  (n₁ > n₂)",steps:[{label:"Snell Kırılma Hesabı",math:`sinθ₂ = (${a(n)}/${a(s)}) × sin(${a(t)}°) = ${a(l,3)}  ⇒  ${o?"TAM YANSIMA (sinθ₂ > 1)":`θ₂ = ${a(i,1)}°`}`},{label:"Sınır Açısı",math:Number.isFinite(m)?`sin(θ_sınır) = ${a(s)}/${a(n)} ⇒ θ_sınır = ${a(m,1)}°`:"n₁ ≤ n₂ olduğundan tam yansıma / sınır açısı yoktur"}]}}if(c==="FİZ.11.3.6"){let t=r(e,"hReal",2.6),n=r(e,"nObs",1),s=qa[e?.medium]||1.33,l=t*(n/s);return{formula:"h_görünür = h_gerçek · (n_gözlemci / n_ortam)",steps:[{label:"Görünür Derinlik",math:`h_gör = ${a(t)} × (${a(n)} / ${a(s)}) = ${a(l)} m  (Kayma: ${a(Math.abs(t-l))} m)`}]}}if(c==="FİZ.11.3.7"){let t=r(e,"nCore",1.56),n=r(e,"nClad",1.36),{criticalDeg:s}=$a(t,n,0);if(s===null)return{formula:"Tam yansıma koşulu: n_çekirdek > n_kabuk",steps:[{label:"Kırılma İndisleri",math:`n_çekirdek = ${a(t)} ≤ n_kabuk = ${a(n)} ⇒ Tam yansıma sınır açısı yoktur.`}]};let l=Math.sqrt(t**2-n**2);return{formula:"sin(θ_sınır) = n_kılıf / n_çekirdek   |   NA = √(n_çekirdek² − n_kılıf²)",steps:[{label:"Tam Yansıma Sınır Açısı",math:`sin(θ_sınır) = ${a(n)} / ${a(t)} ⇒ θ_sınır = ${a(s,1)}°`},{label:"Sayısal Açıklık (NA)",math:`NA = √(${a(t)}² − ${a(n)}²) = ${a(l)}`}]}}if(c==="FİZ.12.4.1"){let t=r(e,"T",3200),n=2897770/Math.max(100,t),s=1240/n,l=567037e-13*Math.pow(t,4)/1e3;return{formula:"λ_max = b / T (Wien)   |   E_f = h·c / λ   |   I = σ·T⁴ (Stefan–Boltzmann)",steps:[{label:"Wien Kayma Yasası",math:`λ_max = 2.898×10⁶ / ${a(t,0)} = ${a(n,0)} nm`},{label:"Tepe Foton Enerjisi ve Işıma Akısı",math:`E_f = 1240 / ${a(n,0)} = ${a(s)} eV  |  I = ${a(l,0)} kW/m²`}]}}if(c==="FİZ.12.4.2"){let t=r(e,"lambda",360),n=Ya[e?.metal]||2.28,s=1240/Math.max(10,t),l=Math.max(0,s-n),o=1240/n;return{formula:"E_f = h·c / λ   |   E_k,max = E_f − E₀   |   e·V_kesme = E_k,max",note:"Foton enerjisi yalnızca dalga boyuna (frekansa) bağlıdır; ışık şiddeti yalnızca elektron sayısını (akımı) etkiler.",steps:[{label:"Gelen Foton Enerjisi (h·c ≈ 1240 eV·nm)",math:`E_f = 1240 / ${a(t,0)} = ${a(s)} eV   (Eşik: λ₀ = 1240 / ${a(n)} = ${a(o,0)} nm)`},{label:"Einstein Fotoelektrik Denklemi",math:s>n?`E_k,max = ${a(s)} − ${a(n)} = ${a(l)} eV  ⇒  V_kesme = −${a(l)} V`:`E_f (${a(s)} eV) < E₀ (${a(n)} eV) ⇒ Elektron sökülemez (E_k,max = 0)`}]}}if(c==="FİZ.12.4.3"){let t=r(e,"lambdaNm",540),n=K.hc_eVnm/t;return{formula:"E_f = h·c / λ   |   E_f ≥ E_g (yarı iletkende taşıyıcı oluşumu)",note:"Silisyum algılayıcı modeli, yaklaşık 1100 nm kesim dalga boyu ve dalga boyuna bağlı bir tayf yanıtı kullanır.",steps:[{label:"Foton Enerjisi",math:`E_f = 1240 / ${a(t,0)} = ${a(n)} eV`}]}}if(c==="FİZ.12.4.4"){let t=r(e,"Eg",2),n=r(e,"voltage",2.2),s=K.hc_eVnm/t,{currentMA:l,junctionVoltage:o,lit:i}=Fa(n,t);return{formula:"V_kaynak = V_eklem + I·R   |   λ = h·c / E_g",steps:[{label:"Devre Akımı",math:`I = (V_kaynak − V_eklem) / 100 Ω = ${a(l)} mA (V_eklem = ${a(o)} V)`},{label:"Görünür Işıma",math:i?`LED yanıyor: λ = 1240 / ${a(t)} = ${a(s,0)} nm`:"LED sönük: Akım görünür ışıma eşiğini aşmıyor (0,3 mA)."}]}}if(c==="FİZ.12.4.8-radyoaktivite"){let t=r(e,"yariOmur",3),n=Math.LN2/Math.max(.1,t),s=x/Math.max(.1,t),l=100*Math.pow(.5,s);return{formula:"N(t) = N₀ · (½)^(t / T_½)",steps:[{label:"Bozunma Sabiti ve Geçen Yarı Ömür",math:`λ = 0.693 / ${a(t)} = ${a(n,3)} s⁻¹  |  t / T_½ = ${a(s)}`},{label:"Kuramsal Kalan Çekirdek",math:`N(${a(x)}) = 100 × (½)^(${a(s)}) = ${a(l,1)}`}]}}if(c==="FİZ.9.1.1"){if(e.activeScreen==="synthesis")return{formula:"Fizik; madde, enerji, uzay ve zaman arasındaki etkileşimleri inceleyen temel bilimdir.",steps:[]};let t=Math.round(r(e,"worldIdx",0)),n=(y??f.measure(e)).metrics||[];if(t===0){let s=r(e,"stringLen",52),l=9588/Math.max(20,s);return{formula:"f ∝ 1 / L   (Etkin tel boyu kısaldıkça titreşim frekansı artar)",steps:[{label:"Etkin Tel Boyu ve Frekans",math:`L = ${a(s,0)} cm  ⇒  f ≈ ${a(l,0)} Hz`},{label:"Ortak Fizik Unsurları",math:"Madde (çelik tel) · Enerji (ses dalgası) · Uzay (L) · Zaman (T = 1/f)"}]}}if(t===1){let s=r(e,"objDist",2.2),l=r(e,"lensFocus",38);return{formula:"1 / f = 1 / d_cisim + 1 / d_retina   (Göz Merceği Uyumu)",steps:[{label:"Odaklama Durumu",math:`Cisim uzaklığı = ${a(s,1)} m  |  Mercek ayarı = %${a(l,0)}`},{label:"Retina Görüntüsü",math:`${n[2]?.label||"Netlik"}: ${n[2]?.value||"—"} ${n[2]?.unit||""}`}]}}if(t===3){let s=r(e,"tempC",24);return{formula:"T(K) = t(°C) + 273,15   (Bu modelde sıcaklık arttıkça şeker daha hızlı çözünür)",steps:[{label:"Su Sıcaklığı ve Hız",math:`T = ${a(s,0)} °C  ⇒  ${n[1]?.label} = ${n[1]?.value} ${n[1]?.unit||""}`}]}}return{formula:"Madde · Enerji · Uzay · Zaman (Altı Disiplinde Ortak Fizik Yasaları)",steps:[{label:"Canlı Ölçüm",math:n.slice(0,3).map(s=>`${s.label}: ${s.value} ${s.unit}`).join("  |  ")||"Disiplin gözlemi aktif."}]}}if(c==="FİZ.9.1.1-yontem"){let t=Math.max(.05,r(e,"length",1)),n=r(e,"mass",1),s=r(e,"angle",12),l=Math.max(.001,r(e,"resolution",.01)),o=2*Math.PI*Math.sqrt(t/p),i=Math.round(o/l)*l,m=Math.abs(i-o)/o*100;return{formula:"T = 2π·√(L / g)   |   Bağıl Hata = |T_ölç − T| / T × 100",steps:[{label:"Kuramsal Sarkaç Periyodu",math:`T = 2π·√(${a(t)} / ${a(p)}) = ${a(o,3)} s`},{label:`Ölçüm Çözünürlüğü (±${l} s)`,math:`T_ölç = ${i.toFixed(l<.01?3:l<.1?2:1)} s  ⇒  Hata = %${a(m,2)}`},{label:"Kontrol Değişkenleri",math:`m = ${a(n,1)} kg, θ = ${a(s,0)}° (küçük açıda T bağımsızdır)`}]}}if(c==="FİZ.9.1.2"){let t=e?.activeScreen||f.screens?.[0]?.id||"teardown",n=Math.round(r(e,"deviceIdx",0))+1,s=Math.round(r(e,"caseIdx",0))+1,l=r(e,"loadPct",65);return{formula:"Fiziğin 8 Alt Dalı: Mekanik · Termodinamik · Elektromanyetizma · Optik · Katı Hâl · Atom · Nükleer · YEPF",steps:[{label:t==="classify"?"Sınıflandırılan Olay":"İncelenen Teknoloji Kesiti",math:t==="classify"?`Olay #${s} / 8`:`Cihaz #${n} / 7  |  Çalışma Gücü = %${a(l,0)}`},{label:"Sınıflandırma Kriteri",math:"Aynı cihaz içinde birden fazla fizik alt dalı birlikte çalışır; ayrım fiziksel olaya göre yapılır."}]}}if(c==="FİZ.9.1.3"){let t=e?.activeScreen||f.screens?.[0]?.id||"bench",n=Math.max(0,Math.min(5,Math.round(r(e,"scientistIdx",0)))),s=(y??f.measure(e)).metrics||[];if(t==="compare")return{formula:"Bilimsel Yöntem: Gözlem · Hipotez · Kontrollü Deney · Kanıta Dayalı Çıkarım",steps:[{label:"Karşılaştırma Özeti",math:s.slice(0,3).map(i=>`${i.label}: ${i.value} ${i.unit}`).join("  |  ")||"Bilim insanları karşılaştırması"}]};if(n===0){let i=r(e,"screenCm",28);return{formula:"|hᵢ| / hₒ = dᵢ / dₒ   (İbnülheysem · Karanlık Oda)",steps:[{label:"Perde Uzaklığı",math:`dᵢ = ${a(i,0)} cm  ⇒  |hᵢ| = 12 × ${a(i,0)} / 30 = ${a(12*i/30,1)} cm`},{label:"Ölçüm",math:s.slice(1,3).map(m=>`${m.label}: ${m.value} ${m.unit}`).join("  |  ")}]}}if(n===1){let i=r(e,"goldPct",70);return{formula:"ρ = m / V   (Hâzinî · Hikmet Terazisi Hidrostatik Tartım)",steps:[{label:"Altın–Gümüş Alaşımı",math:`Altın oranı = %${a(i,0)}  |  Gümüş = %${a(100-i,0)}`},{label:"Özkütle Ölçümü",math:s.slice(1,3).map(m=>`${m.label}: ${m.value} ${m.unit}`).join("  |  ")}]}}if(n===2){let i=r(e,"flowPct",65);return{formula:"x(θ) = r·cosθ + √(L² − r²·sin²θ)   (El-Cezerî · Krank–Piston Pompası)",steps:[{label:"Su Debisi",math:`Debi = %${a(i,0)}  ⇒  Çark dönmesi doğrusal piston hareketine çevrilir`},{label:"Ölçüm",math:s.slice(1,3).map(m=>`${m.label}: ${m.value} ${m.unit}`).join("  |  ")}]}}if(n===3){let i=r(e,"rampDeg",20),m=5/7*p*Math.sin(N(i)),u=.5*m;return{formula:"a = (5/7)·g·sinθ (dolu küre)   |   dₙ = (2n − 1)·d₁  (1 : 3 : 5)",steps:[{label:"Galileo Eğik Düzlem İvmesi",math:`a = (5/7)×${a(p)}×sin(${a(i,0)}°) = ${a(m)} m/s²`},{label:"Eşit Sürede Alınan Yollar",math:`d₁ = ${a(u)} m,  d₂ = ${a(3*u)} m,  d₃ = ${a(5*u)} m`}]}}if(n===4){let i=r(e,"prismDeg",45);return{formula:"n₁·sinθ₁ = n₂(λ)·sinθ₂   (Newton · Prizma Kırılması ve Tayf)",steps:[{label:"Prizma Tepe Açısı",math:`A = ${a(i,0)}°  ⇒  Mor ışık kırmızıdan daha fazla kırılır`},{label:"Ölçüm",math:s.slice(1,3).map(m=>`${m.label}: ${m.value} ${m.unit}`).join("  |  ")}]}}let l=r(e,"lightFreq",74),o=l*.04136;return{formula:"E_foton = h·f   |   Eₖ,max = h·f − W₀   (Einstein · Fotoelektrik)",steps:[{label:"Foton Enerjisi",math:`f = ${a(l/10,1)}×10¹⁴ Hz  ⇒  E = ${a(o,2)} eV (W₀ = 2.30 eV)`},{label:"Fotoelektron",math:s.slice(1,3).map(i=>`${i.label}: ${i.value} ${i.unit}`).join("  |  ")}]}}if(c==="FİZ.9.1.4"){if(e.activeScreen==="career")return{formula:"Kararını kurumun çalışma alanı ve birincil kaynak güvenilirliği ile gerekçelendir.",steps:[]};let t=Math.round(r(e,"missionIdx",0)),n=(y??f.measure(e)).metrics||[],s=["R = c·Δt / 2   (ASELSAN · AESA Radar Yankı Süresi)","Δf / f₀ ≈ 10⁻¹⁵   (TÜBİTAK UME · Atom Saati Kararlılığı)","I = I₀·e^(−μ·x)   (TENMAK · Radyasyon Zırhlama Soğurması)","v = √(GM / r)   |   T = 2πr / v   (TUA · Millî Uydu Yörüngesi)","t = d / c   (NASA · Derin Uzay Işık Gecikmesi)","Δt = d / c   (ESA · Galileo Uydu Navigasyonu)","E_top = 2·E_demet   (CERN · Büyük Hadron Çarpıştırıcısı)"];return{formula:s[t]||s[0],steps:[{label:"Görev Telemetrisi",math:n.slice(0,3).map(l=>`${l.label}: ${l.value} ${l.unit}`).join("  |  ")}]}}if(c==="FİZ.9.2.1"){let t=Math.max(0,Math.min(4,Math.round(r(e,"derived",0)))),n=r(e,"mVal",5),s=Math.max(.1,r(e,"lVal",4)),l=Math.max(.1,r(e,"tVal",2)),o=[{name:"Kuvvet (F = m·l / t²)",val:n*s/(l*l),unit:"N (kg·m/s²)",usesM:!0},{name:"Basınç (P = m / (l·t²))",val:n/(s*l*l),unit:"Pa (kg/(m·s²))",usesM:!0},{name:"Enerji / İş (E = m·l² / t²)",val:n*s*s/(l*l),unit:"J (kg·m²/s²)",usesM:!0},{name:"Güç (P = m·l² / t³)",val:n*s*s/(l*l*l),unit:"W (kg·m²/s³)",usesM:!0},{name:"Sürat (v = l / t)",val:s/l,unit:"m/s",usesM:!1}],i=o[t]||o[0];return{formula:"Türetilmiş Nicelik = Mᵃ · Lᵇ · Tᶜ (SI Temel Birimleri)",steps:[{label:"Temel Girdiler",math:i.usesM?`m = ${a(n)} kg,  l = ${a(s)} m,  t = ${a(l)} s`:`l = ${a(s)} m,  t = ${a(l)} s`},{label:i.name,math:`Sonuç = ${a(i.val)} ${i.unit}`}]}}if(c==="FİZ.9.2.5"){let t=String(e?.force||"strong"),n={strong:{name:"Güçlü Nükleer",rel:"1",range:"≈ 10⁻¹⁵ m",carrier:"Gluon (g)"},electric:{name:"Elektromanyetik",rel:"≈ 10⁻²",range:"Sonsuz (∝ 1/r²)",carrier:"Foton (γ)"},weak:{name:"Zayıf Nükleer",rel:"≈ 10⁻⁶",range:"≈ 10⁻¹⁸ m",carrier:"W±, Z⁰"},gravity:{name:"Kütle Çekim",rel:"≈ 10⁻³⁹",range:"Sonsuz (∝ 1/r²)",carrier:"Kütle-enerji"}},s=n[t]||n.strong;return{formula:"F_güçlü > F_EM > F_zayıf > F_kütle çekim (çekirdek ölçeğinde)",steps:[{label:`Seçili Etkileşim: ${s.name}`,math:`Bağıl Şiddet: ${s.rel}  |  Menzil: ${s.range}`},{label:"Etkileşim Aracısı / Kaynağı",math:s.carrier}]}}if(c==="FİZ.9.2.7")return{formula:"Nitel Sınıflandırma (Matematiksel model kullanılmaz)",steps:[{label:"Öteleme",math:"Cisim yönünü değiştirmeden bir noktadan diğerine yer değiştirir."},{label:"Dönme",math:"Cisim sabit bir merkez/eksen çevresinde çembersel iz çizer."},{label:"Titreşim",math:"Cisim bir denge konumu çevresinde düzenli gidip gelir."},{label:"Bileşik (Yuvarlanma)",math:"Kaymadan yuvarlanan tekerlek hem ötelenir hem döner."}]};if(c==="FİZ.9.3.5-tasirma"){let t=r(e,"rhoObj",1600),n=r(e,"rhoFluid",1e3),s=r(e,"volL",1.5)*.001,l=e?.mode==="tethered",o=t*s*p,m=!l&&t<n?s*(t/Math.max(1,n)):s,u=n*m*p,d=o-u,$=Math.abs(d)<.005?0:d,b=$===0?"Ağırlaşma yok":$>0?"Batar, kap ağırlaşır":"İple bağlı hafif cisim, kap hafifler (ΔG = −T)";return{formula:"Fₖ = ρ_sıvı · V_batan · g = G_taşan   |   ΔG_kap = G_cisim − G_taşan",steps:[{label:"Cisim Ağırlığı ve Kaldırma Kuvveti",math:`G = ${a(o)} N  |  Fₖ = G_taşan = ${a(u)} N`},{label:"Taşırma Kabı Ağırlaşması",math:`ΔG = ${a(o)} − ${a(u)} = ${$>0?"+":""}${a($)} N (${b})`}]}}if(c==="FİZ.10.1.3"){let t=r(e,"v0",4),n=r(e,"a",2),s=Math.max(.1,r(e,"tMax",6)),l=Math.min(r(e,"simT",x),s),o=t+n*s,i=t*s+.5*n*s*s,m=t+n*l,u=t*l+.5*n*l*l;return{formula:"v(t) = v₀ + a·t   |   x(t) = v₀·t + ½·a·t²   |   Alan(v–t) = Δx",steps:[{label:`Gözlem Sonu (t = ${a(s,1)} s)`,math:`v = ${a(o)} m/s  |  Δx = ${a(i)} m`},{label:`Anlık Değerler (t = ${a(l)} s)`,math:`v(${a(l)}) = ${a(m)} m/s  |  x(${a(l)}) = ${a(u)} m`}]}}if(c==="FİZ.10.2.3"){let t=r(e,"P_in",500),n={hydro:.78,wind:.42,solar:.22}[e?.source]??.78,s={led:.8,incandescent:.08,heater:.95}[e?.loadType]??.8,l=t*n,o=l*s,i=n*s*100;return{formula:"P_elk = η₁·P_giriş   |   P_faydalı = η₂·P_elk   |   η_top = η₁·η₂",steps:[{label:"Elektrik Üretim Aşaması",math:`P_elk = ${a(n,2)} × ${a(t,0)} = ${a(l,1)} W`},{label:"Faydalı Çıkış ve Kayıp",math:`P_faydalı = ${a(o,1)} W  |  Kayıp = ${a(t-o,1)} W  |  η_top = %${a(i,1)}`}]}}if(c==="FİZ.10.2.5"){let t=y?.metrics||[],n=t[0]?`${t[0].value} ${t[0].unit||""}`.trim():"—",s=t[1]?`${t[1].value}${t[1].unit||""}`.trim():"—",l=t[3]?`${t[3].value} ${t[3].unit||""}`.trim():"—",o=Math.round(r(e,"units",2));return{formula:e.plant==="wind"?"P_toplam = N·½·ρ·A·v³·Cₚ   |   E_günlük = P_toplam × 24 saat":"P_toplam = N·P_ünite   |   E_günlük = P_toplam × 24 saat",steps:[{label:"Santral Çıkışı ve Verim",math:`P_çıkış (${o} ünite) = ${n}  |  Verim = %${s.replace("%","")}`},{label:"Günlük Enerji Üretimi",math:`E_günlük = ${l}`}]}}if(c==="FİZ.10.3.4-lamba"){let t=e?.switchState==="open"?0:r(e,"voltage",12),n=Math.max(.5,r(e,"lampR",12)),s=String(e?.topology||"mixed"),l=s==="series"?3*n:s==="parallel"?n/3:s==="short"?n:1.5*n,o=t/l,i=t*o;return{formula:"I = V / R_eş   |   P = V·I = I²·R   |   E = P·t",steps:[{label:`Eşdeğer Direnç (${s})`,math:`R_eş = ${a(l,1)} Ω  ⇒  I_ana = ${a(t,1)} / ${a(l,1)} = ${a(o)} A`},{label:"Toplam Güç ve 10 Saatlik Enerji",math:`P = ${a(i,1)} W  |  E₁₀ₛ = ${a(i*10/1e3,3)} kWh`}]}}if(c==="FİZ.10.3.4-olcum"){let t=r(e,"voltage",12),n=Math.max(.5,r(e,"resistance",12)),s=y?.metrics||[],l=s[0]?`${s[0].value} ${s[0].unit}`:`${a(t/n)} A`,o=s[1]?`${s[1].value} ${s[1].unit}`:`${a(t)} V`;return{formula:"Ampermetre seri (R_A → 0)   |   Voltmetre paralel (R_V → ∞)   |   I = V / R_eş",steps:[{label:"Kaynak ve Yük",math:`V = ${a(t,1)} V,  R_lamba = ${a(n,1)} Ω  (${z("wiring")})`},{label:"Ölçü Aleti Okumaları",math:`I_A = ${l}  |  V_V = ${o}`}]}}if(c==="FİZ.10.3.5"){let t=Math.max(.5,r(e,"R",6)),n=String(e?.connection||"series"),s=n==="series"?3:n==="seriesOpposed"?0:1.5,l=s/t,o=n==="parallel"?l/2:l,i=o>1e-4?2/o:1/0;return{formula:"V_seri = ε₁ + ε₂   |   V_paralel = ε   |   t_ömür = Q_pil / I_pil",steps:[{label:"Yük Gerilimi ve Akım",math:`V = ${a(s)} V  ⇒  I_ana = ${a(l)} A  |  I_pil = ${a(o,3)} A`},{label:"Kuramsal Pil Ömrü (2 Ah)",math:Number.isFinite(i)?`t = 2.0 Ah / ${a(o,3)} A = ${a(i)} saat`:"Akım sıfır (t → ∞)"}]}}if(c==="FİZ.10.3.7"){let t=Number(e?.fault??1)===1,n=Number(e?.ground??1)===1,s=Number(e?.rcd??1)===1,l=Math.max(100,r(e,"R_body",1500)),o=y?.metrics||[];return{formula:"ΔI = |I_faz − I_nötr|   |   I_vücut = V_gövde / R_vücut   |   KAR Eşiği: 30 mA",steps:[{label:"Güvenlik Durumu",math:`Kaçak: ${t?"Var":"Yok"}  |  Toprak (4 Ω): ${n?"Bağlı":"Yok"}  |  KAR: ${s?"Etkin":"Kapalı"}`},{label:`Ölçülen Değerler (R_vücut = ${a(l,0)} Ω)`,math:o.slice(0,3).map(i=>`${i.label}: ${i.value} ${i.unit}`).join("  |  ")}]}}if(c==="FİZ.10.4.4-ortam"){let t=e?.signal==="light",n=t?{vacuum:299792458,air:299702547,water:225407863,glass:203940448}:{vacuum:0,air:343,water:1482,glass:5640},s=n[e?.mediumA]??343,l=n[e?.mediumB]??1482,o=s>0?10/s:1/0,i=l>0?10/l:1/0;return{formula:t?"v = c / n   |   t = d / v (d = 10 m)":"t = d / v   |   Ses boşlukta yayılmaz (v_katı > v_sıvı > v_gaz)",steps:[{label:"Yayılma Süratleri",math:`v_A = ${s>0?s.toLocaleString("en-US"):"0"} m/s  |  v_B = ${l>0?l.toLocaleString("en-US"):"0"} m/s`},{label:"10 m Varış Süresi",math:t?`t_A = ${a(o*1e9,1)} ns  |  t_B = ${a(i*1e9,1)} ns`:`t_A = ${Number.isFinite(o)?`${a(o*1e3,2)} ms`:"Yayılmaz"}  |  t_B = ${Number.isFinite(i)?`${a(i*1e3,2)} ms`:"Yayılmaz"}`}]}}if(c==="FİZ.10.4.4-girisim"){let t=r(e,"amp1",1.4)*(e?.dir2&&e?.dir1==="down"?-1:1),n=r(e,"amp2",1.2)*(e?.dir2==="down"?-1:1),s=t+n;return{formula:"y_bileşke(x, t) = y₁(x, t) + y₂(x, t) (Üst Üste Binme İlkesi)",steps:[{label:"İşaretli Atma Genlikleri",math:`A₁ = ${a(t)} m  |  A₂ = ${a(n)} m`},{label:"Tam Çakışma Anı Uzanımı",math:`A_top = ${a(t)} + (${a(n)}) = ${a(s)} m (${t*n>=0?"Yapıcı":"Yıkıcı"} girişim)`}]}}if(c==="FİZ.10.4.6"){let t=r(e,"fGround",1.8),n=r(e,"A0",.12),s=Number(e?.isolator??0)===1;return{formula:"M(f) = 1 / √[(1 − (f/f₀)²)² + (2ζ·f/f₀)²]   |   Rezonans: f = f₀",steps:[{label:"Zemin Zorlaması",math:`f_zemin = ${a(t)} Hz  |  A₀ = ${a(n)} m  |  İzolatör: ${s?"Açık (sönüm yüksek)":"Kapalı"}`},{label:"Kat Yanıtları",math:(y?.metrics||[]).slice(1,5).map(l=>`${l.label}: ${l.value} ${l.unit}`).join("  |  ")}]}}if(c==="FİZ.10.4.6-ses"){let t=Math.max(1,r(e,"freq1",440)),s=343/t,l=e?.expMode==="resonance",o=r(e,"freq2",440);return{formula:l?"λ = v_ses / f (v_ses ≈ 343 m/s)   |   Rezonans: f₁ = f₂":"λ = v_ses / f (v_ses ≈ 343 m/s)   |   T = 1 / f",steps:[{label:"Dalga Boyu",math:`λ = 343 / ${a(t,0)} = ${a(s)} m`},l?{label:"Rezonans / Vuru Farkı",math:`f₁ = ${a(t,0)} Hz,  f₂ = ${a(o,0)} Hz  ⇒  |f₁ − f₂| = ${a(Math.abs(t-o),0)} Hz`}:{label:"Periyot ve Genlik",math:`T = 1 / ${a(t,0)} = ${a(1e3/t,2)} ms  |  Genlik = %${a(r(e,"amp",.7)*100,0)}`}]}}if(c==="FİZ.11.1.7"){let t=r(e,"m",4),n=r(e,"muK",.3),s={wide:.24,medium:.12,narrow:.06}[e?.orient]??.24,l=t*p,o=n*l,i=l/s;return{formula:"fₖ = μₖ · N (temas alanından bağımsız)   |   P = N / A",steps:[{label:"Normal ve Kinetik Sürtünme Kuvveti",math:`N = ${a(l,1)} N  ⇒  fₖ = ${a(n,2)} × ${a(l,1)} = ${a(o)} N`},{label:"Taban Basıncı",math:`A = ${a(s,2)} m²  ⇒  P = ${a(l,1)} / ${a(s,2)} = ${a(i,1)} Pa`}]}}if(c==="FİZ.11.2.2"){let t=r(e,"q1",5),n=r(e,"q2",-5),s=r(e,"px",0),l=r(e,"py",1.6),o=y?.metrics||[];return{formula:"E⃗ = k·q₁/r₁² r̂₁ + k·q₂/r₂² r̂₂   |   |E⃗| = √(Eₓ² + Eᵧ²)",steps:[{label:"Yükler ve Test Noktası",math:`q₁ = ${a(t,1)} μC,  q₂ = ${a(n,1)} μC  |  P(${a(s,1)}, ${a(l,1)}) m`},{label:"Bileşke Elektrik Alanı",math:o.slice(0,4).map(i=>`${i.label}: ${i.value} ${i.unit}`).join("  |  ")}]}}if(c==="FİZ.11.2.3"){let t=r(e,"E0",30),n=Number(e?.cageIntact??1)===1,l=2*8854e-15*(t*1e3)*1e6;return{formula:"E_iç = 0 (kapalı ideal iletken kabuk)   |   σ_max = 2ε₀·E₀",steps:[{label:"Zırhlama Durumu",math:`Dış Alan E₀ = ${a(t,0)} kV/m  ⇒  İç Alan ≈ ${n?"0.0":a(t*.45,1)} kV/m`},{label:"En Büyük Yüzey Yük Yoğunluğu",math:`σ_max = ${a(l)} μC/m²`}]}}if(c==="FİZ.11.2.4"){let t=Math.max(.4,r(e,"dist",2.8)),n=r(e,"mStrength",3),s=y?.metrics||[];return{formula:"B_eksen = (μ₀ / 2π)·(m / r³)   |   F_dipol ∝ m² / r⁴",steps:[{label:"Dipol Parametreleri",math:`m = ${a(n,1)} A·m²  |  Mesafe r = ${a(t,1)} m  (${e?.config==="repel"?"İtme":"Çekme"})`},{label:"Alan ve Etkileşim Kuvveti",math:s.slice(1,3).map(l=>`${l.label}: ${l.value} ${l.unit}`).join("  |  ")}]}}if(c==="FİZ.11.2.7"){let{active:t,result:n}=Aa(e??{});return{formula:"B_bobin = μ·n·I   |   Akım kesildiğinde geçici manyetizma sona erer",steps:[{label:"Düzenek ve Bobin Durumu",math:`${e?.device==="relay"?"Elektromekanik röle":"Hurda vinci"}  |  Bobin Akımı: ${t?"Etkin (manyetik çekim var)":"Kesik (alan yok)"}`},{label:"Mekanik Çıktı",math:n}]}}if(c==="FİZ.11.2.9"){let t=r(e,"I",4),n=r(e,"B",.8),s=r(e,"N",60),l=y?.metrics||[],o=l[1]?`${l[1].value} ${l[1].unit}`:"—",i=l[0]?`${l[0].value} ${l[0].unit}`:"—";return{formula:"τ = N·B·I·A·cosθ   |   F_kenar = N·B·I·L",steps:[{label:"Bobin Parametreleri",math:`N = ${a(s,0)} sarım,  B = ${a(n)} T,  I = ${a(t)} A  |  Komütatör: ${z("komutator")}`},{label:"Maksimum ve Anlık Tork",math:`τ_max = ${o}  |  τ_anlık = ${i}`}]}}if(c==="FİZ.11.3.3"){let t=r(e,"fMag",1.8),n=e?.mirrorType!=="convex",s=2*t;return{formula:"R = 2·f   |   Paralel ışın ↔ Odak (F)   |   Merkez (M) → Kendi üzerinden",steps:[{label:n?"Çukur (Yakınsak) Ayna":"Tümsek (Iraksak) Ayna",math:`f = ${n?"+":"−"}${a(t)} m  ⇒  R = 2f = ${a(s)} m`},{label:"Odak Özelliği",math:n?"Gerçek odak (ayna önünde)":"Sanal odak (ayna arkasında)"}]}}if(c==="FİZ.11.3.8"){if((e?.activeScreen||f.screens?.[0]?.id||"prisms")==="prisms"){let i=r(e,"n",1.35),m=i>1?Math.asin(1/i)*180/Math.PI:90;return{formula:"n₁·sinθ₁ = n₂·sinθ₂   |   sinθ_sınır = 1 / n",steps:[{label:"Kırıcılık İndisi",math:`n = ${a(i)}  |  Düzenek: ${z("layout")}`},{label:"Tam Yansıma Sınır Açısı",math:`sin(θ_sınır) = 1/${a(i)} ⇒ θ_sınır = ${a(m,1)}°`}]}}let n=Ia(e?.material,580),s=r(e,"theta1",58),l=r(e,"apex",60),o=n>1?Math.asin(1/n)*180/Math.PI:90;return{formula:"n₁·sinθ₁ = n₂·sinθ₂   |   sinθ_sınır = 1 / n   |   δ = θ₁ + θ₄ − A",steps:[{label:"Prizma ve Giriş Açısı",math:`n(580 nm) ≈ ${a(n,4)} (${z("material")}),  Tepe Açısı A = ${a(l,0)}°,  θ₁ = ${a(s,0)}°`},{label:"Tam Yansıma Sınır Açısı",math:`sin(θ_sınır) = 1/${a(n,4)} ⇒ θ_sınır = ${a(o,1)}°`}]}}if(c==="FİZ.11.3.10"){let t=Math.max(.1,r(e,"fMag",1.8)),n=e?.lensType==="concave"?-t:t,s=Math.max(.05,r(e,"dObj",1.1)),l=r(e,"hObj",.9),o=1/n-1/s,i=Math.abs(o)>1e-5?1/o:1/0,m=Number.isFinite(i)?-i/s:1/0;return{formula:"1/f = 1/dₒ + 1/dᵢ   |   m = −dᵢ / dₒ = hᵢ / hₒ",steps:[{label:"İnce Kenarlı / Kalın Kenarlı Denklem",math:`1/dᵢ = 1/(${a(n)}) − 1/${a(s)}  ⇒  dᵢ = ${Number.isFinite(i)?`${a(i)} m`:"∞ (odakta)"}`},{label:"Büyütme ve Görüntü Boyu",math:Number.isFinite(m)?`m = ${a(m)}×  |  hᵢ = ${a(Math.abs(m*l))} m (${i>0?"Gerçek, ters":"Sanal, düz"})`:"Işınlar paralel çıkar."}]}}if(c==="FİZ.11.3.10-goz"){let t=r(e,"diopter",0),n=r(e,"objDist",4),s=Math.abs(t)>.01?1/t:1/0;return{formula:"D = 1 / f (diyoptri, f metre)   |   Miyop: ıraksak (−D) · Hipermetrop: yakınsak (+D)",steps:[{label:"Gözlük Merceği Odak Uzaklığı",math:`D = ${a(t)} D  ⇒  f = ${Number.isFinite(s)?`${a(s)} m`:"∞ (gözlüksüz)"}`},{label:`Cisim Uzaklığı (${a(n,1)} m)`,math:(y?.metrics||[]).map(l=>`${l.label}: ${l.value} ${l.unit}`).slice(0,4).join("  |  ")}]}}if(c==="FİZ.12.1.2"){let t=r(e,"m1",6),n=r(e,"x1",1.5),s=r(e,"m2",10),l=r(e,"x2",4.5),o=r(e,"mBeam",8),i=6,m=Math.max(.1,t+s+o),u=(t*n+s*l+o*(i*.5))/m,d=m*p,$=d*u/i,b=d-$;return{formula:"x_KM = Σ(mᵢ·xᵢ) / Σmᵢ   |   ΣF = 0,  Στ = 0",steps:[{label:"Kütle Merkezi (L = 6 m)",math:`x_KM = (${a(t)}×${a(n)} + ${a(s)}×${a(l)} + ${a(o)}×3) / ${a(m)} = ${a(u)} m`},{label:"Destek Tepkileri (ΣG = "+a(d,1)+" N)",math:`N₁ = ${a(b,1)} N  |  N₂ = ${a($,1)} N`}]}}if(c==="FİZ.12.1.4"){let t=String(e?.mode||"elastic"),n=Math.max(.1,r(e,"m1",2)),s=Math.max(.1,r(e,"m2",2)),l=r(e,"v0",5),o=r(e,"impactB",.35),i=t==="explosion"?0:n*l,m=t==="explosion"?0:.5*n*l*l,u={central_elastic:"Merkezi Esnek (1B)",central_inelastic:"Merkezi Esnek Olmayan (1B)",elastic:"Merkezi Olmayan Esnek (2B)",inelastic:"Merkezi Olmayan Esnek Olmayan (2B)",explosion:"İç Patlama (p_ilk = 0)"},d=t==="central_inelastic"||t==="inelastic",$=i/(n+s),b=.5*(n+s)*$*$,M=t==="elastic"||t==="inelastic"?`  (b = ${a(o)} m)`:"";return{formula:"Σp⃗_ilk = Σp⃗_son  (Σpₓ ve Σpᵧ ayrı ayrı korunur)",steps:[{label:`Mod: ${u[t]||t}`,math:`Σpₓ = ${a(i)} kg·m/s  |  Σpᵧ = 0.00 kg·m/s${M}`},{label:d?"Kenetlenme Sonrası Ortak Hız ve Enerji":"Enerji İlişkisi",math:d?`v_ort = ${a($)} m/s  |  Eₖ: ${a(m,1)} J → ${a(b,1)} J`:t==="explosion"?"m₁v⃗₁ + m₂v⃗₂ = 0 (zıt yönlü eşit büyüklükte momentumlar)":`Eₖ,ilk = Eₖ,son = ${a(m,1)} J (esnek çarpışma)`}]}}if(c==="FİZ.12.1.5"){let t=r(e,"theta",25),n=Math.max(.2,r(e,"L",5)),s=r(e,"mass",2),l=Math.max(.05,r(e,"radius",.25)),o=Math.sin(N(t)),i=p*o/1.4,m=p*o/1.5,u=p*o/2,d=Math.sqrt(2*n/Math.max(1e-4,i));return{formula:"a = g·sinθ / (1 + c)   [c = I / (m·r²): küre 2/5, silindir 1/2, halka 1]",steps:[{label:"Yuvarlanma İvmeleri",math:`Küre: ${a(i)} m/s²  |  Silindir: ${a(m)} m/s²  |  Halka: ${a(u)} m/s²`},{label:"Dolu Küre Eylemsizliği ve Varış Süresi",math:`I₁ = ⅖·${a(s)}·(${a(l)})² = ${a(.4*s*l*l,3)} kg·m²  |  t₁ = ${a(d)} s`}]}}if(c==="FİZ.12.1.6"){let t=Math.max(.1,r(e,"r",1.5)),n=r(e,"m",1.5),s=r(e,"L",8),o=.8+2*n*t*t,i=s/o,m=.5*o*i*i;return{formula:"L = I·ω = sabit   |   I = I₀ + 2·m·r²   |   Eₖ,dönme = ½·I·ω²",steps:[{label:"Eylemsizlik Momenti ve Açısal Hız",math:`I = ${a(o)} kg·m²  ⇒  ω = ${a(s)} / ${a(o)} = ${a(i)} rad/s`},{label:"Dönme Kinetik Enerjisi",math:`Eₖ = ½·${a(o)}·(${a(i)})² = ${a(m,1)} J`}]}}if(c==="FİZ.12.2.2"){let t=r(e,"k",80),n=r(e,"x",.3),s=-t*n,l=.5*t*n*n;return{formula:"F_yay = −k·x   |   Eₚ = ½·k·x²",steps:[{label:"Geri Çağırıcı Yay Kuvveti",math:`F_yay = −${a(t,0)} × (${a(n)}) = ${a(s,1)} N`},{label:"Esneklik Potansiyel Enerjisi",math:`Eₚ = ½ × ${a(t,0)} × (${a(n)})² = ${a(l)} J`}]}}if(c==="FİZ.12.2.6"){let t=e?.system!=="pulley",n=r(e,"m",10),s=r(e,"theta",30),l=r(e,"mu",.15),o=Math.max(1,r(e,"nRopes",4)),i=n*p;if(t){let u=N(s),d=i*(Math.sin(u)+l*Math.cos(u)),$=1/Math.max(1e-4,Math.sin(u)),b=i/Math.max(1e-4,d),_=b/$*100;return{formula:"F = mg(sinθ + μcosθ)   |   η = (AMA / IMA) × 100",steps:[{label:"Çekme Kuvveti (Eğik Düzlem)",math:`F = ${a(i,1)}·(sin${a(s,0)}° + ${a(l)}·cos${a(s,0)}°) = ${a(d,1)} N`},{label:"Kazanç ve Verim",math:`IMA = ${a($)},  AMA = ${a(b)}  ⇒  η = %${a(_,1)}`}]}}let m=y?.metrics||[];return{formula:"IMA = n (ip sayısı)   |   AMA = G / F   |   η = (AMA / IMA) × 100",steps:[{label:`Palanga (n = ${a(o,0)} ip, G = ${a(i,1)} N)`,math:m.slice(0,4).map(u=>`${u.label}: ${u.value} ${u.unit}`).join("  |  ")}]}}if(c==="FİZ.12.3.5"){let t=r(e,"E0",60),n=t/K.c*1e9,s=y?.metrics||[];return{formula:"c = λ·f   |   E = h·f = h·c / λ   |   B₀ = E₀ / c",steps:[{label:`Bant: ${s[0]?.value||e?.spektrumBand}`,math:`λ = ${s[1]?.value||"—"}  |  f = ${s[2]?.value||"—"}  |  E = ${s[3]?.value||"—"}`},{label:"Manyetik Alan Genliği",math:`B₀ = ${a(t,1)} / (3×10⁸) ≈ ${a(n*1e-9)} T ≈ ${a(n,1)} nT`}]}}if(c==="FİZ.12.3.6"){if(e?.viewMode==="rgb"){let o=r(e,"rPct",100),i=r(e,"gPct",100),m=r(e,"bPct",100);return{formula:"Toplamsal Işık Karışımı: Kırmızı (R) + Yeşil (G) + Mavi (B) = Beyaz",steps:[{label:"RGB Kanal Yoğunlukları",math:`R: %${a(o,0)}  |  G: %${a(i,0)}  |  B: %${a(m,0)}`},{label:"Bileşke Renk",math:y?.metrics?.[0]?.value?`${y.metrics[0].label}: ${y.metrics[0].value}`:"Işık dalgaları toplamsal olarak birleşir."}]}}let t=Math.max(380,r(e,"lambda",550)),n=3e5/t,s=1240/t,l=r(e,"nBase",1.52);return{formula:"f = c / λ   |   E (eV) ≈ 1240 / λ (nm)   |   Cauchy: n(λ) = n₀ + B/λ²",steps:[{label:`Işık Dalga Boyu (λ = ${a(t,0)} nm)`,math:`f = ${a(n,0)} THz  |  E = ${a(s)} eV`},{label:`Optik Mod (${z("viewMode")})`,math:`Taban indisi n₀ = ${a(l)}  |  n(λ) = ${y?.metrics?.[3]?.value||"—"}`}]}}if(c==="FİZ.12.3.7"){let t=(y?.metrics?y:f.measure(e))?.metrics||[],[n,s,l,o,i]=t;if(!n||!s||!l||!o||!i)return{formula:"v = λ·f   |   Elektromanyetik dalgalar boşlukta ışık hızıyla yayılır.",steps:[]};let m=[{label:n.value,math:`f = ${s.value} ${s.unit}`+(l.unit?`  |  λ ≈ ${l.value} ${l.unit}`:"  |  Yakın alan modeli")}];return o.value!=="—"&&m.push({label:"Yankı süresi",math:`t = 2d / v = ${o.value}`}),m.push({label:"İyonlaştırıcı mı?",math:i.value}),{formula:"v = λ·f   |   Elektromanyetik dalgalar boşlukta ışık hızıyla yayılır.",steps:m}}if(c==="FİZ.12.4.5"){let n={ybco:92,mgb2:39,nbti:9.2,hg:4.2}[e?.material]??92,s=r(e,"tempK",77),l=r(e,"fieldB",.01),o=s<n?1-s/n*(s/n):0;return{formula:"Bc(T) = Bc(0)·[1 − (T / T_c)²]   |   T < T_c ve B < Bc₁ ⇒ R = 0, B_iç = 0",steps:[{label:"Sıcaklık Faktörü",math:`T = ${a(s,1)} K,  T_c = ${a(n,1)} K  ⇒  1 − (T/T_c)² = ${a(o,3)}`},{label:`Uygulanan Alan (B = ${a(l,3)} T)`,math:(y?.metrics||[]).slice(1,5).map(i=>`${i.label}: ${i.value} ${i.unit}`).join("  |  ")}]}}if(c==="FİZ.12.4.6"){let t=f._particle(e),n=[{label:t.category,math:`Yük = ${t.chargeStr}  |  Spin kuantum sayısı = ${t.spin}`}];if(t.massMeV===null)n.push({label:"Bozonlar",math:"Foton ve gluon kütlesizdir. W, Z ve Higgs bozonlarının kütleleri farklıdır."});else{let s=r(e,"energyGeV",2)*1e3;n.push({label:"Durgun kütle ve enerji",math:`m₀ = ${t.massMeV} MeV/c²  ⇒  E₀ = ${t.massMeV} MeV`},{label:"Lorentz çarpanı",math:`γ = E / E₀ = ${s} / ${t.massMeV} ≈ ${a(s/t.massMeV)}`})}return{formula:"Baryon = qqq   |   Mezon = qq̄   |   E₀ = m₀·c²",steps:n}}if(c==="FİZ.12.4.7"){let t={h:[1,0],he:[2,2],li:[3,4]},[n,s]=t[e?.atom]||[2,2],l=e?.charge==="positive"?n-1:n,o=n-l;return{formula:"A = Z + N   |   q_net = (Z − e⁻)·e   |   p⁺ = uud (+1e), n⁰ = udd (0)",steps:[{label:"Nükleon ve Kütle Numarası",math:`Z = ${n},  N = ${s}  ⇒  A = ${n+s}`},{label:"Net Elektrik Yükü",math:`q_net = (${n} − ${l})·e = ${o>0?`+${o}`:o} e`}]}}if(c==="FİZ.12.4.8"){let t=e?.reaction!=="fusion",n=r(e,"controlRod",62.5),s=r(e,"tempMK",150);return{formula:"ΔE = Δm · c²   (1 u · c² ≈ 931.5 MeV)",steps:[{label:t?"Fisyon (U-235 + n → Ba-141 + Kr-92 + 3n)":"Füzyon (D + T → He-4 + n)",math:t?`Δm ≈ 0.215 u  ⇒  ΔE ≈ 200 MeV  |  Çubuk: %${a(n,1)}`:`Δm ≈ 0.0189 u  ⇒  ΔE ≈ 17.6 MeV  |  Plazma: ${a(s,0)} MK`},{label:"Canlı Durum",math:(y?.metrics||[]).slice(0,2).map(l=>`${l.label}: ${l.value} ${l.unit}`).join("  |  ")}]}}if(c==="FİZ.9.2.4-zengin"){let t=r(e,"k1",1.5),n=r(e,"angA",20),s=r(e,"k2",1),l=r(e,"angB",110),o=r(e,"k3",-1),i=r(e,"angC",210),m=t*4*Math.cos(N(n)),u=t*4*Math.sin(N(n)),d=s*3*Math.cos(N(l)),$=s*3*Math.sin(N(l)),b=o*3*Math.cos(N(i)),_=o*3*Math.sin(N(i)),M=m+d+b,h=u+$+_,v=Math.hypot(M,h),g=v>1e-4?(J(Math.atan2(h,M))+360)%360:0;return{formula:"R⃗ = k₁A⃗ + k₂B⃗ + k₃C⃗   |   |R⃗| = √(Rₓ² + R_y²)   (|A⃗|=4, |B⃗|=3, |C⃗|=3 br)",steps:[{label:"Yatay Bileşen Toplamı (Rₓ)",math:`Rₓ = ${a(m,2)} + (${a(d,2)}) + (${a(b,2)}) = ${a(M,2)} br`},{label:"Düşey Bileşen Toplamı (R_y)",math:`R_y = ${a(u,2)} + (${a($,2)}) + (${a(_,2)}) = ${a(h,2)} br`},{label:"Bileşke Büyüklük ve Yön",math:`|R⃗| = √(${a(M,2)}² + ${a(h,2)}²) = ${a(v,2)} br   (θ = ${v>.01?`${a(g,1)}°`:"—"})`}]}}if(c==="FİZ.9.3.5-zengin"){let t=e?.model==="fish",n=r(e,"curDepth",r(e,"depth",10)),s=r(e,"waterRho",1025),l=Na(e,n),o=Math.abs(l.effAcc)<.005?0:l.effAcc;return{formula:t?"P = P₀ + ρgh   |   P·V_kese = sabit   |   F_k = ρ · V_batan · g":"m_top = m_gövde + m_safra   |   F_k = ρ · V_batan · g",steps:[{label:"Mutlak Dış Basınç",math:`P = ${K.P_atm} + ${a(s,0)}·${a(K.g)}·${a(l.depthM,3)} ≈ ${a(l.pAbs/1e3,1)} kPa (${a(l.pAbs/K.P_atm)} atm)`},{label:"Kaldırma Kuvveti ve Ağırlık",math:`F_k = ${a(l.effBuoyant/1e3)} kN (V_batan = ${a(l.effVDisp,3)} m³)   |   G = ${a(l.weight/1e3)} kN`},{label:"Net Düşey İvme",math:l.onBottom?`N = G − F_k = ${a(l.normal/1e3)} kN   |   a = (F_k + N − G) / m_top = 0 m/s²`:`a = (F_k − G) / m_top = ${a(o)} m/s²`}]}}if(c==="FİZ.9.4.6-zengin"){let t=e?.mat||"eps",n=r(e,"insCm",6),s=e?.t>0&&Number.isFinite(e.tInDyn)?e.tInDyn:r(e,"tIn",22),l=r(e,"tOut",0),{mat:o,dIns:i,rIns:m,rTotal:u,uVal:d,flux:$,savingPct:b}=Pa(t,n,s,l);return{formula:"R_top = R_yüzey + Σ(d / k)   |   U = 1 / R_top   |   q = U · (T_iç − T_dış)",steps:[{label:`Yalıtım Direnci (${o.name})`,math:t==="none"?"d_yal = 0 m  ⇒  R_yal = 0.00 m²K/W":`R_yal = ${a(i,3)} / ${o.k} = ${a(m,2)} m²K/W   ⇒   R_top = ${a(u,2)} m²K/W`},{label:"Isı Geçirgenlik Katsayısı (U)",math:`U = 1 / ${a(u,2)} = ${a(d,2)} W/(m²·K)`},{label:"Isı Akısı ve Tasarruf",math:`|q| = ${a(d,2)} · |${a(s,0)} − (${a(l,0)})| = ${a(Math.abs($),1)} W/m²   (Tasarruf: %${a(b,0)})`}]}}if(c==="FİZ.11.1.2-zengin"){let t=la[e?.planet]||la.earth,n=r(e,"h",15),s=r(e,"vCart",6),l=Math.sqrt(2*n/t.g),o=t.g*l,i=Math.hypot(s,o),m=s*l;return{formula:"t = √(2h / g)   |   v_y = g·t   |   x = v_araba · t   |   v = √(v_araba² + v_y²)",steps:[{label:`Düşüş Süresi (${t.name}, g = ${t.g} m/s²)`,math:`t = √(2 · ${a(n,1)} / ${t.g}) = ${a(l,2)} s`},{label:"Yatay Menzil (Yer Gözlemcisi)",math:`x = ${a(s,1)} · ${a(l,2)} = ${a(m,2)} m`},{label:"Yere Çarpma Hızı",math:`v_y = ${a(o,2)} m/s   ⇒   v = √(${a(s,1)}² + ${a(o,2)}²) = ${a(i,2)} m/s`}]}}if(c==="FİZ.10.3.3-zengin"){let t={copper:{name:"Bakır (Cu)",alpha:.00393},aluminum:{name:"Alüminyum (Al)",alpha:.00429},tungsten:{name:"Tungsten (W)",alpha:.0045},nichrome:{name:"Nikrom",alpha:4e-4},carbon:{name:"Karbon (NTC)",alpha:-5e-4}},n=t[e?.mat]||t.copper,s=r(e,"r0",100),l=r(e,"tempC",80),o=l-20,i=Math.max(.1,s*(1+n.alpha*o)),m=(i-s)/s*100;return{formula:"R(T) = R₀ · [1 + α · (T − T₀)]   (T₀ = 20 °C)",steps:[{label:`Sıcaklık Farkı (${n.name})`,math:`ΔT = ${a(l,0)} − 20 = ${o>=0?"+":""}${a(o,0)} °C   |   α = ${n.alpha} °C⁻¹`},{label:"Güncel Direnç Değeri",math:`R(${a(l,0)} °C) = ${a(s,0)} · [1 + (${n.alpha})·(${a(o,0)})] = ${a(i,2)} Ω`},{label:"Bağıl Değişim",math:`ΔR / R₀ = ${m>=0?"+":""}${a(m,1)}%`}]}}if(c==="FİZ.10.3.4-zengin"){let t=r(e,"V",12),n=r(e,"r1",10),s=r(e,"r2",20),l=r(e,"r3",15),o=r(e,"rx",30),i=1/n,m=1/s,u=1/l,d=1/o,$=1/50,b=i+u+$,_=m+d+$,M=b*_-$*$,h=(t*i*_+t*m*$)/M,v=(b*t*m+$*t*i)/M,g=h-v,A=g*$,B=s*l/n,E=(t-h)*i+(t-v)*m;return{formula:"R₁ / R₃ = R₂ / Rₓ   ⇒   R_x,denge = (R₂ · R₃) / R₁   (R_G = 50 Ω)",steps:[{label:"Denge Direnci Koşulu",math:`R_x,denge = (${a(s,1)} · ${a(l,1)}) / ${a(n,1)} = ${a(B,2)} Ω   (Mevcut Rₓ = ${a(o,1)} Ω)`},{label:"Köprü Gerilim Farkı ve I_G",math:`V_AB = ${a(h,2)} − ${a(v,2)} = ${a(g,2)} V   ⇒   I_G = ${a(A*1e3,1)} mA`},{label:"Toplam Akım ve Eşdeğer Direnç",math:`I_top = ${a(E,2)} A   |   R_eş = ${a(t/Math.max(1e-6,E),2)} Ω`}]}}if(c==="FİZ.10.3.5-zengin"){let t=r(e,"emf",12),n=r(e,"rInt",2),s=r(e,"rLoad",2),l=r(e,"capAh",6),o=t/Math.max(.05,n+s),i=t-o*n,m=o*o*s,u=t*t/(4*n),d=s/(n+s)*100,$=l/Math.max(.01,o);return{formula:"I = ε / (r + R)   |   V_uç = ε − I·r   |   P_yük = I²·R   |   P_maks = ε² / (4r)",steps:[{label:"Devre Akımı ve Uç Gerilimi",math:`I = ${a(t,1)} / (${a(n,1)} + ${a(s,1)}) = ${a(o,2)} A   ⇒   V_uç = ${a(i,2)} V`},{label:"Yük Gücü ve Maksimum Güç",math:`P_yük = ${a(m,2)} W   (R = r iken P_maks = ${a(u,2)} W)`},{label:"Verim ve Batarya Süresi",math:`η = %${a(d,1)}   |   t = ${a(l,1)} / ${a(o,2)} = ${a($,2)} saat`}]}}if(c==="FİZ.10.4.6-zengin"){let t={nylon:{name:"Naylon",mu:55e-5},steel:{name:"Çelik",mu:85e-5},bronze:{name:"Bronz",mu:.0022},wound:{name:"Sarımlı Bas",mu:.0048}},n=t[e?.mat]||t.steel,s=r(e,"length",.65),l=r(e,"tension",80),o=Math.max(1,Math.round(r(e,"harmonic",1))),i=Math.sqrt(l/n.mu),m=2*s/o,u=o*i/(2*s);return{formula:"v = √(F / μ)   |   λ_n = 2L / n   |   f_n = n · v / (2L)",steps:[{label:`Dalga Hızı (${n.name}, μ = ${a(n.mu*1e3,2)} g/m)`,math:`v = √(${a(l,0)} / ${n.mu}) = ${a(i,1)} m/s`},{label:`${o}. Harmonik Dalga Boyu`,math:`λ_${o} = 2 · ${a(s,2)} / ${o} = ${a(m,3)} m`},{label:"Titreşim Frekansı",math:`f_${o} = ${o} · ${a(i,1)} / (2 · ${a(s,2)}) = ${a(u,1)} Hz`}]}}if(c==="FİZ.11.1.10-zengin"){let t=r(e,"radius",100),n=r(e,"angle",12),s=r(e,"muS",.5),l=r(e,"speedKmh",100),o=N(n),i=Math.sin(o),m=Math.cos(o),u=l/3.6,d=Math.sqrt(Math.max(0,K.g*t*Math.tan(o)))*3.6,$=i-s*m,b=$>0?Math.sqrt(K.g*t*$/(m+s*i))*3.6:0,_=Math.sqrt(K.g*t*(i+s*m)/Math.max(.05,m-s*i))*3.6,M=Math.max(.08,s*.72),h=u*u/(2*s*K.g),v=u*u/(2*M*K.g);return{formula:"v_maks = √[gR·(sinθ + μₛcosθ)/(cosθ − μₛsinθ)]   |   d_fren = v² / (2μg)",steps:[{label:"Sürtünmesiz İdeal Viraj Sürati",math:`v_ideal = √(${a(K.g,2)}·${a(t,0)}·tan${a(n,0)}°) = ${a(d,1)} km/sa`},{label:"Güvenli Sürat Aralığı",math:`${a(b,1)} km/sa ≤ v (${a(l,0)}) ≤ ${a(_,1)} km/sa`},{label:"ABS ve Kilitli Fren Mesafesi",math:`d_ABS = ${a(h,1)} m (μₛ=${a(s,2)})  |  d_kilitli = ${a(v,1)} m (μₖ=${a(M,2)})  ⇒  Δd = ${a(v-h,1)} m`}]}}if(c==="FİZ.11.2.4-zengin"){let t=e?.mat||"ferro",n=r(e,"bExt",40),s=r(e,"tempC",30),l=s+273.15,o=1,i=0,m="Diyamanyetik";if(t==="dia")o=.99983,i=-.22*(n/100),m="Diyamanyetik (χ ≈ −1.66×10⁻⁴)";else if(t==="para"){let u=298.15/l;o=1+22e-6*u,i=.36*(n/100)*u,m="Paramanyetik (Curie yasası: χ ∝ 1/T)"}else{let u=t==="nickel"?358:770,d=u+273.15;if(s<u){let $=Math.min(1,Math.sqrt(Math.max(0,1-l/d))/Math.sqrt(1-298.15/d)),b=Math.tanh(n/18);i=$*b,o=1+(t==="nickel"?480:1200)*$/(1+n/24),m=`Ferromanyetik (T < T_C = ${u} °C)`}else{let $=65/(s-u+65);i=.16*(n/100)*$,o=1+.003*$,m=`Paramanyetik Faz (T ≥ T_C = ${u} °C)`}}return{formula:"B_iç = μᵣ · B₀   |   μᵣ = 1 + χ   |   Ferromanyetik → Paramanyetik (T ≥ T_C)",steps:[{label:"Manyetik Faz ve Sıcaklık",math:`${m}   |   T = ${a(s,0)} °C (${a(l,1)} K)`},{label:"Bağıl Geçirgenlik (μᵣ)",math:`μᵣ = ${o>=10?a(o,1):a(o,5)}   |   Dış alan B₀ = ${a(n,0)} mT`},{label:"Normalize Mıknatıslanma",math:`M_bağıl = ${i>=0?"+":""}${a(i,3)}`}]}}if(c==="FİZ.11.3.5-zengin"){let t={water:{name:"Saf Su",n:1.33},sugar20:{name:"Şeker (%20)",n:1.36},sugar50:{name:"Şeker (%50)",n:1.42},glass:{name:"Crown Cam",n:1.52},flint:{name:"Flint Cam",n:1.65},diamond:{name:"Elmas",n:2.42}},n=t[e?.medium]||t.glass,s=r(e,"incDeg",45),l=r(e,"thickCm",6),o=N(s),i=Math.asin(Math.max(-1,Math.min(1,Math.sin(o)/n.n))),m=J(i),u=l*(Math.sin(o-i)/Math.max(.05,Math.cos(i))),d=l/Math.max(.05,Math.cos(i));return{formula:"n₁·sin i = n₂·sin r   |   Δx = d · sin(i − r) / cos r",steps:[{label:`Snell Yasası (${n.name}, n = ${n.n})`,math:`sin r = sin(${a(s,0)}°) / ${n.n}  ⇒  r = ${a(m,2)}°`},{label:"Yanal Kayma Miktarı (Δx)",math:`Δx = ${a(l,1)} · sin(${a(s-m,2)}°) / cos(${a(m,2)}°) = ${a(u,2)} cm`},{label:"Ortam İçi Yol ve Işık Hızı",math:`L_yol = ${a(d,2)} cm   |   v = c / n = ${a(3/n.n,2)}×10⁸ m/s`}]}}if(c==="FİZ.11.3.10-zengin"){let t=(e?.inst||"telescope")==="telescope",n=r(e,"f1",60),s=r(e,"f2",5),l=r(e,"tube",16),o=t?n:n/20,i=t?o/s:l/o*(25/s),m=t?o+s:o+l+s;return{formula:t?"|M| = f_obj / f_ok   |   L = f_obj + f_ok   (Kepler Teleskobu)":"|M| = (L_tüp / f_obj) · (25 / f_ok)   |   L = f_obj + L_tüp + f_ok",steps:t?[{label:"Açısal Büyütme",math:`|M| = ${a(o,1)} / ${a(s,1)} = ${a(i,1)}×`},{label:"Afokal Tüp Uzunluğu",math:`L = ${a(o,1)} + ${a(s,1)} = ${a(m,1)} cm`}]:[{label:"Objektif ve Oküler Büyütmesi",math:`M_obj = ${a(l,1)} / ${a(o,2)} = ${a(l/o,1)}×   |   M_ok = 25 / ${a(s,1)} = ${a(25/s,1)}×`},{label:"Toplam Büyütme ve Sistem Boyu",math:`|M| = ${a(i,1)}×   |   L = ${a(m,1)} cm`}]}}if(c==="FİZ.12.1.3-zengin"){let n=r(e,"mGram",20)/1e3,s=r(e,"mBlock",2),l=r(e,"v0",260),o=r(e,"length",1.5),i=n*l/(n+s),m=.5*n*l*l,u=.5*(n+s)*i*i,d=i*i/(2*K.g),$=s/(n+s)*100,b=J(Math.acos(Math.max(-1,Math.min(1,1-d/o))));return{formula:"m·v₀ = (m + M)·v_ort   |   ½(m + M)v_ort² = (m + M)gh   |   cos θ = 1 − h / L",steps:[{label:"Momentum Korunumu (Esnek Olmayan)",math:`v_ort = (${a(n,3)} · ${a(l,0)}) / (${a(n+s,3)}) = ${a(i,2)} m/s`},{label:"Yükselme ve Sapma Açısı",math:`h = ${a(i,2)}² / (2·${a(K.g,2)}) = ${a(d*100,1)} cm   ⇒   θ_maks = ${a(b,1)}°`},{label:"Isıya Dönüşen Kinetik Enerji",math:`E_k0 = ${a(m,1)} J → E_k1 = ${a(u,1)} J   (Kayıp: %${a($,1)})`}]}}if(c==="FİZ.12.2.2-zengin"){let t=e?.config||"series",n=r(e,"k1",120),s=r(e,"k2",240),l=r(e,"k3",180),o=r(e,"mass",3),i=o*K.g,m=t==="parallel"?n+s:t==="mixed"?(n+s)*l/(n+s+l):n*s/(n+s),u=i/m,d=.5*m*u*u;return{formula:t==="parallel"?"k_eş = k₁ + k₂   |   F = k_eş · x   |   E_p = ½ k_eş x²":t==="mixed"?"1/k_eş = 1/(k₁ + k₂) + 1/k₃   |   F = k_eş · x   |   E_p = ½ k_eş x²":"k_eş = (k₁ · k₂) / (k₁ + k₂)   |   F = k_eş · x   |   E_p = ½ k_eş x²",steps:[{label:"Eşdeğer Yay Sabiti (k_eş)",math:t==="parallel"?`k_eş = ${a(n,0)} + ${a(s,0)} = ${a(m,1)} N/m`:t==="mixed"?`k₁₂ = ${a(n+s,0)} N/m  ⇒  k_eş = ${a(m,1)} N/m`:`k_eş = (${a(n,0)}·${a(s,0)}) / (${a(n+s,0)}) = ${a(m,1)} N/m`},{label:"Denge Uzaması (Hooke Yasası)",math:`x = (${a(o,1)}·${a(K.g,2)}) / ${a(m,1)} = ${a(u*100,1)} cm`},{label:"Depolanan Esneklik Enerjisi",math:`E_p = ½ · ${a(m,1)} · ${a(u,3)}² = ${a(d,2)} J`}]}}if(c==="FİZ.12.2.6-zengin"){let t={city:{name:"Şehir İçi",evAux:5,rw:.72,iceIdle:16,iceDrive:8,w100:10.5},mixed:{name:"Karma",evAux:4,rw:.44,iceIdle:9,iceDrive:7,w100:12.5},highway:{name:"Otoyol",evAux:3,rw:.14,iceIdle:3,iceDrive:7,w100:16}},n=t[e?.driveMode]||t.mixed,s=r(e,"energyIn",50),l=r(e,"regenPct",18),o=Math.round(18*n.rw),i=Math.max(0,Math.min(o,l*n.rw*.55)),m=Math.max(62,Math.min(92,100-(19+n.evAux+(o-i)))),u=100-(60+n.iceIdle+n.iceDrive+2),d=s*(m/100),$=s*(u/100);return{formula:"η = (E_faydalı / E_giriş) · 100   |   Menzil = (E_faydalı / Tüketim) · 100",steps:[{label:`Net Verim (${n.name})`,math:`Elektrikli: %${a(m,1)} (+%${a(i,1)} rejenerasyon)   |   Benzinli: %${a(u,0)}`},{label:"Tekerleğe Aktarılan Enerji",math:`EV: ${a(d,1)} kWh   |   Benzinli: ${a($,1)} kWh   (Giriş: ${a(s,0)} kWh)`},{label:"Tahmini Menzil Karşılaştırması",math:`EV: ${a(d/n.w100*100,0)} km   vs   Benzinli: ${a($/n.w100*100,0)} km (${a(m/u,1)}×)`}]}}if(c==="FİZ.12.3.5-zengin"){let t=r(e,"i0",100),n=e?.useMid==="on",s=r(e,"ang2",45),l=r(e,"ang3",90),o=.5*t,i=n?o*Math.pow(Math.cos(N(s)),2):o,m=n?l-s:l,u=i*Math.pow(Math.cos(N(m)),2);return{formula:"I₁ = I₀ / 2   |   I = I_önceki · cos²θ   (Malus Yasası)",steps:[{label:"1. Polarizör (Doğal Işık)",math:`I₁ = ${a(t,0)} / 2 = ${a(o,1)} W/m²`},{label:n?"2. Ara Polarizör (θ₂)":"Ara Polarizör Kapalı",math:n?`I₂ = ${a(o,1)} · cos²(${a(s,0)}°) = ${a(i,1)} W/m²`:`Doğrudan analizöre ulaşır: I = ${a(o,1)} W/m²`},{label:"Analizör Çıkış Şiddeti (I₃)",math:`I₃ = ${a(i,1)} · cos²(${a(m,0)}°) = ${a(u,1)} W/m²   (Geçirgenlik: %${a(t>0?u/t*100:0,1)})`}]}}if(c==="FİZ.12.4.4-zengin"){let t=r(e,"vbb",2.2),n=r(e,"vcc",9),s=r(e,"rbKohm",20),l=r(e,"rcOhm",300),o=r(e,"beta",100),i=Math.max(0,(n-.2)/l),m=0,u=0,d=n,$="Kesim (OFF)";t>.7&&(m=(t-.7)/(s*1e3),o*m<i?(u=o*m,d=n-u*l,$="Aktif (Yükselteç)"):(u=i,d=.2,$="Doyum (ON)"));let b=u*u*l*1e3;return{formula:"I_B = (V_BB − 0.7) / R_B   |   I_C = β · I_B ≤ (V_CC − 0.2) / R_C   |   V_CE = V_CC − I_C·R_C",steps:[{label:`Çalışma Bölgesi: ${$}`,math:t>.7?`I_B = (${a(t,2)} − 0.7) / ${a(s,0)} kΩ = ${a(m*1e6,1)} µA`:`V_BB = ${a(t,2)} V ≤ 0.7 V  ⇒  I_B = 0 µA`},{label:"Kollektör Akımı ve Doyum Sınırı",math:`I_C = ${a(u*1e3,2)} mA   (I_C,doy = ${a(i*1e3,2)} mA, β = ${a(o,0)}×)`},{label:"Çıkış Gerilimi ve Yük Gücü",math:`V_CE = ${a(d,2)} V   |   P_yük = I_C² · R_C = ${a(b,1)} mW`}]}}let D=Array.isArray(y?.metrics)?y.metrics:[],Y=(f?.controls||[]).filter(t=>ua(t,e)).slice(0,3).map(t=>`${t.label} = ${Ra(t,e)}`).join(", "),P=D.slice(0,3).map(t=>`${t.label} = ${t.value}${t.unit?` ${t.unit}`:""}`).join("  |  "),S=[];return Y&&S.push({label:"Giriş Değişkenleri",math:Y}),P&&S.push({label:"Canlı Ölçüm Eşleştirmesi",math:P}),!S.length&&f?.outcome&&S.push({label:"Kazanım Bağlamı",math:f.outcome}),{formula:f?.formula||`${f?.theme||"Fizik Modeli"} — Canlı Parametre ↔ Çıktı İlişkisi`,steps:S}}function le({getActiveSim:f,getSimState:e,onAnnounce:y}={}){let c=null,z=!1,x="";function p(){return wa(),c||(c=document.createElement("aside"),c.id="tf7FormulaSolver",c.setAttribute("role","region"),c.setAttribute("aria-label","Canlı Adım Adım Formül Çözücü"),c.innerHTML=`
      <div class="tf7-fs-head">
        <div class="tf7-fs-head-left">
          <div class="tf7-fs-kicker">
            <span class="tf7-fs-code" hidden></span>
            <span>CANLI FORMÜL ÇÖZÜCÜ</span>
          </div>
          <div class="tf7-fs-title"></div>
        </div>
        <button type="button" class="tf7-fs-close" data-fs-close="1" aria-label="Formül çözücüyü kapat">Kapat</button>
      </div>
      <div class="tf7-fs-body"></div>
    `,c.querySelector("[data-fs-close]").addEventListener("click",P),document.body.appendChild(c),window.addEventListener("keydown",n=>{n.key==="Escape"&&z&&P()}),c)}function D(n){n!==x&&(x=n,c.querySelector(".tf7-fs-body").innerHTML=n)}function H(n){if(!z||!c)return;let s=f?.(),l=e?.(),o=c.querySelector(".tf7-fs-code"),i=c.querySelector(".tf7-fs-title"),m=s&&l?s.code||"FİZ":"",u=s&&l?s.title||"Deney":"Aktif deney seçilmedi";if(o.textContent!==m&&(o.textContent=m),o.hidden=!m,i.dataset.rawTitle!==u&&(i.dataset.rawTitle=u,i.innerHTML=Z(u)),i.title=u,!s||!l){D('<div class="tf7-fs-empty">Adım adım sayısal çözümü görmek için bir simülasyon açın.</div>');return}let d=n;if(d===void 0)try{d=s.measure?.(l)}catch{d=null}let $=(s.controls||[]).filter(g=>ua(g,l)),b=$.length?$.map(g=>`
          <span class="tf7-fs-chip">
            <span class="tf7-fs-chip-k">${Z(g.label)}:</span>
            <span class="tf7-fs-chip-v">${Z(Ra(g,l))}</span>
          </span>
        `).join(""):'<div class="tf7-fs-empty">Bu deneyde ayarlanabilir parametre bulunmuyor.</div>',_=Wa(s,l,d),M=(_.steps||[]).map(g=>`
      <div class="tf7-fs-step-line">
        <span class="tf7-fs-step-label">${Z(g.label)}</span>
        <span class="tf7-fs-step-math">${ca(g.math)}</span>
      </div>
    `).join(""),h=Array.isArray(d?.metrics)?d.metrics:[],v=h.length?h.slice(0,6).map(g=>`
          <div class="tf7-fs-res-badge">
            <span class="tf7-fs-res-label" title="${Q(g.label)}">${Z(g.label)}</span>
            <span class="tf7-fs-res-val">${Z(String(g.value??"—"))}${g.unit?` ${Z(g.unit)}`:""}</span>
          </div>
        `).join(""):'<div class="tf7-fs-empty">Ölçüm çıktısı bulunamadı.</div>';D(`
        <section class="tf7-fs-sec">
          <div class="tf7-fs-sec-head"><span class="tf7-fs-step-num">1</span> Verilenler</div>
          <div class="tf7-fs-givens">${b}</div>
        </section>

        <section class="tf7-fs-sec">
          <div class="tf7-fs-sec-head"><span class="tf7-fs-step-num">2</span> Bağıntı ve Ara İşlemler</div>
          <div class="tf7-fs-formula-box">${ca(_.formula||"")}</div>
          ${_.note?`<div class="tf7-fs-note">${Z(_.note)}</div>`:""}
          <div class="tf7-fs-steps">${M}</div>
        </section>

        <section class="tf7-fs-sec">
          <div class="tf7-fs-sec-head"><span class="tf7-fs-step-num">3</span> Sonuç</div>
          <div class="tf7-fs-results">${v}</div>
        </section>
    `)}function Y(){let n=p();z=!0,n.classList.add("is-open"),H(),y?.("Canlı formül çözücü açıldı.")}function P(){z=!1,c&&c.classList.remove("is-open"),y?.("Canlı formül çözücü kapatıldı.")}function S(){z?P():Y()}function t(){return z}return{open:Y,close:P,toggle:S,refresh:H,isOpen:t}}function Ua(f){if(!f)return"";if(f.mode==="linear"&&Number.isFinite(f.m)&&Number.isFinite(f.b)){let e=f.b>=0?"+":"−";return`y = ${a(f.m,3)}·x ${e} ${a(Math.abs(f.b),3)}`}if(f.mode==="quadratic"&&Number.isFinite(f.a)&&Number.isFinite(f.b)&&Number.isFinite(f.c)){let e=f.b>=0?"+":"−",y=f.c>=0?"+":"−";return`y = ${a(f.a,3)}·x² ${e} ${a(Math.abs(f.b),3)}·x ${y} ${a(Math.abs(f.c),3)}`}if(f.mode==="inverse"&&Number.isFinite(f.a)&&Number.isFinite(f.b)){let e=f.b>=0?"+":"−";return`y = ${a(f.a,3)} / x ${e} ${a(Math.abs(f.b),3)}`}return f.mode==="exponential"&&Number.isFinite(f.a)&&Number.isFinite(f.b)?`y = ${a(f.a,3)}·e^(${a(f.b,3)}·x)`:f.patternName||f.label||"Eğri Uydurma"}function Ja(f,e,y){if(typeof f!="function"||!Array.isArray(e)||e.length<2)return null;let c=e.map(z=>({x:z.x,y:z.y})).filter(z=>Number.isFinite(z.x)&&Number.isFinite(z.y));if(c.length<2)return null;try{return f(c,y)}catch{return null}}function Da(f,e){let y=f.max-f.min,c=f.step>0?f.step:y/(e-1),z=Math.floor(y/c+1e-9),x=Math.min(e,z+1);return Array.from({length:x},(p,D)=>{let H=Math.round(z*D/Math.max(1,x-1));return Number((f.min+H*c).toPrecision(14))})}function da(f,e){return f?.metrics?.find(y=>y.label===e.label&&(y.unit||"")===e.unit)}function re({getActiveSim:f,getSimState:e,computeCurveFit:y,onPushRows:c,onAnnounce:z}={}){let x=null,p="",D=0,H=7,Y="auto",P=[],S=null,t=null,n=null;function s(){return wa(),x||(x=document.createElement("div"),x.id="paramSweepModal",x.className="tf7-cm-backdrop",x.setAttribute("role","dialog"),x.setAttribute("aria-modal","true"),x.setAttribute("aria-label","Otomatik Parametre Süpürücü"),x.addEventListener("click",h=>{h.target===x&&M()}),document.body.appendChild(x),t=h=>{if(!(!x||x.style.display!=="flex")){if(h.key==="Escape"){h.preventDefault(),h.stopPropagation(),M();return}Ea(h,x)}},window.addEventListener("keydown",t,!0),x)}function l(h,v){let g=null;try{g=typeof h.measure=="function"?h.measure(v):null}catch{g=null}let A=fa(h,v),B=Array.isArray(A?.metrics)&&A.metrics.length?A.metrics:Array.isArray(g?.metrics)?g.metrics:[],E=[];return B.forEach((I,R)=>{let k={idx:R,label:I.label,unit:I.unit||""},w=ra(I?.value),W=ra(da(g,k)?.value);(Number.isFinite(w)||Number.isFinite(W))&&E.push(k)}),E}function o(h,v){return(h?.controls||[]).filter(g=>Ha(g)&&ua(g,v))}function i(h,v,g,A){if(!h)return;let B=h.getBoundingClientRect(),E=Math.max(260,Math.round(B.width||460)),I=Math.max(220,Math.round(B.height||270)),R=Math.min(window.devicePixelRatio||1,2);h.width=Math.round(E*R),h.height=Math.round(I*R);let k=h.getContext("2d");if(!k)return;k.setTransform(R,0,0,R,0,0);let w=window.getComputedStyle(document.documentElement),W=w.getPropertyValue("--tf7-panel").trim()||"#F3F1EB",U=w.getPropertyValue("--tf7-seam").trim()||"#CFCAC0",ea=w.getPropertyValue("--tf7-ink").trim()||"#15171A",oa=w.getPropertyValue("--tf7-mut").trim()||"#50565E",ta=w.getPropertyValue("--tf7-orange").trim()||"#0F6B63";if(k.fillStyle=W,k.fillRect(0,0,E,I),!v.length){k.fillStyle=oa,k.font="600 12.5px Archivo, system-ui, sans-serif",k.textAlign="center",k.textBaseline="middle",k.fillText('Grafiği çizmek için "Süpürmeyi Çalıştır" düğmesine basın.',E/2,I/2);return}let C={left:56,right:20,top:20,bottom:42},F=Math.max(40,E-C.left-C.right),L=Math.max(40,I-C.top-C.bottom),j=Math.min(...v.map(T=>T.x)),na=Math.max(...v.map(T=>T.x)),G=Math.min(...v.map(T=>T.y)),X=Math.max(...v.map(T=>T.y));if(Math.abs(na-j)<1e-9&&(j-=1,na+=1),Math.abs(X-G)<1e-9){let T=Math.abs(G)>1e-4?Math.abs(G)*.15:1;G-=T,X+=T}else{let T=(X-G)*.1;G-=T,X+=T}let ia=T=>C.left+(T-j)/(na-j)*F,ma=T=>C.top+L-(T-G)/(X-G)*L;k.strokeStyle=U,k.lineWidth=1,k.font='600 10.5px "Space Mono", ui-monospace, monospace',k.fillStyle=oa;let ha=4;for(let T=0;T<=ha;T++){let q=T/ha,V=G+(X-G)*q,O=ma(V);k.beginPath(),k.moveTo(C.left,O),k.lineTo(C.left+F,O),k.stroke(),k.textAlign="right",k.textBaseline="middle",k.fillText(a(V,2),C.left-7,O);let sa=j+(na-j)*q,aa=ia(sa);k.beginPath(),k.moveTo(aa,C.top),k.lineTo(aa,C.top+L),k.stroke(),k.textAlign="center",k.textBaseline="top",k.fillText(a(sa,2),aa,C.top+L+7)}if(k.strokeStyle=ea,k.lineWidth=1.4,k.beginPath(),k.moveTo(C.left,C.top),k.lineTo(C.left,C.top+L),k.lineTo(C.left+F,C.top+L),k.stroke(),A&&typeof A.predict=="function"){k.save(),k.strokeStyle=ta,k.lineWidth=2.2,k.beginPath();let T=!1,q=90;for(let V=0;V<=q;V++){let O=j+(na-j)*V/q,sa=A.predict(O);if(!Number.isFinite(sa)){T=!1;continue}let aa=ia(O),ka=Math.max(C.top-10,Math.min(C.top+L+10,ma(sa)));T?k.lineTo(aa,ka):(k.moveTo(aa,ka),T=!0)}k.stroke(),k.restore()}else v.length>=2&&(k.save(),k.strokeStyle=ta,k.globalAlpha=.55,k.lineWidth=1.6,k.setLineDash([4,3]),k.beginPath(),v.forEach((T,q)=>{let V=ia(T.x),O=ma(T.y);q===0?k.moveTo(V,O):k.lineTo(V,O)}),k.stroke(),k.restore());for(let T of v){let q=ia(T.x),V=ma(T.y);k.beginPath(),k.arc(q,V,4.5,0,Math.PI*2),k.fillStyle=ea,k.fill(),k.lineWidth=2,k.strokeStyle=ta,k.stroke()}k.fillStyle=ea,k.font="700 11.5px Archivo, system-ui, sans-serif",k.textAlign="center",k.textBaseline="bottom";let Za=g?`${g.xLabel}${g.xUnit?` (${g.xUnit})`:""}`:"Parametre";pa(k,Za,C.left+F/2,I-4,F),k.save(),k.translate(13,C.top+L/2),k.rotate(-Math.PI/2),k.textAlign="center",k.textBaseline="top";let La=g?`${g.yLabel}${g.yUnit?` (${g.yUnit})`:""}`:"Çıktı";pa(k,La,0,0,L),k.restore()}function m(){let h=f?.(),v=e?.();if(!h||!v)return;let g=o(h,v),A=g.find(k=>k.id===p)||g[0],B=l(h,v),E=B.find(k=>k.idx===D)||B[0];if(!A||!E){P=[],S=null,z?.("Bu deneyde parametre süpürmesi için uygun sayısal kontrol ve çıktı bulunamadı."),$();return}p=A.id,D=E.idx;let I=Da(A,H),R=[];for(let k of I){let w=fa(h,v,A.id,k),W=da(w,E),U=ra(W?.value);Number.isFinite(U)&&R.push({x:k,y:U,xFormatted:a(k,3),yFormatted:a(U,3),xLabel:A.label,xUnit:A.unit||"",yLabel:E.label,yUnit:E.unit||"",controlId:A.id,metricLabel:E.label,measure:w})}P=R,S={simCode:h.code||"FİZ",simTitle:h.title||"",controlId:A.id,xLabel:A.label,xUnit:A.unit||"",yLabel:E.label,yUnit:E.unit||"",attemptedCount:I.length},z?.(`Parametre süpürmesi tamamlandı: ${R.length} veri noktası üretildi.`),$()}function u(){if(!P.length||!S)return;let h=k=>`"${String(k??"").replace(/"/g,'""')}"`,v=`${S.xLabel}${S.xUnit?` (${S.xUnit})`:""}`,g=`${S.yLabel}${S.yUnit?` (${S.yUnit})`:""}`,A=[[h("#"),h(v),h(g)].join(","),...P.map((k,w)=>[w+1,h(k.x),h(k.y)].join(","))],B=new Blob(["\uFEFF"+A.join(`\r
`)],{type:"text/csv;charset=utf-8;"}),E=URL.createObjectURL(B),I=document.createElement("a"),R=String(S.simCode).replace(/[^a-zA-Z0-9._-]/g,"_");I.href=E,I.download=`${R}_supurme_${S.controlId}.csv`,I.click(),setTimeout(()=>URL.revokeObjectURL(E),1500),z?.("Parametre süpürme verileri CSV olarak indirildi.")}function d(){P.length&&(c?.(P.map(h=>({...h}))),z?.(`${P.length} süpürme verisi deney tablosuna aktarıldı.`))}function $(){let h=s(),v=f?.(),g=e?.(),A=v&&g?o(v,g):[],B=v&&g?l(v,g):[];A.length&&!A.some(F=>F.id===p)&&(p=A[0].id),B.length&&!B.some(F=>F.idx===D)&&(D=B[0].idx);let E=A.length>0&&B.length>0,I=Ja(y,P,Y),R=A.length?A.map(F=>`
          <option value="${Q(F.id)}"${F.id===p?" selected":""}>
            ${Q(F.label)} (${a(F.min)} → ${a(F.max)}${F.unit?` ${Q(F.unit)}`:""})
          </option>
        `).join(""):'<option value="">Sayısal parametre yok</option>',k=B.length?B.map(F=>`
          <option value="${F.idx}"${F.idx===D?" selected":""}>
            ${Q(F.label)}${F.unit?` (${Q(F.unit)})`:""}
          </option>
        `).join(""):'<option value="">Sayısal çıktı yok</option>',w=[5,7,10].map(F=>`
      <button type="button" class="tf7-ps-seg-btn${H===F?" active":""}" data-ps-steps="${F}">${F}</button>
    `).join(""),W=S?`${S.xLabel}${S.xUnit?` (${S.xUnit})`:""}`:"Parametre",U=S?`${S.yLabel}${S.yUnit?` (${S.yUnit})`:""}`:"Çıktı",ea=P.length?`
        <table class="tf7-ps-table">
          <thead>
            <tr>
              <th>#</th>
              <th>${Z(W)}</th>
              <th>${Z(U)}</th>
            </tr>
          </thead>
          <tbody>
            ${P.map((F,L)=>`
              <tr>
                <td class="idx">${L+1}</td>
                <td class="mono">${Z(F.xFormatted)}</td>
                <td class="mono">${Z(F.yFormatted)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `:`<div class="tf7-ps-empty">${E?"Parametre, çıktı ve adım sayısını seçin. Her deneme başlangıçtan bir simülasyon saniyesi boyunca veya deney bitene kadar çalışır.":"Bu simülasyonda otomatik süpürme için uygun sayısal kontrol veya çıktı bulunmuyor."}</div>`,oa=I?`
        <div class="tf7-ps-fit-bar">
          <span class="tf7-ps-fit-eq">${ca(Ua(I))}</span>
          <span class="tf7-ps-fit-r2">R<sup>2</sup> = ${Number.isFinite(I.r2)?I.r2.toFixed(4):"—"}</span>
        </div>
      `:P.length?'<div class="tf7-ps-fit-bar"><span class="tf7-ps-status">Ölçülen çıktı sabit veya eğri uydurma için yetersiz değişim gösteriyor.</span></div>':"",ta=typeof y=="function"?["auto","linear","quadratic"].map(F=>`<button type="button" class="tf7-ps-fit-pill${Y===F?" active":""}" data-ps-fit="${F}">${F==="auto"?"Oto":F==="linear"?"Doğrusal":"Karesel"}</button>`).join(""):"";h.innerHTML=`
      <div class="tf7-cm-dialog tf7-ps-dialog">
        <div class="tf7-cm-header">
          <div>
            <div class="tf7-cm-title">Otomatik Parametre Süpürücü</div>
            <div class="tf7-cm-sub">${Q(v?`${v.code} · ${v.title}`:"Aktif deney yok")}</div>
          </div>
          <button type="button" id="btnCloseParamSweep" class="tf7-cm-close">Kapat</button>
        </div>

        <div class="tf7-ps-toolbar">
          <label class="tf7-ps-field">
            <span class="tf7-ps-label">Değiştirilecek Parametre</span>
            <select id="psParamSelect" class="tf7-ps-select" ${A.length?"":"disabled"}>
              ${R}
            </select>
          </label>
          <label class="tf7-ps-field">
            <span class="tf7-ps-label">Ölçülecek Çıktı</span>
            <select id="psMetricSelect" class="tf7-ps-select" ${B.length?"":"disabled"}>
              ${k}
            </select>
          </label>
          <div class="tf7-ps-field tf7-ps-steps-field">
            <span class="tf7-ps-label">Adım Sayısı</span>
            <div class="tf7-ps-seg">${w}</div>
          </div>
          <button type="button" id="btnRunParamSweep" class="tf7-ps-run-btn" ${E?"":"disabled"}>
            Süpürmeyi Çalıştır
          </button>
        </div>

        <div class="tf7-ps-content">
          <div class="tf7-ps-card">
            <div class="tf7-ps-card-head">
              <span>Veri Tablosu</span>
              <span style="font-family:var(--tf7-mono,monospace);">${P.length} nokta</span>
            </div>
            <div class="tf7-ps-table-wrap">${ea}</div>
          </div>

          <div class="tf7-ps-card">
            <div class="tf7-ps-card-head">
              <span>2B Grafik & Eğri Uydurma</span>
              <div class="tf7-ps-fit-mode">${ta}</div>
            </div>
            <div class="tf7-ps-chart-wrap">
              <canvas id="psSweepCanvas" class="tf7-ps-canvas"></canvas>
              ${oa}
            </div>
          </div>
        </div>

        <div class="tf7-ps-footer">
          <span class="tf7-ps-status">
            ${S?`${S.attemptedCount} geçerli ayardan ${P.length} sayısal ölçüm alındı.`:""}
          </span>
          <div class="tf7-ps-actions">
            <button type="button" id="btnSweepCsv" class="tf7-ps-btn" ${P.length?"":"disabled"}>CSV İndir</button>
            <button type="button" id="btnSweepPush" class="tf7-ps-btn tf7-ps-btn-accent" ${P.length?"":"disabled"}>Deney Tablosuna Aktar</button>
          </div>
        </div>
      </div>
    `,h.querySelector("#btnCloseParamSweep")?.addEventListener("click",M),h.querySelector("#psParamSelect")?.addEventListener("change",F=>{p=F.target.value}),h.querySelector("#psMetricSelect")?.addEventListener("change",F=>{D=Number(F.target.value)}),h.querySelectorAll("[data-ps-steps]").forEach(F=>{F.addEventListener("click",()=>{H=Number(F.getAttribute("data-ps-steps"))||7,$()})}),h.querySelectorAll("[data-ps-fit]").forEach(F=>{F.addEventListener("click",()=>{Y=F.getAttribute("data-ps-fit")||"auto",$()})}),h.querySelector("#btnRunParamSweep")?.addEventListener("click",m),h.querySelector("#btnSweepCsv")?.addEventListener("click",u),h.querySelector("#btnSweepPush")?.addEventListener("click",d);let C=h.querySelector("#psSweepCanvas");requestAnimationFrame(()=>i(C,P,S,I))}function b(h,v,g,A){if(!g||!A.length)return 0;let B=Da(g,2),E=fa(h,v,g.id,B[0]),I=fa(h,v,g.id,B.at(-1));for(let R of A){let k=ra(da(E,R)?.value),w=ra(da(I,R)?.value);if(Number.isFinite(k)&&Number.isFinite(w)&&Math.abs(w-k)>1e-6)return R.idx}return A[0].idx}function _(){let h=s();h.style.display!=="flex"&&(n=za());let v=f?.(),g=e?.();if(!S||!v||S.simCode!==v.code){P=[],S=null;let A=v&&g?o(v,g):[],B=v&&g?l(v,g):[];p=A[0]?.id||"",D=A[0]?b(v,g,A[0],B):B[0]?.idx??0}h.style.display="flex",$(),Sa(h,h.querySelector("#btnCloseParamSweep")),z?.("Otomatik parametre süpürücü açıldı.")}function M(){let h=!!(x&&x.style.display==="flex");x&&(x.style.display="none"),h&&Ta(n),n=null}return{open:_,close:M}}export{Wa as buildPhysicsSolution,le as createFormulaSolverPanel,re as createParamSweepModal,Da as generateSweepValues};
