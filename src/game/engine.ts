import { ALL_CARDS, cardById, DAILY_COUNT } from "./cards";
import { hash } from "./random";
import type { Answer, Card, Category, DayRecord, GameState, ResolvedPrediction } from "./types";

/* ---------------- Zaman ---------------- */

/** Sonuçlar her gün bu saatte açılır (yerel saat). */
export const REVEAL_HOUR = 18;
export const REVEAL_MINUTE = 30;

const pad = (n: number) => String(n).padStart(2, "0");
export const dayKeyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Bir turun reveal anı: o günün 18:30'u. */
export function revealAt(roundKey: string): Date {
  const d = parseDayKey(roundKey);
  d.setHours(REVEAL_HOUR, REVEAL_MINUTE, 0, 0);
  return d;
}

/**
 * Aktif tur: 18:30'dan önce bugünün kartları, sonra yarının kartları.
 * Böylece akşam gelen kullanıcı da hemen oynayabilir, reveal heyecanı korunur.
 */
export function activeRoundKey(now: Date): string {
  if (now.getTime() < revealAt(dayKeyOf(now)).getTime()) return dayKeyOf(now);
  const t = new Date(now);
  t.setDate(t.getDate() + 1);
  return dayKeyOf(t);
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

/* ---------------- Puanlama ---------------- */

export const POINTS = { correct: 60, wrong: -20, invite: 100 } as const;

/**
 * MVP'de gerçek sonuç kaynağı yok: sonuç kart+tur tohumundan deterministik
 * üretilir. EVET olasılığı topluluk oranına eşit (kalabalık çoğunlukla haklı,
 * ama her zaman değil). Gerçek veriye geçişte yalnızca bu fonksiyon değişir.
 */
export function simulatedOutcome(card: Card, roundKey: string): Answer {
  const r = (hash(`${card.id}|${roundKey}|outcome`) % 1000) / 1000;
  return r < card.communityYes / 100 ? "EVET" : "HAYIR";
}

export function resolveDay(day: DayRecord, extraCards: Card[] = []): ResolvedPrediction[] {
  return day.predictions.map((p) => {
    const card = cardById(p.cardId, extraCards);
    const outcome = card ? simulatedOutcome(card, day.dayKey) : "HAYIR";
    const correct = outcome === p.answer;
    return { ...p, outcome, correct, points: correct ? POINTS.correct : POINTS.wrong };
  });
}

/* ---------------- İstatistik ---------------- */

export function resolvedDays(state: GameState): DayRecord[] {
  return Object.values(state.days)
    .filter((d) => d.resolved && d.resolved.length)
    .sort((a, b) => a.dayKey.localeCompare(b.dayKey));
}

export function allResolved(state: GameState): ResolvedPrediction[] {
  return resolvedDays(state).flatMap((d) => d.resolved!);
}

export function accuracy(list: ResolvedPrediction[]): number {
  if (!list.length) return 0;
  return Math.round((list.filter((p) => p.correct).length / list.length) * 100);
}

export const dayAccuracy = (d: DayRecord) => accuracy(d.resolved ?? []);

/** İsabet serisi: son çözülen turdan geriye, %60+ isabetli ardışık günler. */
export function streak(state: GameState): number {
  const days = resolvedDays(state);
  let n = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (dayAccuracy(days[i]) < 60) break;
    if (i < days.length - 1) {
      const gap = (parseDayKey(days[i + 1].dayKey).getTime() - parseDayKey(days[i].dayKey).getTime()) / 86400000;
      if (Math.round(gap) !== 1) break;
    }
    n++;
  }
  return n;
}

export function categoryAccuracy(state: GameState): { category: Category; accuracy: number; total: number }[] {
  const by = new Map<Category, ResolvedPrediction[]>();
  for (const p of allResolved(state)) {
    const c = cardById(p.cardId, state.userCards)?.category;
    if (!c) continue;
    by.set(c, [...(by.get(c) ?? []), p]);
  }
  return [...by.entries()]
    .map(([category, list]) => ({ category, accuracy: accuracy(list), total: list.length }))
    .sort((a, b) => b.accuracy - a.accuracy);
}

/** İsabete göre kabaca "Üst %X" — MVP'de lig dağılımından türetilmiş tahmin. */
export function topPercent(acc: number): number {
  return Math.max(1, Math.min(99, Math.round(100 - acc * 1.1 + 6)));
}

/* ---------------- Rozetler ---------------- */

export const BADGES: { id: string; name: string; desc: string }[] = [
  { id: "ilk-sinyal", name: "İlk Sinyal", desc: "İlk tahminin sonuçlandı" },
  { id: "piyasa-kahini", name: "Piyasa Kâhini", desc: "Üst üste 3 piyasa tahmini isabet" },
  { id: "keskin-goz", name: "Keskin Göz", desc: "Bir günde 5/5 isabet" },
  { id: "seri-3", name: "Seri 3", desc: "3 gün üst üste %60+ isabet" },
  { id: "kart-ustasi", name: "Kart Ustası", desc: "İlk tahmin kartını oluşturdun" },
];

export const badgeById = (id: string) => BADGES.find((b) => b.id === id);

export function earnedBadges(state: GameState): string[] {
  const got = new Set<string>();
  const list = allResolved(state);
  if (list.length) got.add("ilk-sinyal");
  let run = 0;
  for (const p of list) {
    const c = cardById(p.cardId, state.userCards)?.category;
    if (c !== "piyasa" && c !== "doviz") continue;
    run = p.correct ? run + 1 : 0;
    if (run >= 3) got.add("piyasa-kahini");
  }
  if (resolvedDays(state).some((d) => d.resolved!.length >= DAILY_COUNT && dayAccuracy(d) === 100)) got.add("keskin-goz");
  if (streak(state) >= 3) got.add("seri-3");
  if (state.userCards.length) got.add("kart-ustasi");
  return BADGES.map((b) => b.id).filter((id) => got.has(id));
}

/* ---------------- Unvan ---------------- */

export function title(state: GameState): string {
  const cats = categoryAccuracy(state).filter((c) => c.total >= 3);
  const best = cats[0];
  const names: Partial<Record<Category, string>> = {
    piyasa: "Piyasa Kâhini",
    kripto: "Kripto Avcısı",
    futbol: "Saha Analisti",
    trend: "Trend Dedektifi",
    doviz: "Kur Bekçisi",
  };
  return (best && names[best.category]) || "Yeni Sinyalci";
}

export const totalCards = () => ALL_CARDS.length;
