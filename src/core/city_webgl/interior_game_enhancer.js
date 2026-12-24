/**
 * TYMM FİZİK ŞEHRİ — Shared 3D Interior Game-Craft Enhancer
 * Powers Bilim Müzesi, TY100 Teknoloji Merkezi, and TUA Görev Kontrol Merkezi with:
 * - Collectible 3D floating Knowledge Holocards (raycast click + walk proximity pickup)
 * - Versioned XP & collection persistence (via createVersionedStorage)
 * - Pitch-varied Web Audio foley (footsteps, hover ticks, select chimes, card fanfare)
 * - Diegetic 3D ground selection/focus ring
 * - Gamepad API dual-stick movement & camera look reader
 * - Trauma-based micro-shake offset (respects prefers-reduced-motion)
 * - Clean floating badge + achievement toast scoped inside the interior overlay.
 */

import { createVersionedStorage } from './city_store.js';

export const INTERIOR_COLLECTIBLES = Object.freeze({
  tua: Object.freeze([
    { id: 'tua-kepler', title: 'Kepler 3. Yasası', pos: [-2.6, 1.55, 3.8], color: '#38bdf8', fact: 'Güneş’ten uzaklaştıkça gezegenlerin yörünge dolanım süresi belirgin biçimde uzar.' },
    { id: 'tua-tsiolkovsky', title: 'Roket İtkisi ve Kütle Oranı', pos: [-4.4, 1.55, 5.2], color: '#fb923c', fact: 'Roketin ulaşabileceği hız, egzoz gazının çıkış hızına ve yakıt kütlesinin oranına bağlıdır.' },
    { id: 'tua-eva', title: 'Uzay Yürüyüşü & Basınç', pos: [7.6, 1.55, -0.4], color: '#22d3ee', fact: 'Vakum ortamında EVA giysisi ~0,3 atm saf oksijen basıncıyla astronotu korur.' },
    { id: 'tua-orrery', title: 'Güneş Sistemi Rezonansı', pos: [-7.4, 1.55, -0.4], color: '#f59e0b', fact: 'İç gezegenler Güneş’e yakın oldukları için dış gezegenlerden çok daha hızlı dolanır.' },
    { id: 'tua-rover', title: 'Ay Regoliti & Çekim', pos: [-6.4, 1.55, 8.0], color: '#a78bfa', fact: 'Ay yüzeyinde g ≈ 1,62 m/s² olduğundan keşif araçları düşük ağırlıkla yüksek tork üretir.' },
    { id: 'tua-jwst', title: 'Kızılötesi Uzay Teleskobu', pos: [6.4, 1.55, 8.0], color: '#10b981', fact: 'Altın kaplamalı altıgen aynalar uzak galaksilerin kızılötesi ışığını yüksek verimle yansıtır.' }
  ]),
  museum: Object.freeze([
    { id: 'mus-foucault', title: 'Foucault & Coriolis Etkisi', pos: [0, 2.45, 5.2], color: '#f59e0b', fact: 'Sarkaç düzlemi dönmez; aslında Dünya onun altında kendi ekseni etrafında döner.' },
    { id: 'mus-heysem', title: 'Karanlık Oda', pos: [-6.8, 2.25, 16.5], color: '#38bdf8', fact: 'İbn-i Heysem ışığın doğrusal yayıldığını ve gözün ışığı yansıma yoluyla algıladığını kanıtladı.' },
    { id: 'mus-newton', title: 'Evrensel Kütleçekim', pos: [6.8, 2.25, 14.0], color: '#a78bfa', fact: 'Elmayı yere düşüren kuvvet ile Ay’ı yörüngede tutan kütleçekim kuvveti aynıdır.' },
    { id: 'mus-armillary', title: 'Küre-i Mücesseme', pos: [0, 2.55, -24.0], color: '#fbbf24', fact: 'Gök ekvatoru ve ekliptik çemberleriyle yıldızların konum açıları hassas biçimde ölçülür.' },
    { id: 'mus-faraday', title: 'Elektromanyetik İndüksiyon', pos: [6.8, 2.25, -10.5], color: '#10b981', fact: 'Değişen manyetik akı kapalı bir iletkende indüksiyon elektromotor kuvveti doğurur.' },
    { id: 'mus-biruni', title: 'El-Biruni Yerküre Ölçümü', pos: [-6.8, 2.25, -12.0], color: '#22d3ee', fact: 'Bir dağ zirvesinden ufuk açısını ölçerek Dünya’nın yarıçapını %1’den az hatayla hesapladı.' }
  ]),
  ty100: Object.freeze([
    { id: 'ty-togg', title: 'Rejeneratif Frenleme', pos: [-4.6, 2.1, 10.5], color: '#0ea5e9', fact: 'Yavaşlama anında elektrik motoru jeneratöre dönüşerek kinetik enerjiyi bataryaya geri aktarır.' },
    { id: 'ty-kaan', title: 'Süpersonik Mach Konisi', pos: [4.8, 2.25, 7.2], color: '#ef4444', fact: 'Ses hızının üstünde uçan bir uçak, arkasında koni biçiminde bir şok dalgası oluşturur.' },
    { id: 'ty-anadolu', title: 'Arşimet & Ski-Jump', pos: [-5.0, 2.15, 2.2], color: '#0284c7', fact: '12° eğimli kalkış rampası hava araçlarına kısa güvertede dikey hız bileşeni kazandırır.' },
    { id: 'ty-akkuyu', title: 'Kontrollü Nükleer Fisyon', pos: [5.0, 2.15, -2.0], color: '#10b981', fact: 'Uranyum çekirdeklerinin bölünmesiyle açığa çıkan yüksek ısı enerjisi buhar türbinlerini döndürür.' },
    { id: 'ty-canakkale', title: 'Asma Köprü Eğrisi', pos: [-4.8, 2.2, -5.6], color: '#f97316', fact: 'Tabliye yükünü dengeli taşıyan ana askı kabloları iki kule arasında zarif bir eğri oluşturur.' },
    { id: 'ty-turksat', title: 'Yer Sabit Yörünge', pos: [4.8, 2.2, -7.8], color: '#8b5cf6', fact: '35.786 km irtifada uydu Dünya ile eş zamanlı dönerek sabit kapsama alanı sağlar.' }
  ]),
  sandbox: Object.freeze([
    { id: 'lab-pendulum', title: 'İzokronizm İlkesi', pos: [-5.1, 2.05, -2.1], color: '#059669', fact: 'Küçük genliklerde basit sarkacın periyodu kütleye değil, ip uzunluğuna ve g’ye bağlıdır.' },
    { id: 'lab-snell', title: 'Snell & Tam Yansıma', pos: [5.1, 2.05, -2.1], color: '#0284c7', fact: 'Çok yoğun ortamdan az yoğun ortama sınır açısından büyük açıyla gelen ışık tam yansıma yapar.' },
    { id: 'lab-ramp', title: 'Eğik Düzlem Bileşenleri', pos: [-5.0, 2.0, 2.1], color: '#d97706', fact: 'Eğim arttıkça ağırlığın yüzeye paralel çekme etkisi büyür, yüzeye dik bastırma etkisi azalır.' },
    { id: 'lab-hooke', title: 'Hooke Yasası & Esneklik', pos: [5.0, 2.05, 2.1], color: '#7c3aed', fact: 'Bir yay ne kadar fazla gerilir veya sıkıştırılırsa içinde depolanan esneklik enerjisi o kadar artar.' },
    { id: 'lab-board', title: 'Deneysel Doğruluk', pos: [0, 2.35, -5.2], color: '#0ea5e9', fact: 'Tekrarlı ölçümler rastgele hataları azaltır; bağımsız değişken tek tek değiştirilir.' },
    { id: 'lab-energy', title: 'Mekanik Enerji Korunumu', pos: [0, 1.95, 4.4], color: '#10b981', fact: 'Sürtünmesiz kapalı sistemlerde kinetik ve potansiyel enerjinin toplamı daima sabit kalır.' }
  ])
});

