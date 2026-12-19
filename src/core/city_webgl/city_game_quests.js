import {stations} from './stations.js';
/**
 * TYMM FİZİK ŞEHRİ — Field Missions, Science Holocards & Explorer Progression
 * Persisted via versioned storage (zero raw browser storage calls).
 */

import { createVersionedStorage } from './city_store.js';

export const CITY_FIELD_QUESTS = Object.freeze([
  ...stations.slice(0,14).map(s=>({id:s.id,title:s.name,desc:'Kordon deneyini yap ve sonucunu yorumla.',xp:120,target:1,badge:'Deney'})),
  {
    id: 'monorail_ride',
    title: 'Monoray Hız Ölçümü',
    desc: 'Fizik katmanını aç ve monorayın iki fotokapıdan geçişini ölç.',
    xp: 120,
    target: 1,
    badge: 'Kinematik'
  },
  {
    id: 'wind_power',
    title: 'Rüzgâr Türbini Güç Testi',
    desc: 'Kordon’da rüzgâr parkı deneyini yap ve yorumla.',
    xp: 120,
    target: 1,
    badge: 'Enerji'
  },
  {
    id: 'wave_resonance',
    title: 'Dalga Boyu',
    desc: 'Kordon’da dalga tankı deneyini yap ve yorumla.',
    xp: 120,
    target: 1,
    badge: 'Dalgalar'
  },
  {
    id: 'night_orbit',
    title: 'Gece Gözlemevi & TUA Fırlatma',
    desc: 'Görevler panelinden gece roket fırlatmasını başlat ve yükselişi izle.',
    xp: 150,
    target: 1,
    badge: 'Uzay'
  },
  {
    id: 'campus_walker',
    title: 'Kampüs Yürüyüşçüsü',
    desc: 'Yürüyüş (V) modunda en az 2 farklı kampüs kapısına yaklaş.',
    xp: 150,
    target: 2,
    badge: 'Keşif'
  },
  {
    id: 'card_hunter',
    title: 'Bilim Kartı Avcısı',
    desc: 'Şehirdeki gizli 3B Bilim Kartlarından en az 3 tanesini topla.',
    xp: 200,
    target: 3,
    badge: 'Koleksiyon'
  },
  {
    id: 'passport_master',
    title: 'Ege Bilim Pasaportu',
    desc: 'En az 2 farklı 3B iç mekândan (TUA, Müze, TY100, Deneyap) bilgi kartı topla.',
    xp: 250,
    target: 2,
    badge: 'Pasaport'
  },
  {
    id: 'vector_observer',
    title: '3B Vektör Gözlemcisi',
    desc: 'Fizik Katmanı (L) ile canlı hız, merkezcil ivme, kaldırma kuvveti ve rüzgâr vektörlerini aç.',
    xp: 150,
    target: 1,
    badge: 'Vektörler'
  }
]);

const INTERIOR_WORLDS = Object.freeze([
  { id: 'tua', label: 'TUA Uzay', total: 6 },
  { id: 'museum', label: 'Bilim Müzesi', total: 6 },
  { id: 'ty100', label: 'TY100 Merkezi', total: 6 },
  { id: 'sandbox', label: 'Deneyap Atölyesi', total: 6 }
]);

export function readUnifiedPassportSummary(cityCollectedCount = 0, cityTotal = 8) {
  const worlds = [
    { id: 'city', label: '3B Şehir', collected: cityCollectedCount, total: cityTotal, xp: cityCollectedCount * 45 }
  ];
  let totalCollected = cityCollectedCount;
  let totalPossible = cityTotal;
  let interiorXp = 0;
  let activeInteriorWorlds = 0;
  for (const w of INTERIOR_WORLDS) {
    const store = createVersionedStorage(`fizik_interior_cards_${w.id}_v1`, {
      version: 1,
      fallback: () => ({ collected: [], xp: 0 })
    });
    store.clearCache();
    const data = store.read() || {};
    const count = Array.isArray(data.collected) ? data.collected.length : 0;
    const wxp = Number.isFinite(data.xp) ? data.xp : 0;
    worlds.push({ id: w.id, label: w.label, collected: count, total: w.total, xp: wxp });
    totalCollected += count;
    totalPossible += w.total;
    interiorXp += wxp;
    if (count > 0) activeInteriorWorlds += 1;
  }
  return {
    worlds,
    totalCollected,
    totalPossible,
    interiorXp,
    activeInteriorWorlds
  };
}

