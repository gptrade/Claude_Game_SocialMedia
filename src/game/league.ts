import { accuracy, parseDayKey } from "./engine";
import { rng } from "./random";
import type { GameState } from "./types";

export const TIERS = [
  { name: "Bronz Lig", min: 0, daily: 90 },
  { name: "Gümüş Lig", min: 500, daily: 140 },
  { name: "Altın Lig", min: 1500, daily: 190 },
  { name: "Elmas Lig", min: 3000, daily: 240 },
  { name: "Usta Lig", min: 6000, daily: 290 },
] as const;

export const LEAGUE_SIZE = 30;
export const PROMOTE_TOP = 10;
export const RELEGATE_FROM = 26;

const BOT_HANDLES = [
  "kaan.analiz", "ayse.trend", "mert.fx", "selin.k", "emre.bt", "zeynep.a", "cem.sport", "deniz.m",
  "ece.kripto", "burak.gol", "irem.dizi", "onur.borsa", "elif.tech", "can.esports", "naz.music",
  "arda.doviz", "ceren.tahmin", "kerem.data", "yagmur.x", "tolga.fon", "melis.k", "umut.btc",
  "gizem.trend", "baris.ist", "sude.film", "efe.chart", "lara.pop", "ozan.makro", "derin.ai",
];

export function weekStart(d: Date): Date {
  const s = new Date(d);
  const day = (s.getDay() + 6) % 7; // Pazartesi = 0
  s.setDate(s.getDate() - day);
  s.setHours(0, 0, 0, 0);
  return s;
}

export function tierFor(reputation: number) {
  return [...TIERS].reverse().find((t) => reputation >= t.min) ?? TIERS[0];
}

export interface LeagueRow {
  handle: string;
  points: number;
  accuracy: number;
  isYou: boolean;
  rank: number;
}

function weeklyResolved(state: GameState, now: Date) {
  const ws = weekStart(now).getTime();
  return Object.values(state.days)
    .filter((d) => d.resolved && parseDayKey(d.dayKey).getTime() >= ws)
    .flatMap((d) => d.resolved!);
}

/** Bu hafta çözülen turlardan kazanılan puan */
export function weeklyPoints(state: GameState, now: Date): number {
  return weeklyResolved(state, now).reduce((s, p) => s + p.points, 0);
}

/**
 * Haftalık lig tablosu. MVP'de rakipler tohumlu botlardır; haftanın ilerleyişine
 * göre puanları artar. Supabase'e geçişte gerçek kullanıcılarla değiştirilecek.
 */
export function leagueTable(state: GameState, now: Date): { tier: (typeof TIERS)[number]; rows: LeagueRow[]; endsInMs: number } {
  const tier = tierFor(state.reputation);
  const ws = weekStart(now);
  const weekKey = ws.toISOString().slice(0, 10);
  // Rakipler, kullanıcının bu haftaya katıldığı günden itibaren puan toplar;
  // hafta ortasında katılan yeni kullanıcı direkt dibe düşmesin.
  const joined = new Date(state.createdAt);
  joined.setHours(0, 0, 0, 0);
  const from = Math.max(ws.getTime(), joined.getTime());
  const elapsedDays = Math.max(0, Math.min(7, (now.getTime() - from) / 86400000));
  const r = rng(`${weekKey}|${tier.name}|${state.handle}`);
  const bots = BOT_HANDLES.slice(0, LEAGUE_SIZE - 1).map((h) => {
    const skill = 0.55 + r() * 0.75;
    return {
      handle: `@${h}`,
      points: Math.round(tier.daily * skill * elapsedDays * (0.85 + r() * 0.3)),
      accuracy: Math.round(58 + skill * 30 + r() * 6),
      isYou: false,
      rank: 0,
    };
  });
  const you = {
    handle: "Sen",
    points: weeklyPoints(state, now),
    accuracy: accuracy(weeklyResolved(state, now)),
    isYou: true,
    rank: 0,
  };
  const rows = [...bots, you]
    .sort((a, b) => b.points - a.points || (a.isYou ? -1 : 1))
    .map((row, i) => ({ ...row, rank: i + 1 }));
  const end = new Date(ws);
  end.setDate(end.getDate() + 7);
  return { tier, rows, endsInMs: end.getTime() - now.getTime() };
}

export function formatDuration(ms: number): string {
  const h = Math.max(0, Math.floor(ms / 3600000));
  const d = Math.floor(h / 24);
  return d > 0 ? `${d}g ${h % 24}s` : `${h}s ${Math.floor((ms % 3600000) / 60000)}dk`;
}