function createFoleySynth() {
  if (typeof window === 'undefined') {
    return {
      setEnabled() {},
      isEnabled: () => false,
      hoverTick() {},
      selectChime() {},
      footstep() {},
      collectCard() {},
      milestone() {},
      dispose() {}
    };
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) {
    return {
      setEnabled() {},
      isEnabled: () => false,
      hoverTick() {},
      selectChime() {},
      footstep() {},
      collectCard() {},
      milestone() {},
      dispose() {}
    };
  }
  let ctx = null;
  let enabled = true;
  let lastHoverAt = 0;

  function ensure() {
    if (!enabled) return false;
    if (!ctx) {
      try { ctx = new AC(); } catch (_) { return false; }
    }
    if (ctx.state === 'suspended') ctx.resume?.().catch?.(() => {});
    return ctx.state === 'running';
  }

  function tone(freq, dur = 0.08, peak = 0.06, type = 'sine', endFreq = null, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.012, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    setEnabled(v) { enabled = Boolean(v); },
    isEnabled: () => enabled,
    hoverTick() {
      const now = performance.now();
      if (now - lastHoverAt < 95) return;
      lastHoverAt = now;
      const j = 0.96 + Math.random() * 0.08;
      tone(780 * j, 0.04, 0.032, 'triangle', 980 * j);
    },
    selectChime() {
      const j = 0.98 + Math.random() * 0.04;
      tone(523.25 * j, 0.12, 0.055, 'sine', null, 0);
      tone(783.99 * j, 0.16, 0.048, 'triangle', null, 0.05);
    },
    footstep(sprint = false) {
      const f = (sprint ? 165 : 132) * (0.92 + Math.random() * 0.16);
      tone(f, 0.045, sprint ? 0.032 : 0.022, 'triangle', f * 0.55);
    },
    collectCard() {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, 0.15, 0.06, 'triangle', f * 1.01, i * 0.05));
    },
    milestone() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 0.065, 'sine', null, i * 0.065));
    },
    dispose() {
      if (ctx) { try { ctx.close?.(); } catch (_) {} }
      ctx = null;
    }
  };
}

