var E=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;function ge(e,t,s,i,{width:n,height:u,dpr:l}={}){let y=!!t.capabilities?.isWebGL2,h=y&&e.HalfFloatType?e.HalfFloatType:e.UnsignedByteType,g=y?Math.min(4,t.capabilities?.maxSamples||4):0,p=1280,f=720,v=1;if(n>0&&u>0)p=Math.max(2,Math.floor(n)),f=Math.max(2,Math.floor(u)),v=Math.max(.5,l||1);else if(typeof t.getSize=="function"&&e.Vector2){let x=new e.Vector2;t.getSize(x),x.x>1&&x.y>1&&(p=Math.max(2,Math.floor(x.x)),f=Math.max(2,Math.floor(x.y)),v=Math.max(.5,t.getPixelRatio?.()||1))}let D=Math.max(2,Math.floor(p*v)),_=Math.max(2,Math.floor(f*v)),N=!0,W=(x,M,w=0,B=!1)=>new e.WebGLRenderTarget(Math.max(2,Math.floor(x)),Math.max(2,Math.floor(M)),{type:h,minFilter:e.LinearFilter,magFilter:e.LinearFilter,format:e.RGBAFormat,depthBuffer:B,stencilBuffer:!1,samples:w}),V=W(D,_,g,!0),U=W(D*.5,_*.5,0,!1),k=W(D*.25,_*.25,0,!1),z=W(D*.25,_*.25,0,!1),I=new e.PlaneGeometry(2,2),j=new e.OrthographicCamera(-1,1,1,-1,0,1),F={tDiffuse:{value:null},uThreshold:{value:1.05}},Y=new e.ShaderMaterial({uniforms:F,vertexShader:E,fragmentShader:`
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
    `,depthTest:!1,depthWrite:!1}),R=new e.Scene;R.add(new e.Mesh(I,Y));let P={tDiffuse:{value:null},uDir:{value:new e.Vector2(1/320,0)}},Z=new e.ShaderMaterial({uniforms:P,vertexShader:E,fragmentShader:`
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
    `,depthTest:!1,depthWrite:!1}),r=new e.Scene;r.add(new e.Mesh(I,Z));let o={tScene:{value:null},tBloom:{value:null},uTexel:{value:new e.Vector2(1/1280,1/720)},uUseFxaa:{value:g>1?0:1},uBloomStrength:{value:.22},uExposure:{value:1.05},uSaturation:{value:1.08},uContrast:{value:1.04},uVignette:{value:.18}},c=new e.ShaderMaterial({uniforms:o,vertexShader:E,fragmentShader:`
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
    `,depthTest:!1,depthWrite:!1}),a=new e.Scene;a.add(new e.Mesh(I,c));function b(x,M,w=1){p=Math.max(2,Math.floor(x)),f=Math.max(2,Math.floor(M)),v=Math.max(.5,w);let B=Math.max(2,Math.floor(p*v)),A=Math.max(2,Math.floor(f*v));V.setSize(B,A),U.setSize(Math.max(2,Math.floor(B*.5)),Math.max(2,Math.floor(A*.5))),k.setSize(Math.max(2,Math.floor(B*.25)),Math.max(2,Math.floor(A*.25))),z.setSize(Math.max(2,Math.floor(B*.25)),Math.max(2,Math.floor(A*.25))),o.uTexel.value.set(1/B,1/A)}function m(x){x==="night"?(F.uThreshold.value=.88,o.uBloomStrength.value=.38,o.uExposure.value=1.12,o.uSaturation.value=1.12,o.uVignette.value=.22):x==="dusk"?(F.uThreshold.value=1.02,o.uBloomStrength.value=.24,o.uExposure.value=1.04,o.uSaturation.value=1.09,o.uVignette.value=.18):(F.uThreshold.value=1.35,o.uBloomStrength.value=.08,o.uExposure.value=1.01,o.uSaturation.value=1.06,o.uVignette.value=.1)}function d(){if(!N){t.render(s,i);return}let x=t.toneMapping,M=t.getRenderTarget();try{t.toneMapping=e.NoToneMapping,t.setRenderTarget(V),t.render(s,i),F.tDiffuse.value=V.texture,t.setRenderTarget(U),t.render(R,j),P.tDiffuse.value=U.texture,P.uDir.value.set(1.6/Math.max(2,k.width),0),t.setRenderTarget(k),t.render(r,j),P.tDiffuse.value=k.texture,P.uDir.value.set(0,1.6/Math.max(2,z.height)),t.setRenderTarget(z),t.render(r,j),o.tScene.value=V.texture,o.tBloom.value=z.texture,t.setRenderTarget(M),t.render(a,j)}finally{t.toneMapping=x,t.setRenderTarget(M)}}function L(){V.dispose(),U.dispose(),k.dispose(),z.dispose(),I.dispose(),Y.dispose(),Z.dispose(),c.dispose()}return{render:d,setSize:b,setLightingMode:m,setEnabled(x){N=!!x},isEnabled:()=>N,dispose:L}}var le={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},ue={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},se=Object.freeze({dracoPath:"vendor/decoders/draco/",meshoptPath:"vendor/decoders/meshopt/",ktx2Path:"vendor/decoders/basis/"}),re=Object.freeze(["KHR_draco_mesh_compression","EXT_meshopt_compression","KHR_texture_basisu"]),fe=Object.freeze({draco:Object.freeze({pathKey:"dracoPath",files:Object.freeze(["draco_decoder.js","draco_decoder.wasm"])}),meshopt:Object.freeze({pathKey:"meshoptPath",files:Object.freeze(["meshopt_decoder.js"])}),ktx2:Object.freeze({pathKey:"ktx2Path",files:Object.freeze(["basis_transcoder.js","basis_transcoder.wasm"])})}),X=new Map,G={dracoPath:null,meshoptPath:se.meshoptPath,ktx2Path:null},S={draco:null,meshopt:null,ktx2:null};function J(e){if(!e||typeof e!="string")return null;let t=e.trim();return!t||/^(?:https?:)?\/\//i.test(t)||/^(?:data|javascript|blob):/i.test(t)||/(?:^|[\\/])\.\.(?:[\\/]|$)/.test(t)?null:t}function ie(e){if(e instanceof Uint8Array)return e;if(ArrayBuffer.isView(e))return new Uint8Array(e.buffer,e.byteOffset,e.byteLength);if(e instanceof ArrayBuffer)return new Uint8Array(e);throw new Error("Decoder returned unsupported binary payload")}function ce(e){let t=ie(e);if(t.byteLength<12)throw new Error("Invalid GLB header");let s=new DataView(t.buffer,t.byteOffset,t.byteLength);if(s.getUint32(0,!0)!==1179937895)throw new Error("Invalid GLB header");let i=s.getUint32(4,!0),n=s.getUint32(8,!0),u=12,l=null,y=null;for(;u+8<=t.byteLength;){let h=s.getUint32(u,!0),g=s.getUint32(u+4,!0);if(u+8+h>t.byteLength)break;let p=new Uint8Array(t.buffer,t.byteOffset+u+8,h);if(g===1313821514){let f=new TextDecoder("utf-8").decode(p).replace(/\0+$/,"");try{l=JSON.parse(f)}catch(v){throw new Error(`Invalid JSON chunk in GLB: ${v?.message||v}`)}}else g===5130562&&(y=p);u+=8+h}if(!l)throw new Error("Missing JSON chunk in GLB");return{version:i,byteLength:n||t.byteLength,gltf:l,binChunk:y}}function ve(e){let{version:t,byteLength:s,gltf:i}=ce(e),n=Array.isArray(i.extensionsUsed)?[...i.extensionsUsed]:[],u=Array.isArray(i.extensionsRequired)?[...i.extensionsRequired]:[],l=n.filter(f=>re.includes(f)),y=u.filter(f=>re.includes(f)),h=Array.isArray(i.meshes)?i.meshes.length:0,g=Array.isArray(i.materials)?i.materials.length:0,p=Array.isArray(i.images)?i.images.length:0;return{version:t,byteLength:s,extensionsUsed:n,extensionsRequired:u,compressedUsed:l,compressedRequired:y,hasEmbeddedImages:p>0,meshCount:h,materialCount:g,imageCount:p}}function de({dracoPath:e,meshoptPath:t,ktx2Path:s}={}){return e!==void 0&&(G.dracoPath=J(e)),t!==void 0&&(G.meshoptPath=J(t)),s!==void 0&&(G.ktx2Path=J(s)),{...G}}function we(){return de(se)}function Se(){return{...G}}function ee({draco:e,meshopt:t,ktx2:s}={}){return e!==void 0&&(S.draco=e||null),t!==void 0&&(S.meshopt=t||null),s!==void 0&&(S.ktx2=s||null),{...S}}var q=null,K=null;function te(e){return{async decodeBufferView({bytes:t,extension:s}){e.ready&&await e.ready;let i=new Uint8Array(s.count*s.byteStride);return e.decodeGltfBuffer(i,s.count,s.byteStride,t,s.mode,s.filter||"NONE"),i}}}async function me(){if(typeof S.meshopt?.decodeBufferView=="function")return!0;if(typeof globalThis.MeshoptDecoder?.decodeGltfBuffer=="function")return ee({meshopt:te(globalThis.MeshoptDecoder)}),!0;if(typeof document>"u")return!1;let e=J(G.meshoptPath);if(!e)return!1;let s=`${e.endsWith("/")?e:`${e}/`}meshopt_decoder.js`;return(!q||K!==s)&&(K=s,q=new Promise(n=>{let u=document.createElement("script");u.src=s,u.async=!0,u.dataset&&(u.dataset.cityMeshoptDecoder="1"),u.addEventListener("load",()=>{let l=globalThis.MeshoptDecoder;typeof l?.decodeGltfBuffer=="function"?(ee({meshopt:te(l)}),n(!0)):(K===s&&(q=null,K=null),u.remove?.(),n(!1))},{once:!0}),u.addEventListener("error",()=>{K===s&&(q=null,K=null),u.remove?.(),n(!1)},{once:!0}),(document.head||document.documentElement).appendChild(u)})),await q&&typeof S.meshopt?.decodeBufferView!="function"&&typeof globalThis.MeshoptDecoder?.decodeGltfBuffer=="function"&&ee({meshopt:te(globalThis.MeshoptDecoder)}),typeof S.meshopt?.decodeBufferView=="function"}function pe({dispose:e=!1}={}){for(let t of["draco","meshopt","ktx2"])e&&S[t]?.dispose?.(),S[t]=null;q=null,K=null}async function Me({baseUrl:e,fetchImpl:t=globalThis.fetch,paths:s=G}={}){let i={};for(let[n,u]of Object.entries(fe)){let l=J(s?.[u.pathKey]),y={};if(!l||typeof t!="function"){for(let p of u.files)y[p]=!1;i[n]={path:l,configured:!!l,ready:!1,files:y};continue}let h=l.endsWith("/")?l:`${l}/`,g=!0;await Promise.all(u.files.map(async p=>{let f=`${h}${p}`,v=e?new URL(f,e).href:f;try{let D=await t(v,{method:"HEAD"}),_=!!(D&&D.ok);y[p]=_,_||(g=!1)}catch{y[p]=!1,g=!1}})),i[n]={path:h,configured:!0,ready:g,files:y}}return{ready:!!(i.draco.ready&&i.meshopt.ready&&i.ktx2.ready),decoders:i}}function Be({dispose:e=!1,disposeDecoders:t=!1}={}){if(e)for(let s of X.values())s.then(i=>{i?.traverse?.(n=>{if(!n.isMesh)return;n.geometry?.dispose?.();let u=Array.isArray(n.material)?n.material:[n.material];for(let l of u)l?.map?.dispose?.(),l?.normalMap?.dispose?.(),l?.roughnessMap?.dispose?.(),l?.metalnessMap?.dispose?.(),l?.aoMap?.dispose?.(),l?.emissiveMap?.dispose?.(),l?.dispose?.()})}).catch(()=>{});X.clear(),T.clear(),t&&pe({dispose:!0})}var he=64,T=new Map;async function xe(e,t=null){let s=T.get(e);if(s){T.delete(e),T.set(e,s);let n=await s;return t?.({phase:"download",loaded:n.byteLength,total:n.byteLength,percent:100}),n}let i=(async()=>{let n=await fetch(e);if(!n.ok)throw new Error(`GLB HTTP ${n.status}: ${e}`);return ye(n,t)})();for(T.set(e,i);T.size>he;){let n=T.keys().next().value;T.delete(n)}try{return await i}catch(n){throw T.get(e)===i&&T.delete(e),n}}var Q=new Map;async function oe(e,t,{fallbackUrl:s=null,onProgress:i=null,cache:n=!0}={}){let u=typeof i=="function";if(!n)try{return await ae(e,t,u?i:null)}catch(h){if(s&&s!==t)return oe(e,s,{onProgress:i,cache:n});throw h}let l=Q.get(t),y=X.get(t);if(y)u&&(l?l.add(i):i({phase:"parse",loaded:0,total:0,percent:100}));else{l=new Set,Q.set(t,l),u&&l.add(i);let h=g=>{for(let p of l)try{p(g)}catch{}};h.hasListeners=()=>l.size>0,y=ae(e,t,h),X.set(t,y),y.then(()=>Q.delete(t),()=>{Q.delete(t),X.delete(t)})}try{return(await y).clone(!0)}catch(h){if(s&&s!==t)return oe(e,s,{onProgress:i});throw h}finally{u&&l&&l.delete(i)}}async function ye(e,t){let s=Number(e.headers?.get?.("content-length")||0),i=Number.isFinite(s)&&s>0?s:0;if(typeof t!="function"||!e.body||typeof e.body.getReader!="function"){let f=await e.arrayBuffer();return t?.({phase:"download",loaded:f.byteLength,total:i||f.byteLength,percent:100}),f}let n=e.body.getReader(),u=[],l=0,y=-1/0,h=!1;for(;;){let{done:f,value:v}=await n.read();if(f)break;u.push(v),l+=v.byteLength;let D=typeof performance<"u"?performance.now():Date.now(),_=!!(i&&l>=i);if(D-y>=60||_&&!h){y=D;let N=i?Math.min(100,Math.round(l/i*100)):null;_&&(h=!0),t({phase:"download",loaded:l,total:i,percent:N})}}let g=new Uint8Array(l),p=0;for(let f of u)g.set(f,p),p+=f.byteLength;return h||t({phase:"download",loaded:l,total:i||l,percent:100}),g.buffer}function be(e){return e.filter(t=>t==="KHR_draco_mesh_compression"?typeof S.draco?.decodePrimitive!="function":t==="EXT_meshopt_compression"?typeof S.meshopt?.decodeBufferView!="function":t==="KHR_texture_basisu"?typeof S.ktx2?.decodeTexture!="function":!1)}async function ae(e,t,s=null){let i=await xe(t,s);typeof s=="function"&&(s({phase:"parse",loaded:i.byteLength,total:i.byteLength,percent:100}),(typeof s.hasListeners!="function"||s.hasListeners())&&await new Promise(r=>setTimeout(r,0)));let{gltf:n,binChunk:u}=ce(i);[...Array.isArray(n.extensionsUsed)?n.extensionsUsed:[],...Array.isArray(n.extensionsRequired)?n.extensionsRequired:[]].includes("EXT_meshopt_compression")&&await me();let y=(Array.isArray(n.extensionsRequired)?n.extensionsRequired:[]).filter(r=>re.includes(r)),h=be(y);if(h.length>0)throw new Error(`Compressed GLB extension(s) require local WASM decoder (${h.join(", ")}); configured paths: ${JSON.stringify(G)}`);let g=new Map,p=async r=>{if(g.has(r))return g.get(r);let o=n.bufferViews?.[r];if(!o||!u)throw new Error(`Unsupported GLB bufferView ${r}`);let c=o.extensions?.EXT_meshopt_compression,a;if(c)if(typeof S.meshopt?.decodeBufferView=="function"){let b=u.byteOffset+(c.byteOffset||0),m=new Uint8Array(u.buffer,b,c.byteLength),d=await S.meshopt.decodeBufferView({bytes:m,bufferView:o,extension:c,gltf:n});a=ie(d)}else if(c.fallback&&o.byteLength!=null)a=new Uint8Array(u.buffer,u.byteOffset+(o.byteOffset||0),o.byteLength);else throw new Error(`Compressed GLB extension(s) require local WASM decoder (EXT_meshopt_compression); configured paths: ${JSON.stringify(G)}`);else a=new Uint8Array(u.buffer,u.byteOffset+(o.byteOffset||0),o.byteLength);return g.set(r,a),a},f=async r=>{let o=n.accessors[r],c=n.bufferViews[o.bufferView],a=le[o.componentType];if(!a||!c)throw new Error(`Unsupported GLB accessor ${r}`);let b=await p(o.bufferView),m=ue[o.type]||1,d=a.BYTES_PER_ELEMENT,L=b.byteOffset+(o.byteOffset||0),x=o.count*m,M=m*d,w=c.byteStride||0,B;if(w&&w!==M){let A=new Uint8Array(x*d),$=new Uint8Array(b.buffer);for(let O=0;O<o.count;O++){let H=L+O*w;A.set($.subarray(H,H+M),O*M)}B=new a(A.buffer)}else if(L%d!==0){let A=new Uint8Array(x*d);A.set(new Uint8Array(b.buffer,L,A.byteLength)),B=new a(A.buffer)}else B=new a(b.buffer,L,x);return{array:B,itemSize:m,normalized:!!o.normalized}},v=new Set,D=new Set;for(let r of n.materials||[])r.pbrMetallicRoughness?.baseColorTexture?.index!=null&&v.add(r.pbrMetallicRoughness.baseColorTexture.index),r.emissiveTexture?.index!=null&&v.add(r.emissiveTexture.index),r.normalTexture?.index!=null&&D.add(r.normalTexture.index),r.pbrMetallicRoughness?.metallicRoughnessTexture?.index!=null&&D.add(r.pbrMetallicRoughness.metallicRoughnessTexture.index),r.occlusionTexture?.index!=null&&D.add(r.occlusionTexture.index);let _=new Set;Array.isArray(n.textures)&&n.textures.forEach((r,o)=>{let c=r.extensions?.EXT_texture_webp?.source??r.source;c!=null&&D.has(o)&&!v.has(o)&&_.add(c)});let N=[],W=[];if(Array.isArray(n.images))for(let r=0;r<n.images.length;r++){let o=n.images[r];if(o.bufferView==null||o.mimeType==="image/ktx2"){N.push(null);continue}let c=await p(o.bufferView),a=new Blob([c],{type:o.mimeType||"image/png"}),b=URL.createObjectURL(a),m=new Image,d=new e.Texture(m);d.flipY=!1,d.wrapS=e.RepeatWrapping,d.wrapT=e.RepeatWrapping,_.has(r)?e.NoColorSpace!==void 0&&(d.colorSpace=e.NoColorSpace):e.SRGBColorSpace&&(d.colorSpace=e.SRGBColorSpace);let L=new Promise(x=>{m.onload=()=>{let M=()=>{d.needsUpdate=!0,URL.revokeObjectURL(b),x()};typeof m.decode=="function"?m.decode().then(M,M):M()},m.onerror=()=>{URL.revokeObjectURL(b),x()}});m.src=b,W.push(L),N.push(d)}let V=[];if(Array.isArray(n.textures))for(let r of n.textures){let o=r.extensions?.KHR_texture_basisu;if(o&&o.source!=null&&typeof S.ktx2?.decodeTexture=="function"){let a=n.images?.[o.source],b=a?.bufferView!=null?await p(a.bufferView):null;if(b){let m=await S.ktx2.decodeTexture({bytes:b,imageDef:a,textureDef:r,extension:o,gltf:n,THREE:e});V.push(m||null);continue}}let c=r.extensions?.EXT_texture_webp?.source??r.source;V.push(c!=null&&N[c]||null)}let U=(r,o=!1)=>{let c=r?.index;if(c==null)return null;let a=V[c]||null;if(!a)return null;let b=r?.extensions?.KHR_texture_transform,m=o&&e.NoColorSpace!==void 0&&a.colorSpace!==e.NoColorSpace;return(b||m)&&(a=typeof a.clone=="function"?a.clone():a,m&&(a.colorSpace=e.NoColorSpace),b&&(a.offset?.fromArray?.(b.offset||[0,0]),a.repeat?.fromArray?.(b.scale||[1,1]),a.rotation=b.rotation||0),a.needsUpdate=!0),a},k=(n.materials||[]).map(r=>{let o=r.pbrMetallicRoughness||{},c=o.baseColorFactor||[1,1,1,1],a=r.emissiveFactor||[0,0,0],b={color:new e.Color(c[0],c[1],c[2]),map:U(o.baseColorTexture,!1),transparent:r.alphaMode==="BLEND"||c[3]<.99,alphaTest:r.alphaMode==="MASK"?r.alphaCutoff??.5:0,opacity:c[3],side:r.doubleSided?e.DoubleSide:e.FrontSide},m;if(r.extensions?.KHR_materials_unlit&&e.MeshBasicMaterial)m=new e.MeshBasicMaterial(b);else{let d=U(o.metallicRoughnessTexture,!0),L=U(r.normalTexture,!0),x=U(r.occlusionTexture,!0),M=U(r.emissiveTexture,!1),w={...b,roughness:o.roughnessFactor??(d?1:.65),metalness:o.metallicFactor??(d?1:.15),emissive:new e.Color(a[0],a[1],a[2]),emissiveIntensity:r.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1};if(d&&(w.roughnessMap=d,w.metalnessMap=d),L){w.normalMap=L;let C=r.normalTexture?.scale??1;e.Vector2&&(w.normalScale=new e.Vector2(C,C))}x&&(w.aoMap=x,w.aoMapIntensity=r.occlusionTexture?.strength??1),M&&(w.emissiveMap=M,a[0]===0&&a[1]===0&&a[2]===0&&(w.emissive=new e.Color(1,1,1)));let B=r.extensions?.KHR_materials_clearcoat,A=r.extensions?.KHR_materials_transmission,$=r.extensions?.KHR_materials_ior,O=r.extensions?.KHR_materials_specular;if(!!(B||A||$||O)&&e.MeshPhysicalMaterial){let C={...w};if(B&&(C.clearcoat=B.clearcoatFactor??0,C.clearcoatRoughness=B.clearcoatRoughnessFactor??0),A){C.transmission=A.transmissionFactor??0,C.transmission>.05&&(C.transparent=!0,C.depthWrite=!1);let ne=U(A.transmissionTexture,!0);ne&&(C.transmissionMap=ne)}$&&typeof $.ior=="number"&&(C.ior=$.ior),O&&(typeof O.specularFactor=="number"&&(C.specularIntensity=O.specularFactor),Array.isArray(O.specularColorFactor)&&(C.specularColor=new e.Color(O.specularColorFactor[0],O.specularColorFactor[1],O.specularColorFactor[2]))),m=new e.MeshPhysicalMaterial(C)}else m=new e.MeshStandardMaterial(w)}return m.name=r.name||"",m}),z=new e.MeshStandardMaterial({color:14870768,roughness:.6}),I=new Map,j=async r=>{let o=r.extensions?.KHR_draco_mesh_compression;if(o){if(typeof S.draco?.decodePrimitive=="function"){let a=n.bufferViews?.[o.bufferView],b=await p(o.bufferView),m=await S.draco.decodePrimitive({bytes:b,bufferView:a,primitive:r,extension:o,gltf:n,THREE:e});if(m&&m.attributes)return m;let d=new e.BufferGeometry;return m?.positions&&d.setAttribute("position",new e.BufferAttribute(m.positions,3)),m?.normals&&d.setAttribute("normal",new e.BufferAttribute(m.normals,3)),m?.uvs&&d.setAttribute("uv",new e.BufferAttribute(m.uvs,2)),m?.indices&&d.setIndex(new e.BufferAttribute(m.indices,1)),!d.attributes?.normal&&typeof d.computeVertexNormals=="function"&&d.computeVertexNormals(),d}if(!r.attributes||r.attributes.POSITION==null)throw new Error(`Compressed GLB extension(s) require local WASM decoder (KHR_draco_mesh_compression); configured paths: ${JSON.stringify(G)}`)}let c=new e.BufferGeometry;if(r.attributes.POSITION!=null){let a=await f(r.attributes.POSITION);c.setAttribute("position",new e.BufferAttribute(a.array,a.itemSize,a.normalized))}if(r.attributes.NORMAL!=null){let a=await f(r.attributes.NORMAL);c.setAttribute("normal",new e.BufferAttribute(a.array,a.itemSize,a.normalized))}if(r.attributes.TEXCOORD_0!=null){let a=await f(r.attributes.TEXCOORD_0);c.setAttribute("uv",new e.BufferAttribute(a.array,a.itemSize,a.normalized))}if(r.attributes.TEXCOORD_1!=null){let a=await f(r.attributes.TEXCOORD_1);c.setAttribute("uv1",new e.BufferAttribute(a.array,a.itemSize,a.normalized))}else c.attributes?.uv&&!c.attributes?.uv1&&c.setAttribute("uv1",c.attributes.uv);if(r.attributes.COLOR_0!=null){let a=await f(r.attributes.COLOR_0);c.setAttribute("color",new e.BufferAttribute(a.array,a.itemSize,a.normalized))}if(r.indices!=null){let a=await f(r.indices);c.setIndex(new e.BufferAttribute(a.array,1))}return c.attributes.normal||c.computeVertexNormals(),c},F=typeof performance<"u"?performance.now():Date.now(),Y=async()=>{(typeof performance<"u"?performance.now():Date.now())-F>=16&&(await new Promise(o=>setTimeout(o,0)),F=typeof performance<"u"?performance.now():Date.now())},R=async r=>{let o=n.nodes[r],c=new e.Group;if(c.name=o.name||`node_${r}`,typeof o.extras?.campusId=="string"&&(c.userData.campusId=o.extras.campusId),o.matrix?new e.Matrix4().fromArray(o.matrix).decompose(c.position,c.quaternion,c.scale):(o.translation&&c.position.fromArray(o.translation),o.rotation&&c.quaternion.fromArray(o.rotation),o.scale&&c.scale.fromArray(o.scale)),o.mesh!=null){let a=n.meshes[o.mesh];for(let b of a.primitives){let m=await j(b),d=b.material!=null&&k[b.material]||z;if(m.attributes?.color&&!d.vertexColors){let x=I.get(d);x||(x=typeof d.clone=="function"?d.clone():new e.MeshStandardMaterial({color:16777215}),x.vertexColors=!0,x.name=d.name||"",I.set(d,x)),d=x}(o.extras?.depthWrite===!1||o.extras?.additive===!0)&&(d=typeof d.clone=="function"?d.clone():d,o.extras?.depthWrite===!1&&(d.depthWrite=!1),o.extras?.additive===!0&&(d.blending=e.AdditiveBlending));let L=new e.Mesh(m,d);L.castShadow=o.extras?.castShadow??!0,L.receiveShadow=o.extras?.receiveShadow??!0,c.add(L)}await Y()}if(Array.isArray(o.children))for(let a of o.children)c.add(await R(a));return c},P=new e.Group;P.userData.gltfExtras=n.asset?.extras?{...n.asset.extras}:{};let Z=n.scenes?.[n.scene??0];for(let r of Z?.nodes||[])P.add(await R(r));return await Promise.all(W),P}async function Ae(e,t,s,{scale:i=1,offset:n=[0,0,0],rotY:u=0,hideProcedural:l=!0,paintColor:y=null,preserveCheck:h=null,fallbackUrl:g=null}={}){try{let p=await oe(e,s,{fallbackUrl:g});return y!=null&&p.traverse(f=>{f.isMesh&&f.material&&f.material.name==="CarPaint"&&(f.material=f.material.clone(),f.material.color.set(y))}),l&&t.children.forEach(f=>{h&&h(f)||(f.visible=!1)}),p.scale.setScalar(i),p.position.set(n[0],n[1],n[2]),p.rotation.y=u,p.userData.isCityGLB=!0,t.add(p),p}catch{return null}}function De(e,t,{targetSize:s=1,fitBy:i="max",anchor:n="bottom",rotY:u=0}={}){let l=new e.Group;if(l.name=`normalized_${t.name||"glb"}`,t.updateMatrixWorld?.(!0),e.Box3&&e.Vector3){let y=new e.Box3().setFromObject(t),h=new e.Vector3,g=new e.Vector3;y.getSize(h),y.getCenter(g);let p=i==="height"?Math.max(1e-5,h.y):Math.max(1e-5,h.x,h.y,h.z),f=s/p;t.scale.multiplyScalar(f),t.position.x-=g.x*f,t.position.z-=g.z*f,t.position.y-=(n==="center"?g.y:y.min.y)*f}return u&&(l.rotation.y=u),l.add(t),l}export{ge as a,se as b,ve as c,de as d,we as e,Se as f,ee as g,me as h,Me as i,Be as j,oe as k,Ae as l,De as m};