const RANKS = Object.freeze([
  { minXp: 0,   label: 'Kampüs Kaşifi' },
  { minXp: 240, label: 'Saha Araştırmacısı' },
  { minXp: 500, label: 'Baş Fizik Mühendisi' },
  { minXp: 780, label: 'Ege Bilim Ustası' }
]);

export function resolveExplorerRank(xp = 0) {
  let rank = RANKS[0];
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) rank = RANKS[i];
  }
  return rank.label;
}

export function createCityQuestTracker({ storageKey = 'fizik_city_quests_v1' } = {}) {
  const storage = createVersionedStorage(storageKey, {
    version: 1,
    fallback: () => ({
      progress: {},
      completed: [],
      collectedCards: [],
      xp: 0
    })
  });

  const saved = storage.read() || {};
  const progress = { ...(saved.progress || {}) };
  const completed = new Set(Array.isArray(saved.completed) ? saved.completed : []);
  const collectedCards = new Set(Array.isArray(saved.collectedCards) ? saved.collectedCards : []);
  let xp = Number.isFinite(saved.xp) ? saved.xp : 0;
  const listeners = new Set();

  function persist() {
    storage.write({
      progress: { ...progress },
      completed: [...completed],
      collectedCards: [...collectedCards],
      xp
    });
  }

  function emit(event = null) {
    const snap = getSnapshot();
    for (const fn of listeners) fn(snap, event);
  }

  function advanceQuest(questId, valueOrDelta = 1, { absolute = false } = {}) {
    const quest = CITY_FIELD_QUESTS.find((q) => q.id === questId);
    if (!quest) return null;
    const prev = Number(progress[questId]) || 0;
    const next = Math.min(quest.target, absolute ? Math.max(prev, valueOrDelta) : prev + valueOrDelta);
    if (next === prev && completed.has(questId)) return null;
    progress[questId] = next;
    let justCompleted = false;
    if (next >= quest.target && !completed.has(questId)) {
      completed.add(questId);
      xp += quest.xp;
      justCompleted = true;
    }
    persist();
    const evt = justCompleted ? { type: 'quest_complete', quest } : { type: 'quest_progress', quest, value: next };
    emit(evt);
    return justCompleted ? quest : null;
  }

  function recordCardCollected(cardItem) {
    if (!cardItem?.id || collectedCards.has(cardItem.id)) return null;
    collectedCards.add(cardItem.id);
    xp += 45;
    persist();
    const completedQuest = advanceQuest('card_hunter', collectedCards.size, { absolute: true });
    emit({ type: 'card_collected', card: cardItem, completedQuest });
    return { card: cardItem, completedQuest };
  }

  function getSnapshot() {
    const passport = readUnifiedPassportSummary(collectedCards.size, 8);
    const combinedXp = xp + passport.interiorXp;
    return {
      xp: combinedXp,
      cityXp: xp,
      rank: resolveExplorerRank(combinedXp),
      completedCount: completed.size,
      totalQuests: CITY_FIELD_QUESTS.length,
      collectedCards: [...collectedCards],
      passport,
      quests: CITY_FIELD_QUESTS.map((q) => ({
        ...q,
        current: Math.min(q.target, Number(progress[q.id]) || 0),
        done: completed.has(q.id)
      }))
    };
  }

  function syncInteriorPassportProgress() {
    const passport = readUnifiedPassportSummary(collectedCards.size, 8);
    if (passport.activeInteriorWorlds > 0) {
      return advanceQuest('passport_master', passport.activeInteriorWorlds, { absolute: true });
    }
    return null;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function reset() {
    for (const k of Object.keys(progress)) delete progress[k];
    completed.clear();
    collectedCards.clear();
    xp = 0;
    persist();
    emit({ type: 'reset' });
  }

  return {
    advanceQuest,
    recordCardCollected,
    syncInteriorPassportProgress,
    getSnapshot,
    subscribe,
    reset
  };
}
