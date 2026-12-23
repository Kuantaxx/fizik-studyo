var Z=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;function ye(e,t,s,i){let o=!!t.capabilities?.isWebGL2,u=o&&e.HalfFloatType?e.HalfFloatType:e.UnsignedByteType,l=o?Math.min(4,t.capabilities?.maxSamples||4):0,h=1280,p=720,x=1,b=!0,d=(n,y,m=0)=>new e.WebGLRenderTarget(Math.max(2,Math.floor(n)),Math.max(2,Math.floor(y)),{type:u,minFilter:e.LinearFilter,magFilter:e.LinearFilter,format:e.RGBAFormat,depthBuffer:m>0||n===Math.floor(h*x),stencilBuffer:!1,samples:m}),S=d(h,p,l),B=d(h*.5,p*.5,0),A=d(h*.25,p*.25,0),L=d(h*.25,p*.25,0),z=new e.PlaneGeometry(2,2),G=new e.OrthographicCamera(-1,1,1,-1,0,1),C={tDiffuse:{value:null},uThreshold:{value:1.05}},q=new e.ShaderMaterial({uniforms:C,vertexShader:Z,fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform float uThreshold;
      varying vec2 vUv;
      vec3 safeHdr(vec3 c) {
        return vec3(
          (c.r >= 0.0 && c.r < 65000.0) ? c.r : 0.0,
          (c.g >= 0.0 && c.g < 65000.0) ? c.g : 0.0,
          (c.b >= 0.0 && c.b < 65000.0) ? c.b : 0.0
        );
      }
      void main() {
        vec3 c = min(safeHdr(texture2D(tDiffuse, vUv).rgb), vec3(12.0));
        float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float soft = smoothstep(uThreshold, uThreshold + 0.45, luma);
        gl_FragColor = vec4(c * soft, 1.0);
      }
    `,depthTest:!1,depthWrite:!1}),I=new e.Scene;I.add(new e.Mesh(z,q));let N={tDiffuse:{value:null},uDir:{value:new e.Vector2(1/320,0)}},R=new e.ShaderMaterial({uniforms:N,vertexShader:Z,fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform vec2 uDir;
      varying vec2 vUv;
      vec3 safeSample(vec2 uv) {
        vec3 c = texture2D(tDiffuse, uv).rgb;
        return vec3(
          (c.r >= 0.0 && c.r < 65000.0) ? c.r : 0.0,
          (c.g >= 0.0 && c.g < 65000.0) ? c.g : 0.0,
          (c.b >= 0.0 && c.b < 65000.0) ? c.b : 0.0
        );
      }
      void main() {
        vec3 sum = safeSample(vUv) * 0.227027;
        sum += safeSample(vUv + uDir * 1.384615) * 0.316216;
        sum += safeSample(vUv - uDir * 1.384615) * 0.316216;
        sum += safeSample(vUv + uDir * 3.230769) * 0.070270;
        sum += safeSample(vUv - uDir * 3.230769) * 0.070270;
        gl_FragColor = vec4(sum, 1.0);
      }
    `,depthTest:!1,depthWrite:!1}),W=new e.Scene;W.add(new e.Mesh(z,R));let g={tScene:{value:null},tBloom:{value:null},uTexel:{value:new e.Vector2(1/1280,1/720)},uUseFxaa:{value:l>1?0:1},uBloomStrength:{value:.22},uExposure:{value:1.05},uSaturation:{value:1.08},uContrast:{value:1.04},uVignette:{value:.18}},j=new e.ShaderMaterial({uniforms:g,vertexShader:Z,fragmentShader:`
      uniform sampler2D tScene;
      uniform sampler2D tBloom;
      uniform vec2 uTexel;
      uniform float uUseFxaa;
      uniform float uBloomStrength;
      uniform float uExposure;
      uniform float uSaturation;
      uniform float uContrast;
      uniform float uVignette;
      varying vec2 vUv;

      float luma(vec3 c) {
        return dot(c, vec3(0.299, 0.587, 0.114));
      }

      vec3 acesFilm(vec3 x) {
        const float a = 2.51;
        const float b = 0.03;
        const float c = 2.43;
        const float d = 0.59;
        const float e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }

      vec3 linearToSRGB(vec3 c) {
        vec3 clamped = max(c, vec3(0.0));
        vec3 low = clamped * 12.92;
        vec3 high = 1.055 * pow(clamped, vec3(1.0 / 2.4)) - 0.055;
        return mix(low, high, step(vec3(0.0031308), clamped));
      }

      vec3 safeHdr(vec3 c) {
        return vec3(
          (c.r >= 0.0 && c.r < 65000.0) ? c.r : 0.0,
          (c.g >= 0.0 && c.g < 65000.0) ? c.g : 0.0,
          (c.b >= 0.0 && c.b < 65000.0) ? c.b : 0.0
        );
      }

      void main() {
        vec3 sceneCol = safeHdr(texture2D(tScene, vUv).rgb);
        // Run FXAA only when MSAA is unavailable to avoid double anti-aliasing cost
        if (uUseFxaa > 0.5) {
          vec3 rgbNW = safeHdr(texture2D(tScene, vUv + vec2(-uTexel.x, -uTexel.y)).rgb);
          vec3 rgbNE = safeHdr(texture2D(tScene, vUv + vec2( uTexel.x, -uTexel.y)).rgb);
          vec3 rgbSW = safeHdr(texture2D(tScene, vUv + vec2(-uTexel.x,  uTexel.y)).rgb);
          vec3 rgbSE = safeHdr(texture2D(tScene, vUv + vec2( uTexel.x,  uTexel.y)).rgb);

          float lM = luma(sceneCol);
          float lNW = luma(rgbNW);
          float lNE = luma(rgbNE);
          float lSW = luma(rgbSW);
          float lSE = luma(rgbSE);
          float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
          float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));

          if (lMax - lMin > max(0.04, lMax * 0.12)) {
            vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
            float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
            float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
            dir = clamp(dir * rcpDirMin, vec2(-4.0), vec2(4.0)) * uTexel;
            vec3 rgbA = 0.5 * (safeHdr(texture2D(tScene, vUv + dir * (1.0/3.0 - 0.5)).rgb) + safeHdr(texture2D(tScene, vUv + dir * (2.0/3.0 - 0.5)).rgb));
            vec3 rgbB = rgbA * 0.5 + 0.25 * (safeHdr(texture2D(tScene, vUv + dir * -0.5).rgb) + safeHdr(texture2D(tScene, vUv + dir * 0.5).rgb));
            float lB = luma(rgbB);
            sceneCol = (lB < lMin || lB > lMax) ? rgbA : rgbB;
          }
        }

        vec3 bloom = safeHdr(texture2D(tBloom, vUv).rgb);
        vec3 hdr = (sceneCol + bloom * uBloomStrength) * uExposure;
        vec3 mapped = acesFilm(hdr);

        // Subtle photographic saturation, coastal split-tone & S-curve contrast grading
        float g = luma(mapped);
        mapped = mix(vec3(g), mapped, uSaturation);
        vec3 shadowTint = vec3(0.97, 0.99, 1.03);
        vec3 hiTint = vec3(1.02, 1.00, 0.97);
        mapped *= mix(shadowTint, hiTint, smoothstep(0.18, 0.82, g));
        mapped = clamp((mapped - 0.5) * uContrast + 0.5, 0.0, 1.0);

        // Gentle lens vignette
        vec2 dist = vUv - 0.5;
        float vig = 1.0 - dot(dist, dist) * uVignette;
        mapped *= clamp(vig, 0.72, 1.0);

        // Exact piecewise linear -> sRGB output encoding
        gl_FragColor = vec4(linearToSRGB(mapped), 1.0);
      }
    `,depthTest:!1,depthWrite:!1}),F=new e.Scene;F.add(new e.Mesh(z,j));function Y(n,y,m=1){h=Math.max(2,Math.floor(n)),p=Math.max(2,Math.floor(y)),x=Math.max(.5,m);let f=Math.max(2,Math.floor(h*x)),v=Math.max(2,Math.floor(p*x));S.setSize(f,v),B.setSize(Math.max(2,Math.floor(f*.5)),Math.max(2,Math.floor(v*.5))),A.setSize(Math.max(2,Math.floor(f*.25)),Math.max(2,Math.floor(v*.25))),L.setSize(Math.max(2,Math.floor(f*.25)),Math.max(2,Math.floor(v*.25))),g.uTexel.value.set(1/f,1/v)}function r(n){n==="night"?(C.uThreshold.value=.88,g.uBloomStrength.value=.38,g.uExposure.value=1.12,g.uSaturation.value=1.12,g.uVignette.value=.22):n==="dusk"?(C.uThreshold.value=1.02,g.uBloomStrength.value=.24,g.uExposure.value=1.04,g.uSaturation.value=1.09,g.uVignette.value=.18):(C.uThreshold.value=1.35,g.uBloomStrength.value=.08,g.uExposure.value=1.01,g.uSaturation.value=1.06,g.uVignette.value=.1)}function a(){if(!b){t.render(s,i);return}let n=t.toneMapping,y=t.getRenderTarget();try{t.toneMapping=e.NoToneMapping,t.setRenderTarget(S),t.render(s,i),C.tDiffuse.value=S.texture,t.setRenderTarget(B),t.render(I,G),N.tDiffuse.value=B.texture,N.uDir.value.set(1.6/Math.max(2,A.width),0),t.setRenderTarget(A),t.render(W,G),N.tDiffuse.value=A.texture,N.uDir.value.set(0,1.6/Math.max(2,L.height)),t.setRenderTarget(L),t.render(W,G),g.tScene.value=S.texture,g.tBloom.value=L.texture,t.setRenderTarget(y),t.render(F,G)}finally{t.toneMapping=n,t.setRenderTarget(y)}}function c(){S.dispose(),B.dispose(),A.dispose(),L.dispose(),z.dispose(),q.dispose(),R.dispose(),j.dispose()}return{render:a,setSize:Y,setLightingMode:r,setEnabled(n){b=!!n},isEnabled:()=>b,dispose:c}}var se={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},ie={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},ce=Object.freeze({dracoPath:"vendor/decoders/draco/",meshoptPath:"vendor/decoders/meshopt/",ktx2Path:"vendor/decoders/basis/"}),E=Object.freeze(["KHR_draco_mesh_compression","EXT_meshopt_compression","KHR_texture_basisu"]),le=Object.freeze({draco:Object.freeze({pathKey:"dracoPath",files:Object.freeze(["draco_decoder.js","draco_decoder.wasm"])}),meshopt:Object.freeze({pathKey:"meshoptPath",files:Object.freeze(["meshopt_decoder.js"])}),ktx2:Object.freeze({pathKey:"ktx2Path",files:Object.freeze(["basis_transcoder.js","basis_transcoder.wasm"])})}),$=new Map,U={dracoPath:null,meshoptPath:null,ktx2Path:null},w={draco:null,meshopt:null,ktx2:null};function K(e){if(!e||typeof e!="string")return null;let t=e.trim();return!t||/^(?:https?:)?\/\//i.test(t)||/^(?:data|javascript|blob):/i.test(t)||/(?:^|[\\/])\.\.(?:[\\/]|$)/.test(t)?null:t}function ne(e){if(e instanceof Uint8Array)return e;if(ArrayBuffer.isView(e))return new Uint8Array(e.buffer,e.byteOffset,e.byteLength);if(e instanceof ArrayBuffer)return new Uint8Array(e);throw new Error("Decoder returned unsupported binary payload")}function oe(e){let t=ne(e);if(t.byteLength<12)throw new Error("Invalid GLB header");let s=new DataView(t.buffer,t.byteOffset,t.byteLength);if(s.getUint32(0,!0)!==1179937895)throw new Error("Invalid GLB header");let i=s.getUint32(4,!0),o=s.getUint32(8,!0),u=12,l=null,h=null;for(;u+8<=t.byteLength;){let p=s.getUint32(u,!0),x=s.getUint32(u+4,!0);if(u+8+p>t.byteLength)break;let b=new Uint8Array(t.buffer,t.byteOffset+u+8,p);if(x===1313821514){let d=new TextDecoder("utf-8").decode(b).replace(/\0+$/,"");try{l=JSON.parse(d)}catch(S){throw new Error(`Invalid JSON chunk in GLB: ${S?.message||S}`)}}else x===5130562&&(h=b);u+=8+p}if(!l)throw new Error("Missing JSON chunk in GLB");return{version:i,byteLength:o||t.byteLength,gltf:l,binChunk:h}}function xe(e){let{version:t,byteLength:s,gltf:i}=oe(e),o=Array.isArray(i.extensionsUsed)?[...i.extensionsUsed]:[],u=Array.isArray(i.extensionsRequired)?[...i.extensionsRequired]:[],l=o.filter(d=>E.includes(d)),h=u.filter(d=>E.includes(d)),p=Array.isArray(i.meshes)?i.meshes.length:0,x=Array.isArray(i.materials)?i.materials.length:0,b=Array.isArray(i.images)?i.images.length:0;return{version:t,byteLength:s,extensionsUsed:o,extensionsRequired:u,compressedUsed:l,compressedRequired:h,hasEmbeddedImages:b>0,meshCount:p,materialCount:x,imageCount:b}}function ue({dracoPath:e,meshoptPath:t,ktx2Path:s}={}){return e!==void 0&&(U.dracoPath=K(e)),t!==void 0&&(U.meshoptPath=K(t)),s!==void 0&&(U.ktx2Path=K(s)),{...U}}function ve(){return ue(ce)}function ge(){return{...U}}function Q({draco:e,meshopt:t,ktx2:s}={}){return e!==void 0&&(w.draco=e||null),t!==void 0&&(w.meshopt=t||null),s!==void 0&&(w.ktx2=s||null),{...w}}var k=null,P=null;function H(e){return{async decodeBufferView({bytes:t,extension:s}){e.ready&&await e.ready;let i=new Uint8Array(s.count*s.byteStride);return e.decodeGltfBuffer(i,s.count,s.byteStride,t,s.mode,s.filter||"NONE"),i}}}async function fe(){if(typeof w.meshopt?.decodeBufferView=="function")return!0;if(typeof globalThis.MeshoptDecoder?.decodeGltfBuffer=="function")return Q({meshopt:H(globalThis.MeshoptDecoder)}),!0;if(typeof document>"u")return!1;let e=K(U.meshoptPath);if(!e)return!1;let s=`${e.endsWith("/")?e:`${e}/`}meshopt_decoder.js`;return(!k||P!==s)&&(P=s,k=new Promise(o=>{let u=document.createElement("script");u.src=s,u.async=!0,u.dataset&&(u.dataset.cityMeshoptDecoder="1"),u.addEventListener("load",()=>{let l=globalThis.MeshoptDecoder;typeof l?.decodeGltfBuffer=="function"?(Q({meshopt:H(l)}),o(!0)):(P===s&&(k=null,P=null),u.remove?.(),o(!1))},{once:!0}),u.addEventListener("error",()=>{P===s&&(k=null,P=null),u.remove?.(),o(!1)},{once:!0}),(document.head||document.documentElement).appendChild(u)})),await k&&typeof w.meshopt?.decodeBufferView!="function"&&typeof globalThis.MeshoptDecoder?.decodeGltfBuffer=="function"&&Q({meshopt:H(globalThis.MeshoptDecoder)}),typeof w.meshopt?.decodeBufferView=="function"}function de({dispose:e=!1}={}){for(let t of["draco","meshopt","ktx2"])e&&w[t]?.dispose?.(),w[t]=null;k=null,P=null}async function we({baseUrl:e,fetchImpl:t=globalThis.fetch,paths:s=U}={}){let i={};for(let[o,u]of Object.entries(le)){let l=K(s?.[u.pathKey]),h={};if(!l||typeof t!="function"){for(let b of u.files)h[b]=!1;i[o]={path:l,configured:!!l,ready:!1,files:h};continue}let p=l.endsWith("/")?l:`${l}/`,x=!0;await Promise.all(u.files.map(async b=>{let d=`${p}${b}`,S=e?new URL(d,e).href:d;try{let B=await t(S,{method:"HEAD"}),A=!!(B&&B.ok);h[b]=A,A||(x=!1)}catch{h[b]=!1,x=!1}})),i[o]={path:p,configured:!0,ready:x,files:h}}return{ready:!!(i.draco.ready&&i.meshopt.ready&&i.ktx2.ready),decoders:i}}function Se({dispose:e=!1,disposeDecoders:t=!1}={}){if(e)for(let s of $.values())s.then(i=>{i?.traverse?.(o=>{if(!o.isMesh)return;o.geometry?.dispose?.();let u=Array.isArray(o.material)?o.material:[o.material];for(let l of u)l?.map?.dispose?.(),l?.normalMap?.dispose?.(),l?.roughnessMap?.dispose?.(),l?.metalnessMap?.dispose?.(),l?.aoMap?.dispose?.(),l?.emissiveMap?.dispose?.(),l?.dispose?.()})}).catch(()=>{});$.clear(),O.clear(),t&&de({dispose:!0})}var me=24,O=new Map;async function pe(e,t=null){let s=O.get(e);if(s){O.delete(e),O.set(e,s);let o=await s;return t?.({phase:"download",loaded:o.byteLength,total:o.byteLength,percent:100}),o}let i=(async()=>{let o=await fetch(e);if(!o.ok)throw new Error(`GLB HTTP ${o.status}: ${e}`);return he(o,t)})();for(O.set(e,i);O.size>me;){let o=O.keys().next().value;O.delete(o)}try{return await i}catch(o){throw O.get(e)===i&&O.delete(e),o}}var J=new Map;async function ee(e,t,{fallbackUrl:s=null,onProgress:i=null,cache:o=!0}={}){let u=typeof i=="function";if(!o)try{return await re(e,t,u?i:null)}catch(p){if(s&&s!==t)return ee(e,s,{onProgress:i,cache:o});throw p}let l=J.get(t),h=$.get(t);if(h)u&&(l?l.add(i):i({phase:"parse",loaded:0,total:0,percent:100}));else{l=new Set,J.set(t,l),u&&l.add(i);let p=x=>{for(let b of l)try{b(x)}catch{}};p.hasListeners=()=>l.size>0,h=re(e,t,p),$.set(t,h),h.then(()=>J.delete(t),()=>{J.delete(t),$.delete(t)})}try{return(await h).clone(!0)}catch(p){if(s&&s!==t)return ee(e,s,{onProgress:i});throw p}finally{u&&l&&l.delete(i)}}async function he(e,t){let s=Number(e.headers?.get?.("content-length")||0),i=Number.isFinite(s)&&s>0?s:0;if(typeof t!="function"||!e.body||typeof e.body.getReader!="function"){let d=await e.arrayBuffer();return t?.({phase:"download",loaded:d.byteLength,total:i||d.byteLength,percent:100}),d}let o=e.body.getReader(),u=[],l=0,h=-1/0,p=!1;for(;;){let{done:d,value:S}=await o.read();if(d)break;u.push(S),l+=S.byteLength;let B=typeof performance<"u"?performance.now():Date.now(),A=!!(i&&l>=i);if(B-h>=60||A&&!p){h=B;let L=i?Math.min(100,Math.round(l/i*100)):null;A&&(p=!0),t({phase:"download",loaded:l,total:i,percent:L})}}let x=new Uint8Array(l),b=0;for(let d of u)x.set(d,b),b+=d.byteLength;return p||t({phase:"download",loaded:l,total:i||l,percent:100}),x.buffer}function be(e){return e.filter(t=>t==="KHR_draco_mesh_compression"?typeof w.draco?.decodePrimitive!="function":t==="EXT_meshopt_compression"?typeof w.meshopt?.decodeBufferView!="function":t==="KHR_texture_basisu"?typeof w.ktx2?.decodeTexture!="function":!1)}async function re(e,t,s=null){let i=await pe(t,s);typeof s=="function"&&(s({phase:"parse",loaded:i.byteLength,total:i.byteLength,percent:100}),(typeof s.hasListeners!="function"||s.hasListeners())&&await new Promise(r=>setTimeout(r,0)));let{gltf:o,binChunk:u}=oe(i);[...Array.isArray(o.extensionsUsed)?o.extensionsUsed:[],...Array.isArray(o.extensionsRequired)?o.extensionsRequired:[]].includes("EXT_meshopt_compression")&&await fe();let h=(Array.isArray(o.extensionsRequired)?o.extensionsRequired:[]).filter(r=>E.includes(r)),p=be(h);if(p.length>0)throw new Error(`Compressed GLB extension(s) require local WASM decoder (${p.join(", ")}); configured paths: ${JSON.stringify(U)}`);let x=new Map,b=async r=>{if(x.has(r))return x.get(r);let a=o.bufferViews?.[r];if(!a||!u)throw new Error(`Unsupported GLB bufferView ${r}`);let c=a.extensions?.EXT_meshopt_compression,n;if(c)if(typeof w.meshopt?.decodeBufferView=="function"){let y=u.byteOffset+(c.byteOffset||0),m=new Uint8Array(u.buffer,y,c.byteLength),f=await w.meshopt.decodeBufferView({bytes:m,bufferView:a,extension:c,gltf:o});n=ne(f)}else if(c.fallback&&a.byteLength!=null)n=new Uint8Array(u.buffer,u.byteOffset+(a.byteOffset||0),a.byteLength);else throw new Error(`Compressed GLB extension(s) require local WASM decoder (EXT_meshopt_compression); configured paths: ${JSON.stringify(U)}`);else n=new Uint8Array(u.buffer,u.byteOffset+(a.byteOffset||0),a.byteLength);return x.set(r,n),n},d=async r=>{let a=o.accessors[r],c=o.bufferViews[a.bufferView],n=se[a.componentType];if(!n||!c)throw new Error(`Unsupported GLB accessor ${r}`);let y=await b(a.bufferView),m=ie[a.type]||1,f=n.BYTES_PER_ELEMENT,v=y.byteOffset+(a.byteOffset||0),M=a.count*m,_=m*f,D=c.byteStride||0,V;if(D&&D!==_){let T=new Uint8Array(M*f),ae=new Uint8Array(y.buffer);for(let X=0;X<a.count;X++){let te=v+X*D;T.set(ae.subarray(te,te+_),X*_)}V=new n(T.buffer)}else if(v%f!==0){let T=new Uint8Array(M*f);T.set(new Uint8Array(y.buffer,v,T.byteLength)),V=new n(T.buffer)}else V=new n(y.buffer,v,M);return{array:V,itemSize:m,normalized:!!a.normalized}},S=new Set,B=new Set;for(let r of o.materials||[])r.pbrMetallicRoughness?.baseColorTexture?.index!=null&&S.add(r.pbrMetallicRoughness.baseColorTexture.index),r.emissiveTexture?.index!=null&&S.add(r.emissiveTexture.index),r.normalTexture?.index!=null&&B.add(r.normalTexture.index),r.pbrMetallicRoughness?.metallicRoughnessTexture?.index!=null&&B.add(r.pbrMetallicRoughness.metallicRoughnessTexture.index),r.occlusionTexture?.index!=null&&B.add(r.occlusionTexture.index);let A=new Set;Array.isArray(o.textures)&&o.textures.forEach((r,a)=>{let c=r.extensions?.EXT_texture_webp?.source??r.source;c!=null&&B.has(a)&&!S.has(a)&&A.add(c)});let L=[],z=[];if(Array.isArray(o.images))for(let r=0;r<o.images.length;r++){let a=o.images[r];if(a.bufferView==null||a.mimeType==="image/ktx2"){L.push(null);continue}let c=await b(a.bufferView),n=new Blob([c],{type:a.mimeType||"image/png"}),y=URL.createObjectURL(n),m=new Image,f=new e.Texture(m);f.flipY=!1,f.wrapS=e.RepeatWrapping,f.wrapT=e.RepeatWrapping,A.has(r)?e.NoColorSpace!==void 0&&(f.colorSpace=e.NoColorSpace):e.SRGBColorSpace&&(f.colorSpace=e.SRGBColorSpace);let v=new Promise(M=>{m.onload=()=>{let _=()=>{f.needsUpdate=!0,URL.revokeObjectURL(y),M()};typeof m.decode=="function"?m.decode().then(_,_):_()},m.onerror=()=>{URL.revokeObjectURL(y),M()}});m.src=y,z.push(v),L.push(f)}let G=[];if(Array.isArray(o.textures))for(let r of o.textures){let a=r.extensions?.KHR_texture_basisu;if(a&&a.source!=null&&typeof w.ktx2?.decodeTexture=="function"){let n=o.images?.[a.source],y=n?.bufferView!=null?await b(n.bufferView):null;if(y){let m=await w.ktx2.decodeTexture({bytes:y,imageDef:n,textureDef:r,extension:a,gltf:o,THREE:e});G.push(m||null);continue}}let c=r.extensions?.EXT_texture_webp?.source??r.source;G.push(c!=null&&L[c]||null)}let C=(r,a=!1)=>{let c=r?.index;if(c==null)return null;let n=G[c]||null;if(!n)return null;let y=r?.extensions?.KHR_texture_transform,m=a&&e.NoColorSpace!==void 0&&n.colorSpace!==e.NoColorSpace;return(y||m)&&(n=typeof n.clone=="function"?n.clone():n,m&&(n.colorSpace=e.NoColorSpace),y&&(n.offset?.fromArray?.(y.offset||[0,0]),n.repeat?.fromArray?.(y.scale||[1,1]),n.rotation=y.rotation||0),n.needsUpdate=!0),n},q=(o.materials||[]).map(r=>{let a=r.pbrMetallicRoughness||{},c=a.baseColorFactor||[1,1,1,1],n=r.emissiveFactor||[0,0,0],y={color:new e.Color(c[0],c[1],c[2]),map:C(a.baseColorTexture,!1),transparent:r.alphaMode==="BLEND"||c[3]<.99,alphaTest:r.alphaMode==="MASK"?r.alphaCutoff??.5:0,opacity:c[3],side:r.doubleSided?e.DoubleSide:e.FrontSide},m;if(r.extensions?.KHR_materials_unlit&&e.MeshBasicMaterial)m=new e.MeshBasicMaterial(y);else{let f=C(a.metallicRoughnessTexture,!0),v=C(r.normalTexture,!0),M=C(r.occlusionTexture,!0),_=C(r.emissiveTexture,!1),D={...y,roughness:a.roughnessFactor??(f?1:.65),metalness:a.metallicFactor??(f?1:.15),emissive:new e.Color(n[0],n[1],n[2]),emissiveIntensity:r.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1};if(f&&(D.roughnessMap=f,D.metalnessMap=f),v){D.normalMap=v;let T=r.normalTexture?.scale??1;e.Vector2&&(D.normalScale=new e.Vector2(T,T))}M&&(D.aoMap=M,D.aoMapIntensity=r.occlusionTexture?.strength??1),_&&(D.emissiveMap=_,n[0]===0&&n[1]===0&&n[2]===0&&(D.emissive=new e.Color(1,1,1)));let V=r.extensions?.KHR_materials_clearcoat;m=V&&e.MeshPhysicalMaterial?new e.MeshPhysicalMaterial({...D,clearcoat:V.clearcoatFactor??0,clearcoatRoughness:V.clearcoatRoughnessFactor??0}):new e.MeshStandardMaterial(D)}return m.name=r.name||"",m}),I=new e.MeshStandardMaterial({color:14870768,roughness:.6}),N=new Map,R=async r=>{let a=r.extensions?.KHR_draco_mesh_compression;if(a){if(typeof w.draco?.decodePrimitive=="function"){let n=o.bufferViews?.[a.bufferView],y=await b(a.bufferView),m=await w.draco.decodePrimitive({bytes:y,bufferView:n,primitive:r,extension:a,gltf:o,THREE:e});if(m&&m.attributes)return m;let f=new e.BufferGeometry;return m?.positions&&f.setAttribute("position",new e.BufferAttribute(m.positions,3)),m?.normals&&f.setAttribute("normal",new e.BufferAttribute(m.normals,3)),m?.uvs&&f.setAttribute("uv",new e.BufferAttribute(m.uvs,2)),m?.indices&&f.setIndex(new e.BufferAttribute(m.indices,1)),!f.attributes?.normal&&typeof f.computeVertexNormals=="function"&&f.computeVertexNormals(),f}if(!r.attributes||r.attributes.POSITION==null)throw new Error(`Compressed GLB extension(s) require local WASM decoder (KHR_draco_mesh_compression); configured paths: ${JSON.stringify(U)}`)}let c=new e.BufferGeometry;if(r.attributes.POSITION!=null){let n=await d(r.attributes.POSITION);c.setAttribute("position",new e.BufferAttribute(n.array,n.itemSize,n.normalized))}if(r.attributes.NORMAL!=null){let n=await d(r.attributes.NORMAL);c.setAttribute("normal",new e.BufferAttribute(n.array,n.itemSize,n.normalized))}if(r.attributes.TEXCOORD_0!=null){let n=await d(r.attributes.TEXCOORD_0);c.setAttribute("uv",new e.BufferAttribute(n.array,n.itemSize,n.normalized))}if(r.attributes.TEXCOORD_1!=null){let n=await d(r.attributes.TEXCOORD_1);c.setAttribute("uv1",new e.BufferAttribute(n.array,n.itemSize,n.normalized))}else c.attributes?.uv&&!c.attributes?.uv1&&c.setAttribute("uv1",c.attributes.uv);if(r.attributes.COLOR_0!=null){let n=await d(r.attributes.COLOR_0);c.setAttribute("color",new e.BufferAttribute(n.array,n.itemSize,n.normalized))}if(r.indices!=null){let n=await d(r.indices);c.setIndex(new e.BufferAttribute(n.array,1))}return c.attributes.normal||c.computeVertexNormals(),c},W=typeof performance<"u"?performance.now():Date.now(),g=async()=>{(typeof performance<"u"?performance.now():Date.now())-W>=16&&(await new Promise(a=>setTimeout(a,0)),W=typeof performance<"u"?performance.now():Date.now())},j=async r=>{let a=o.nodes[r],c=new e.Group;if(c.name=a.name||`node_${r}`,typeof a.extras?.campusId=="string"&&(c.userData.campusId=a.extras.campusId),a.matrix?new e.Matrix4().fromArray(a.matrix).decompose(c.position,c.quaternion,c.scale):(a.translation&&c.position.fromArray(a.translation),a.rotation&&c.quaternion.fromArray(a.rotation),a.scale&&c.scale.fromArray(a.scale)),a.mesh!=null){let n=o.meshes[a.mesh];for(let y of n.primitives){let m=await R(y),f=y.material!=null&&q[y.material]||I;if(m.attributes?.color&&!f.vertexColors){let M=N.get(f);M||(M=typeof f.clone=="function"?f.clone():new e.MeshStandardMaterial({color:16777215}),M.vertexColors=!0,M.name=f.name||"",N.set(f,M)),f=M}let v=new e.Mesh(m,f);v.castShadow=a.extras?.castShadow??!0,v.receiveShadow=a.extras?.receiveShadow??!0,a.extras?.depthWrite===!1&&(f.depthWrite=!1),a.extras?.additive===!0&&(f.blending=e.AdditiveBlending),c.add(v)}await g()}if(Array.isArray(a.children))for(let n of a.children)c.add(await j(n));return c},F=new e.Group;F.userData.gltfExtras=o.asset?.extras?{...o.asset.extras}:{};let Y=o.scenes?.[o.scene??0];for(let r of Y?.nodes||[])F.add(await j(r));return await Promise.all(z),F}async function Me(e,t,s,{scale:i=1,offset:o=[0,0,0],rotY:u=0,hideProcedural:l=!0,paintColor:h=null,preserveCheck:p=null,fallbackUrl:x=null}={}){try{let b=await ee(e,s,{fallbackUrl:x});return h!=null&&b.traverse(d=>{d.isMesh&&d.material&&d.material.name==="CarPaint"&&(d.material=d.material.clone(),d.material.color.set(h))}),l&&t.children.forEach(d=>{p&&p(d)||(d.visible=!1)}),b.scale.setScalar(i),b.position.set(o[0],o[1],o[2]),b.rotation.y=u,b.userData.isCityGLB=!0,t.add(b),b}catch{return null}}function Be(e,t,{targetSize:s=1,fitBy:i="max",anchor:o="bottom",rotY:u=0}={}){let l=new e.Group;if(l.name=`normalized_${t.name||"glb"}`,t.updateMatrixWorld?.(!0),e.Box3&&e.Vector3){let h=new e.Box3().setFromObject(t),p=new e.Vector3,x=new e.Vector3;h.getSize(p),h.getCenter(x);let b=i==="height"?Math.max(1e-5,p.y):Math.max(1e-5,p.x,p.y,p.z),d=s/b;t.scale.multiplyScalar(d),t.position.x-=x.x*d,t.position.z-=x.z*d,t.position.y-=(o==="center"?x.y:h.min.y)*d}return u&&(l.rotation.y=u),l.add(t),l}export{ye as a,ce as b,xe as c,ue as d,ve as e,ge as f,Q as g,fe as h,we as i,Se as j,ee as k,Me as l,Be as m};