export function readInteriorGamepad() {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
  const pads = navigator.getGamepads();
  if (!pads) return null;
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (!p || !p.connected) continue;
    const dz = (v) => (Math.abs(v) > 0.15 ? v : 0);
    return {
      moveX: dz(p.axes[0] || 0),
      moveY: dz(p.axes[1] || 0),
      lookX: dz(p.axes[2] || 0),
      lookY: dz(p.axes[3] || 0),
      sprint: Boolean(p.buttons[0]?.pressed || p.buttons[10]?.pressed)
    };
  }
  return null;
}

export function createInteriorGameEnhancer(THREE, {
  hallId,
  hallLabel = '',
  scene,
  overlayEl = null,
  ringRadius = 1.65,
  ringY = 0.04,
  proximityRadius = 3.1,
  cardScale = 0.28,
  enableCollectibles = true,
  enableHud = true,
  enableFocusRing = true,
  enableSound = true,
  prefersReducedMotion = () => false,
  onCollect = null
} = {}) {
  const items = enableCollectibles ? (INTERIOR_COLLECTIBLES[hallId] || []) : [];
  const storage = createVersionedStorage(`fizik_interior_cards_${hallId}_v1`, {
    version: 1,
    fallback: () => ({ collected: [], xp: 0 })
  });
  const saved = storage.read() || { collected: [], xp: 0 };
  const collectedIds = new Set(Array.isArray(saved.collected) ? saved.collected : []);
  let xp = Number.isFinite(saved.xp) ? saved.xp : 0;

  const foley = createFoleySynth();
  if (!enableSound) foley.setEnabled(false);
  const root = new THREE.Group();
  root.name = `InteriorGameEnhancer_${hallId}`;
  scene?.add(root);

  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  // 1. Floating 3D Knowledge Holocards (skip allocations when disabled)
  const cardEntries = [];
  if (items.length > 0) {
    const cardCoreGeo = trackGeo(new THREE.OctahedronGeometry(cardScale, 0));
    const cardHaloGeo = trackGeo(new THREE.TorusGeometry(cardScale * 1.55, cardScale * 0.09, 8, 24));
    for (const item of items) {
      const holder = new THREE.Group();
      holder.position.set(item.pos[0], item.pos[1], item.pos[2]);
      const coreMat = trackMat(new THREE.MeshStandardMaterial({
        color: item.color,
        emissive: item.color,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.45
      }));
      const haloMat = trackMat(new THREE.MeshBasicMaterial({
        color: item.color,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending
      }));
      const core = new THREE.Mesh(cardCoreGeo, coreMat);
      core.userData.interiorCardId = item.id;
      const halo = new THREE.Mesh(cardHaloGeo, haloMat);
      halo.rotation.x = Math.PI * 0.35;
      holder.add(core, halo);
      holder.visible = !collectedIds.has(item.id);
      root.add(holder);
      cardEntries.push({ item, holder, core, halo, baseY: item.pos[1] });
    }
  }

  // 2. Diegetic 3D Ground Focus Ring (skip allocations when disabled)
  let ringGroup = null;
  let innerRingMat = null;
  let outerRingMat = null;
  if (enableFocusRing) {
    ringGroup = new THREE.Group();
    const innerRingGeo = trackGeo(new THREE.RingGeometry(ringRadius * 0.86, ringRadius, 40));
    innerRingGeo.rotateX(-Math.PI / 2);
    const outerRingGeo = trackGeo(new THREE.RingGeometry(ringRadius * 1.12, ringRadius * 1.18, 40));
    outerRingGeo.rotateX(-Math.PI / 2);
    innerRingMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    outerRingMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    ringGroup.add(new THREE.Mesh(innerRingGeo, innerRingMat), new THREE.Mesh(outerRingGeo, outerRingMat));
    ringGroup.position.set(0, ringY, 0);
    ringGroup.visible = false;
    root.add(ringGroup);
  }

  const ringTarget = new THREE.Vector3(0, ringY, 0);
  let ringActive = false;
  let ringOpacity = 0;

  // 3. Trauma micro-shake state (subtract previous offset to avoid permanent drift)
  let trauma = 0;
  let shakeTime = 0;
  let lastShakeX = 0;
  let lastShakeY = 0;

  // 4. Clean Floating HUD Badge & Toast mounted inside interior overlay
  let hudPillEl = null;
  let toastEl = null;
  let toastTimer = 0;

  function persist() {
    storage.write({ collected: [...collectedIds], xp });
  }

  function syncHudBadge() {
    if (!hudPillEl) return;
    const cnt = hudPillEl.querySelector('.ige-count');
    if (cnt) cnt.textContent = `Kartlar ${collectedIds.size}/${items.length} · ${xp} XP`;
    const sBtn = hudPillEl.querySelector('.ige-sound-btn');
    if (sBtn) {
      const on = foley.isEnabled();
      sBtn.classList.toggle('active', on);
      sBtn.setAttribute('aria-pressed', String(on));
      sBtn.textContent = on ? 'Efekt: Açık' : 'Efekt: Kapalı';
    }
  }

  function showToast(eyebrow, title, body = '') {
    if (!toastEl) return;
    const ey = toastEl.querySelector('.ige-t-ey');
    const ti = toastEl.querySelector('.ige-t-ti');
    const bo = toastEl.querySelector('.ige-t-bo');
    if (ey) ey.textContent = eyebrow;
    if (ti) ti.textContent = title;
    if (bo) { bo.textContent = body; bo.hidden = !body; }
    toastEl.classList.add('visible');
    toastEl.setAttribute('aria-hidden', 'false');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl?.classList.remove('visible');
      toastEl?.setAttribute('aria-hidden', 'true');
    }, 4600);
  }

  if (enableHud && overlayEl && typeof document !== 'undefined') {
    hudPillEl = document.createElement('div');
    hudPillEl.className = 'interior-game-pill';
    hudPillEl.dataset.hall = hallId;
    hudPillEl.innerHTML = `
      <span class="ige-dot" aria-hidden="true"></span>
      <span class="ige-count">Kartlar ${collectedIds.size}/${items.length} · ${xp} XP</span>
      <button type="button" class="ige-sound-btn active" aria-pressed="true" title="Etkileşim ses efektlerini aç/kapat">Efekt: Açık</button>
    `;
    hudPillEl.querySelector('.ige-sound-btn')?.addEventListener('click', () => {
      foley.setEnabled(!foley.isEnabled());
      if (foley.isEnabled()) foley.selectChime();
      syncHudBadge();
    });
    overlayEl.appendChild(hudPillEl);

    toastEl = document.createElement('div');
    toastEl.className = 'interior-game-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    toastEl.setAttribute('aria-hidden', 'true');
    toastEl.innerHTML = `<span class="ige-t-ey"></span><strong class="ige-t-ti"></strong><p class="ige-t-bo"></p>`;
    overlayEl.appendChild(toastEl);
    syncHudBadge();
  }

  function collectById(cardId) {
    if (!cardId || collectedIds.has(cardId)) return null;
    const entry = cardEntries.find((e) => e.item.id === cardId);
    if (!entry) return null;
    collectedIds.add(cardId);
    entry.holder.visible = false;
    xp += 50;
    const allDone = collectedIds.size === items.length;
    if (allDone) xp += 150;
    persist();
    syncHudBadge();
    if (allDone) foley.milestone();
    else foley.collectCard();
    addTrauma(allDone ? 0.28 : 0.16);
    showToast(
      allDone
        ? `${hallLabel.toUpperCase()} TAMAMLANDI · +200 XP`
        : `3B BİLGİ KARTI (${collectedIds.size}/${items.length}) · +50 XP`,
      entry.item.title,
      entry.item.fact
    );
    onCollect?.(entry.item, collectedIds.size, items.length, xp);
    return entry.item;
  }

  function pickCard(raycaster) {
    if (!raycaster) return null;
    const activeCores = [];
    for (let i = 0; i < cardEntries.length; i++) {
      if (cardEntries[i].holder.visible) activeCores.push(cardEntries[i].core);
    }
    if (!activeCores.length) return null;
    const hits = raycaster.intersectObjects(activeCores, false);
    if (!hits.length) return null;
    return collectById(hits[0].object?.userData?.interiorCardId);
  }

  function checkProximity(worldPos, customRadius = proximityRadius) {
    if (!worldPos) return null;
    const rSq = customRadius * customRadius;
    for (let i = 0; i < cardEntries.length; i++) {
      const entry = cardEntries[i];
      if (!entry.holder.visible) continue;
      const dx = worldPos.x - entry.item.pos[0];
      const dz = worldPos.z - entry.item.pos[2];
      if (dx * dx + dz * dz <= rSq) {
        return collectById(entry.item.id);
      }
    }
    return null;
  }

  function setFocusRing(pos, accentHex = 0x38bdf8) {
    if (!enableFocusRing || !pos) {
      ringActive = false;
      return;
    }
    ringActive = true;
    const x = Array.isArray(pos) ? pos[0] : pos.x;
    const z = Array.isArray(pos) ? pos[2] : pos.z;
    ringTarget.set(x || 0, ringY, z || 0);
    if (!ringGroup) return;
    innerRingMat.color.setHex(accentHex || 0x38bdf8);
    outerRingMat.color.setHex(accentHex || 0x38bdf8);
    ringGroup.visible = true;
  }

  function addTrauma(amount = 0.22) {
    if (prefersReducedMotion()) return;
    trauma = Math.min(1, trauma + Math.max(0, amount));
  }

  function update(dt, elapsed, { camera = null, checkCamProximity = true } = {}) {
    const reduced = prefersReducedMotion();

    // Animate floating 3D holocards
    for (let i = 0; i < cardEntries.length; i++) {
      const c = cardEntries[i];
      if (!c.holder.visible) continue;
      if (!reduced) {
        c.core.rotation.y = elapsed * 1.7 + i;
        c.core.rotation.x = Math.sin(elapsed * 1.2 + i) * 0.28;
        c.halo.rotation.z = -elapsed * 2.0;
        c.holder.position.y = c.baseY + Math.sin(elapsed * 2.5 + i * 0.9) * 0.11;
      }
    }

    if (checkCamProximity && camera?.position) {
      checkProximity(camera.position);
    }

    // Animate diegetic ground focus ring
    if (ringGroup) {
      const targetOp = ringActive ? 1 : 0;
      ringOpacity += (targetOp - ringOpacity) * Math.min(1, dt * 9);
      if (ringOpacity > 0.01) {
        ringGroup.visible = true;
        ringGroup.position.lerp(ringTarget, Math.min(1, dt * 11));
        const pulse = 1 + (reduced ? 0 : Math.sin(elapsed * 4.0) * 0.035);
        ringGroup.scale.setScalar(pulse);
        innerRingMat.opacity = ringOpacity * 0.52;
        outerRingMat.opacity = ringOpacity * 0.28;
      } else {
        ringGroup.visible = false;
      }
    }

    // Apply decaying trauma micro-shake without permanent camera drift
    if (camera?.position && (lastShakeX !== 0 || lastShakeY !== 0)) {
      camera.position.x -= lastShakeX;
      camera.position.y -= lastShakeY;
      lastShakeX = 0;
      lastShakeY = 0;
    }
    if (trauma > 0.001 && !reduced && camera?.position) {
      trauma = Math.max(0, trauma - 1.45 * dt);
      shakeTime += dt * 36;
      const amp = trauma * trauma * 0.095;
      lastShakeX = Math.sin(shakeTime * 1.7) * amp;
      lastShakeY = Math.cos(shakeTime * 2.3) * amp * 0.75;
      camera.position.x += lastShakeX;
      camera.position.y += lastShakeY;
    } else if (reduced) {
      trauma = 0;
    }
  }

  return {
    root,
    foley,
    pickCard,
    checkProximity,
    setFocusRing,
    addTrauma,
    showToast,
    getStats: () => ({
      collected: collectedIds.size,
      total: items.length,
      xp
    }),
    update,
    dispose() {
      if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
      foley.dispose();
      hudPillEl?.remove?.();
      toastEl?.remove?.();
      hudPillEl = null;
      toastEl = null;
      scene?.remove(root);
      for (const d of disposables) d?.dispose?.();
      disposables.length = 0;
    }
  };
}
