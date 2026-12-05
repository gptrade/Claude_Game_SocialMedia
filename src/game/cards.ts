import type { Card, Category } from "./types";
import { hash, pickN } from "./random";

export const CATEGORIES: { id: Category; label: string; short: string; color: string }[] = [
  { id: "piyasa", label: "Piyasa · BIST", short: "Piyasa", color: "#B6FF3B" },
  { id: "kripto", label: "Kripto", short: "Kripto", color: "#B08CFF" },
  { id: "futbol", label: "Futbol", short: "Futbol", color: "#FFA65C" },
  { id: "trend", label: "Trend & Müzik", short: "Trend", color: "#4FE3F0" },
  { id: "teknoloji", label: "Teknoloji", short: "Teknoloji", color: "#7CC4FF" },
  { id: "gundem", label: "Gündem", short: "Gündem", color: "#FF7A9C" },
  { id: "doviz", label: "Döviz", short: "Döviz", color: "#22E58B" },
  { id: "espor", label: "E-spor", short: "E-spor", color: "#FFD84D" },
  { id: "dizi", label: "Dizi & Film", short: "Dizi", color: "#F59BFF" },
];

export const categoryMeta = (c: Category) => CATEGORIES.find((x) => x.id === c)!;

type Seed = Omit<Card, "communityYes" | "predictors" | "id">;

/**
 * Sistem kart bankası. Sorular göreli (yüzde/yön) yazıldı ki günden güne
 * eskimesin. Gerçek sonuçlar ileride bir veri kaynağına bağlanacak; MVP'de
 * reveal sonucu deterministik olarak simüle edilir (bkz. resolve.ts).
 */
const BANK: Record<Category, Seed[]> = {
  piyasa: [
    { category: "piyasa", question: "BIST100 bugün yeşil kapatır mı?", closesLabel: "Kapanış 18:00", source: "Borsa İstanbul kapanış verisi" },
    { category: "piyasa", question: "Bankacılık endeksi BIST100'den iyi performans gösterir mi?", closesLabel: "Kapanış 18:00", source: "Borsa İstanbul XBANK / XU100" },
    { category: "piyasa", question: "BIST100 günü %1'den fazla değişimle kapatır mı?", closesLabel: "Kapanış 18:00", source: "Borsa İstanbul kapanış verisi" },
    { category: "piyasa", question: "Gram altın bugün yükselişle kapatır mı?", closesLabel: "Kapanış 18:00", source: "Kapalıçarşı gram altın kapanışı" },
    { category: "piyasa", question: "S&P 500 bugün yeşil açılır mı?", closesLabel: "Açılış 17:30", source: "NYSE açılış verisi" },
  ],
  kripto: [
    { category: "kripto", question: "BTC 24 saatte %3+ yükselir mi?", closesLabel: "Kapanış 18:00", source: "CoinMarketCap 24s değişim" },
    { category: "kripto", question: "ETH bugün BTC'den daha iyi performans gösterir mi?", closesLabel: "Kapanış 18:00", source: "CoinMarketCap 24s değişim" },
    { category: "kripto", question: "Toplam kripto piyasa değeri bugün artar mı?", closesLabel: "Kapanış 18:00", source: "CoinMarketCap toplam piyasa değeri" },
    { category: "kripto", question: "BTC dominansı bugün yükselir mi?", closesLabel: "Kapanış 18:00", source: "CoinMarketCap BTC dominansı" },
  ],
  futbol: [
    { category: "futbol", question: "GS deplasmanda kazanır mı?", closesLabel: "Maç sonu", source: "TFF resmî maç sonucu" },
    { category: "futbol", question: "Haftanın derbisinde 3+ gol atılır mı?", closesLabel: "Maç sonu", source: "TFF resmî maç sonucu" },
    { category: "futbol", question: "Fenerbahçe maçında ilk golü ev sahibi atar mı?", closesLabel: "Maç sonu", source: "TFF resmî maç raporu" },
    { category: "futbol", question: "Süper Lig'de bu hafta en az bir maç berabere biter mi?", closesLabel: "Hafta sonu", source: "TFF haftalık sonuçlar" },
  ],
  trend: [
    { category: "trend", question: "#1 trend müzik bu hafta değişir mi?", closesLabel: "Pazar 23:59", source: "Spotify Türkiye Top 50" },
    { category: "trend", question: "Bugünün 1 numaralı X gündemi spor konusu olur mu?", closesLabel: "Bugün 21:00", source: "X Türkiye gündem listesi" },
    { category: "trend", question: "Türkiye Top 50'ye bu hafta yeni bir şarkı ilk 10'dan girer mi?", closesLabel: "Pazar 23:59", source: "Spotify Türkiye Top 50" },
  ],
  teknoloji: [
    { category: "teknoloji", question: "Bugün büyük bir teknoloji şirketi yeni bir yapay zekâ modeli duyurur mu?", closesLabel: "Bugün 23:59", source: "Şirket resmî blogları" },
    { category: "teknoloji", question: "Nasdaq bugün S&P 500'den iyi kapatır mı?", closesLabel: "Kapanış 23:00", source: "Nasdaq / S&P 500 kapanış" },
    { category: "teknoloji", question: "App Store Türkiye'de 1 numaralı ücretsiz uygulama bugün değişir mi?", closesLabel: "Bugün 21:00", source: "App Store Türkiye listesi" },
  ],
  gundem: [
    { category: "gundem", question: "İstanbul'da bugün sıcaklık 15°C'yi geçer mi?", closesLabel: "Bugün 18:00", source: "MGM ölçüm verisi" },
    { category: "gundem", question: "Bugün Ankara'da yağış ölçülür mü?", closesLabel: "Bugün 23:59", source: "MGM ölçüm verisi" },
    { category: "gundem", question: "Akaryakıta bu hafta zam gelir mi?", closesLabel: "Pazar 23:59", source: "EPDK / dağıtıcı duyuruları" },
  ],
  doviz: [
    { category: "doviz", question: "Dolar/TL bugün %0,3'ten fazla yükselir mi?", closesLabel: "Kapanış 18:00", source: "TCMB / serbest piyasa kapanışı" },
    { category: "doviz", question: "Euro/Dolar paritesi bugün yükselir mi?", closesLabel: "Kapanış 18:00", source: "Reuters EUR/USD kapanışı" },
    { category: "doviz", question: "Euro/TL bugün Dolar/TL'den fazla yükselir mi?", closesLabel: "Kapanış 18:00", source: "TCMB kapanış kurları" },
  ],
  espor: [
    { category: "espor", question: "Bu akşamki VALORANT maçı 3 haritaya gider mi?", closesLabel: "Maç sonu", source: "VLR.gg maç sonucu" },
    { category: "espor", question: "Türk takımı bu hafta turnuvada üst tura çıkar mı?", closesLabel: "Pazar 23:59", source: "Liquipedia turnuva sayfası" },
    { category: "espor", question: "Bugünün LoL maçı 30 dakikadan kısa sürer mi?", closesLabel: "Maç sonu", source: "Lolesports maç istatistikleri" },
  ],
  dizi: [
    { category: "dizi", question: "Bu hafta Netflix Türkiye 1 numarası yerli yapım olur mu?", closesLabel: "Pazar 23:59", source: "Netflix Top 10 Türkiye" },
    { category: "dizi", question: "Bu akşamki dizi bölümü X'te gündem 1 olur mu?", closesLabel: "Bugün 23:59", source: "X Türkiye gündem listesi" },
    { category: "dizi", question: "Hafta sonu gişede 1 numaralı film değişir mi?", closesLabel: "Pazar 23:59", source: "Box Office Türkiye" },
  ],
};

