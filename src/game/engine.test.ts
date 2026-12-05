import { describe, expect, it } from "vitest";
import { ALL_CARDS, dailyCards, DAILY_COUNT } from "./cards";
import { localClarityCheck } from "./clarity";
import { activeRoundKey, dayKeyOf, POINTS, revealAt, simulatedOutcome, streak } from "./engine";
import { leagueTable, LEAGUE_SIZE, weekStart } from "./league";
import { newState, reducer } from "./store";
import type { GameState } from "./types";

const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);

describe("tur zamanlaması", () => {
  it("18:30 öncesi bugünün turu, sonrası yarının turu", () => {
    expect(activeRoundKey(at(2026, 12, 5, 9))).toBe("2026-12-05");
    expect(activeRoundKey(at(2026, 12, 5, 18, 29))).toBe("2026-12-05");
    expect(activeRoundKey(at(2026, 12, 5, 18, 30))).toBe("2026-12-06");
    expect(activeRoundKey(at(2026, 12, 31, 22))).toBe("2027-01-01");
  });
  it("reveal anı o günün 18:30'u", () => {
    const r = revealAt("2026-12-05");
    expect([r.getHours(), r.getMinutes(), dayKeyOf(r)]).toEqual([18, 30, "2026-12-05"]);
  });
});

describe("günlük deste", () => {
  it("5 benzersiz kart, deterministik ve ilgi alanlarından", () => {
    const a = dailyCards("2026-12-05", ["piyasa", "futbol", "kripto"]);
    const b = dailyCards("2026-12-05", ["piyasa", "futbol", "kripto"]);
    expect(a).toHaveLength(DAILY_COUNT);
    expect(new Set(a.map((c) => c.id)).size).toBe(DAILY_COUNT);
    expect(a.map((c) => c.id)).toEqual(b.map((c) => c.id));
    expect(a.every((c) => ["piyasa", "futbol", "kripto"].includes(c.category))).toBe(true);
    for (const cat of ["piyasa", "futbol", "kripto"]) expect(a.some((c) => c.category === cat)).toBe(true);
  });
  it("kart kimlikleri benzersiz", () => {
    expect(new Set(ALL_CARDS.map((c) => c.id)).size).toBe(ALL_CARDS.length);
  });
});

function playDay(s: GameState, dayKey: string, answers: ("match" | "miss")[]): GameState {
  const cards = dailyCards(dayKey, s.interests);
  answers.forEach((m, i) => {
    const outcome = simulatedOutcome(cards[i], dayKey);
    const answer = m === "match" ? outcome : outcome === "EVET" ? "HAYIR" : "EVET";
    s = reducer(s, { type: "predict", roundKey: dayKey, cardId: cards[i].id, answer, at: 0 });
  });
  return reducer(s, { type: "resolveDue", now: revealAt(dayKey).getTime() });
}

describe("puanlama ve seri", () => {
  const base = reducer(newState("test"), { type: "onboard", interests: ["piyasa", "kripto", "doviz"] });

  it("doğru +60, yanlış -20", () => {
    const s = playDay(base, "2026-12-01", ["match", "match", "match", "match", "miss"]);
    expect(s.reputation).toBe(4 * POINTS.correct + POINTS.wrong);
    expect(s.days["2026-12-01"].resolved).toHaveLength(5);
    expect(s.badges).toContain("ilk-sinyal");
  });

  it("reveal saatinden önce çözülmez", () => {
    let s = reducer(base, { type: "predict", roundKey: "2026-12-01", cardId: dailyCards("2026-12-01", base.interests)[0].id, answer: "EVET", at: 0 });
    s = reducer(s, { type: "resolveDue", now: revealAt("2026-12-01").getTime() - 1 });
    expect(s.days["2026-12-01"].resolved).toBeUndefined();
  });

  it("aynı karta iki kez tahmin verilemez", () => {
    const id = dailyCards("2026-12-01", base.interests)[0].id;
    let s = reducer(base, { type: "predict", roundKey: "2026-12-01", cardId: id, answer: "EVET", at: 0 });
    s = reducer(s, { type: "predict", roundKey: "2026-12-01", cardId: id, answer: "HAYIR", at: 1 });
    expect(s.days["2026-12-01"].predictions).toHaveLength(1);
  });

  it("ardışık %60+ günler seriyi artırır, boşluk sıfırlar", () => {
    let s = base;
    s = playDay(s, "2026-12-01", ["match", "match", "match", "miss", "miss"]);
    s = playDay(s, "2026-12-02", ["match", "match", "match", "match", "match"]);
    s = playDay(s, "2026-12-03", ["match", "match", "match", "match", "miss"]);
    expect(streak(s)).toBe(3);
    expect(s.badges).toEqual(expect.arrayContaining(["seri-3", "keskin-goz"]));
    s = playDay(s, "2026-12-05", ["match", "match", "match", "match", "miss"]);
    expect(streak(s)).toBe(1);
    s = playDay(s, "2026-12-06", ["miss", "miss", "miss", "match", "match"]);
    expect(streak(s)).toBe(0);
  });

  it("puan sıfırın altına düşmez", () => {
    const s = playDay(base, "2026-12-01", ["miss", "miss", "miss", "miss", "miss"]);
    expect(s.reputation).toBe(0);
  });
});

describe("haftalık lig", () => {
  it("30 kişi, sen dahil, sıralı", () => {
    const now = at(2026, 12, 9, 15);
    const { rows } = leagueTable(newState("x"), now);
    expect(rows).toHaveLength(LEAGUE_SIZE);
    expect(rows.filter((r) => r.isYou)).toHaveLength(1);
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1].points).toBeGreaterThanOrEqual(rows[i].points);
  });
  it("hafta pazartesi başlar", () => {
    expect(weekStart(at(2026, 12, 6)).getDay()).toBe(1);
    expect(dayKeyOf(weekStart(at(2026, 12, 6)))).toBe("2026-11-30");
  });
});

describe("yerel netlik kontrolü", () => {
  it("net soruyu geçirir", () => {
    const v = localClarityCheck({ question: "THY hissesi cuma günü 300₺ üstünde kapatır mı?", closes: "Cuma · 18:00", source: "Borsa İstanbul resmî kapanış fiyatı" });
    expect(v.ok).toBe(true);
  });
  it("belirsiz ve kaynaksız soruyu reddeder", () => {
    const v = localClarityCheck({ question: "Bitcoin baya iyi gider", closes: "", source: "" });
    expect(v.ok).toBe(false);
    expect(v.issues.length).toBeGreaterThanOrEqual(3);
  });
  it("bahis içeren soruyu reddeder", () => {
    const v = localClarityCheck({ question: "Bu maça iddaa oynayan kazanır mı?", closes: "Maç sonu", source: "TFF maç sonucu" });
    expect(v.ok).toBe(false);
  });
});