export const ALL_CARDS: Card[] = Object.values(BANK)
  .flat()
  .map((s) => {
    const id = `${s.category}-${hash(s.question).toString(36)}`;
    return withCommunity({ ...s, id }, id);
  });

function withCommunity(s: Omit<Card, "communityYes" | "predictors">, seed: string): Card {
  const h = hash(seed);
  return { ...s, communityYes: 30 + (h % 45), predictors: 600 + (h % 3200) };
}

export const DAILY_COUNT = 5;

/** Belirli bir gün ve ilgi alanları için 5 kartı deterministik seçer. */
export function dailyCards(dayKey: string, interests: Category[]): Card[] {
  const pool = interests.length
    ? ALL_CARDS.filter((c) => interests.includes(c.category))
    : ALL_CARDS;
  // Önce her ilgi alanından bir kart, sonra kalanı karışık doldur
  const rnd = `${dayKey}|${interests.join(",")}`;
  const firstPerCat = interests
    .map((cat) => pickN(pool.filter((c) => c.category === cat), 1, `${rnd}|${cat}`)[0])
    .filter(Boolean);
  const head = pickN(firstPerCat, Math.min(DAILY_COUNT, firstPerCat.length), rnd);
  const rest = pickN(
    pool.filter((c) => !head.includes(c)),
    DAILY_COUNT - head.length,
    `${rnd}|rest`,
  );
  const picked = [...head, ...rest];
  if (picked.length < DAILY_COUNT) {
    picked.push(...pickN(ALL_CARDS.filter((c) => !picked.includes(c)), DAILY_COUNT - picked.length, `${rnd}|fill`));
  }
  return picked;
}

export const cardById = (id: string, extra: Card[] = []): Card | undefined =>
  ALL_CARDS.find((c) => c.id === id) ?? extra.find((c) => c.id === id);
